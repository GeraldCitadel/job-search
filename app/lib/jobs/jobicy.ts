import type { NormalizedJob } from './types'
import { stripHtmlToPlainText } from '../utils'

export async function fetchJobicyJobs(searchTerms: string[] = []): Promise<NormalizedJob[]> {
  try {
    const uniqueTerms = Array.from(
      new Set(searchTerms.map((t) => t.trim()).filter(Boolean))
    ).slice(0, 2)

    const urls =
      uniqueTerms.length > 0
        ? uniqueTerms.map(
            (term) =>
              `https://jobicy.com/api/v2/remote-jobs?count=15&tag=${encodeURIComponent(term)}`
          )
        : ['https://jobicy.com/api/v2/remote-jobs?count=30']

    const responses = await Promise.allSettled(
      urls.map((url) =>
        fetch(url, {
          headers: { 'User-Agent': 'ApplyPilot/1.0' },
          signal: AbortSignal.timeout(10_000),
        })
      )
    )

    const jobs: NormalizedJob[] = []

    for (const result of responses) {
      if (result.status !== 'fulfilled' || !result.value.ok) continue
      const data = await result.value.json()

      for (const job of data.jobs || []) {
        const salary =
          job.annualSalaryMin && job.annualSalaryMax
            ? `${job.salaryCurrency || '$'}${job.annualSalaryMin} - ${job.annualSalaryMax}`
            : undefined

        jobs.push({
          title: job.jobTitle || '',
          company: job.companyName || 'Unknown Company',
          locationRaw: job.jobGeo || 'Remote',
          description: stripHtmlToPlainText(job.jobDescription || ''),
          url: job.url || '',
          source: 'Jobicy',
          salary,
        })
      }
    }

    return jobs
  } catch (error) {
    console.error('Jobicy Fetch Error:', error)
    return []
  }
}