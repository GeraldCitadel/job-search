import type { NormalizedJob } from './types'
import { stripHtmlToPlainText } from '../utils'

export async function fetchRemotiveJobs(searchTerms: string[] = []): Promise<NormalizedJob[]> {
  try {
    const uniqueTerms = Array.from(
      new Set(searchTerms.map((t) => t.trim()).filter(Boolean))
    ).slice(0, 3)

    const urls =
      uniqueTerms.length > 0
        ? uniqueTerms.map(
            (term) =>
              `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(term)}&limit=15`
          )
        : ['https://remotive.com/api/remote-jobs?limit=30']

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
        jobs.push({
          title: job.title || '',
          company: job.company_name || 'Unknown Company',
          locationRaw: job.candidate_required_location || 'Remote',
          description: stripHtmlToPlainText(job.description || ''),
          url: job.url || '',
          source: 'Remotive',
          salary: job.salary || undefined,
        })
      }
    }

    return jobs
  } catch (error) {
    console.error('Remotive Fetch Error:', error)
    return []
  }
}