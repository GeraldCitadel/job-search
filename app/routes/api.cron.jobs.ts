import type { LoaderFunctionArgs } from 'react-router'
import { evaluateJobOpportunity } from '~/lib/jobs/ai/chain'
import { prisma } from '~/lib/db.server'
import { fetchAllJobsInParallel } from '~/lib/jobs/fetcher'

const MAX_EVALUATIONS_PER_RUN = 10
const CANDIDATES_PER_USER = 15
const TIME_BUDGET_MS = 60_000

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'has', 'had',
  'are', 'was', 'were', 'been', 'being', 'will', 'would', 'could', 'should',
  'into', 'about', 'over', 'under', 'between', 'through', 'during', 'before',
  'after', 'above', 'below', 'each', 'other', 'such', 'only', 'own', 'same',
  'than', 'too', 'very', 'can', 'just', 'work', 'working', 'worked', 'years',
  'year', 'experience', 'experienced', 'skills', 'summary', 'education',
  'university', 'college', 'degree', 'bachelor', 'master', 'responsible',
  'managed', 'developed', 'created', 'team', 'using', 'including', 'across',
])

function extractKeywordsFromCv(rawCvText: string): string[] {
  if (!rawCvText) return []

  const counts = new Map<string, number>()
  const tokens = rawCvText
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)

  for (const token of tokens) {
    if (token.length < 3 || STOP_WORDS.has(token) || /^\d+$/.test(token)) continue
    counts.set(token, (counts.get(token) || 0) + 1)
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word]) => word)
}

function getUserKeywords(profile: {
  targetRoles: string[]
  skills: string[]
  rawCvText: string
}): string[] {
  const explicitTerms = [...profile.targetRoles, ...profile.skills]
    .flatMap((entry) => entry.split(/[\s,/()-]+/))
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length >= 3 && !STOP_WORDS.has(term))

  if (explicitTerms.length > 0) {
    return Array.from(new Set(explicitTerms))
  }

  return extractKeywordsFromCv(profile.rawCvText)
}

function filterJobsForUser<T extends { title: string; description: string }>(
  jobs: T[],
  keywords: string[]
): { matched: T[]; filteredOutCount: number } {
  // If user has no target roles, skills, or CV text yet, pass all jobs through
  if (keywords.length === 0) {
    return { matched: jobs, filteredOutCount: 0 }
  }

  const matched = jobs.filter((job) => {
    const haystack = `${job.title} ${job.description}`.toLowerCase()
    return keywords.some((kw) => haystack.includes(kw))
  })

  return {
    matched,
    filteredOutCount: jobs.length - matched.length,
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const startedAt = Date.now()

  const authHeader = request.headers.get('authorization')
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}` &&
    process.env.NODE_ENV === 'production'
  ) {
    return Response.json({ error: 'Unauthorized cron execution' }, { status: 401 })
  }

  try {
    const usersWithProfiles = await prisma.user.findMany({
      where: { profile: { isNot: null } },
      include: { profile: true },
    })

    if (usersWithProfiles.length === 0) {
      return Response.json({ message: 'No active user profiles found to process.' })
    }

    // Collect unique target roles across all active users for upstream fetchers
    const allTargetRoles = Array.from(
      new Set(usersWithProfiles.flatMap((u) => u.profile?.targetRoles || []))
    )

    // Shuffle users each run so every user gets fair access to the daily evaluation budget
    const shuffledUsers = [...usersWithProfiles].sort(() => Math.random() - 0.5)

    const rawJobs = await fetchAllJobsInParallel(allTargetRoles)
    const uniqueRawJobs = Array.from(
      new Map(rawJobs.map((job) => [job.url, job])).values()
    )

    let processedCount = 0
    let skippedExistingCount = 0
    let skippedKeywordCount = 0
    let evaluationCount = 0
    let stoppedEarly = false

    for (const user of shuffledUsers) {
      if (evaluationCount >= MAX_EVALUATIONS_PER_RUN || Date.now() - startedAt > TIME_BUDGET_MS) {
        stoppedEarly = true
        break
      }

      const profile = user.profile
      if (!profile) continue

      // 1. Filter full job list by this user's own profile keywords
      const userKeywords = getUserKeywords({
        targetRoles: profile.targetRoles,
        skills: profile.skills,
        rawCvText: profile.rawCvText,
      })
      const { matched: userMatchedJobs, filteredOutCount } = filterJobsForUser(
        uniqueRawJobs,
        userKeywords
      )
      skippedKeywordCount += filteredOutCount

      if (userMatchedJobs.length === 0) continue

      // 2. Check existing URLs across all matched jobs for this user BEFORE slicing
      const matchedUrls = userMatchedJobs.map((j) => j.url)
      const existingJobs = await prisma.job.findMany({
        where: {
          userId: user.id,
          url: { in: matchedUrls },
        },
        select: { url: true },
      })
      const existingUrlSet = new Set(existingJobs.map((j) => j.url))

      // 3. Keep only unseen matched jobs, then slice CANDIDATES_PER_USER
      const unseenMatchedJobs = userMatchedJobs.filter((j) => !existingUrlSet.has(j.url))
      skippedExistingCount += userMatchedJobs.length - unseenMatchedJobs.length

      const candidateJobs = unseenMatchedJobs.slice(0, CANDIDATES_PER_USER)
      if (candidateJobs.length === 0) continue

      for (const rawJob of candidateJobs) {
        if (evaluationCount >= MAX_EVALUATIONS_PER_RUN || Date.now() - startedAt > TIME_BUDGET_MS) {
          stoppedEarly = true
          break
        }

        evaluationCount++

        const evalResult = await evaluateJobOpportunity(
          rawJob.title,
          rawJob.description,
          rawJob.locationRaw,
          {
            skills: profile.skills,
            rawCvText: profile.rawCvText,
            targetRoles: profile.targetRoles,
            targetCities: profile.targetCities,
            targetCountries: profile.targetCountries,
          }
        )

        await prisma.job.upsert({
          where: {
            userId_url: {
              userId: user.id,
              url: rawJob.url,
            },
          },
          update: {},
          create: {
            userId: user.id,
            title: rawJob.title,
            company: rawJob.company,
            locationRaw: rawJob.locationRaw,
            city: evalResult.city || null,
            country: evalResult.country || null,
            locationType: evalResult.locationType || 'REMOTE',
            description: rawJob.description,
            url: rawJob.url,
            source: rawJob.source,
            salary: rawJob.salary,
            isRelevant: evalResult.isRelevant,
            matchScore: evalResult.matchScore,
            isInTargetLocation: evalResult.isInTargetLocation,
          },
        })

        processedCount++
      }
    }

    return Response.json({
      success: true,
      elapsedMs: Date.now() - startedAt,
      stoppedEarly,
      processedCount,
      skippedExistingCount,
      skippedKeywordCount,
      message: `Processed ${processedCount} new jobs (${skippedExistingCount} existing, ${skippedKeywordCount} filtered out).`,
    })
  } catch (error: any) {
    console.error('Cron Job Execution Error:', error)
    return Response.json({ error: error.message || 'Failed to run cron job' }, { status: 500 })
  }
}