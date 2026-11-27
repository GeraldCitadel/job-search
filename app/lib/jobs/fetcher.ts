import { fetchArbeitnowJobs } from './arbeitnow'
import { fetchRemotiveJobs } from './remotive'
import type { NormalizedJob } from './types'

export async function fetchAllJobsInParallel(): Promise<NormalizedJob[]> {
  const results = await Promise.allSettled([
    fetchArbeitnowJobs(),
    fetchRemotiveJobs(),
  ])

  const jobs: NormalizedJob[] = []
  for (const result of results) {
    if (result.status === 'fulfilled') {
      jobs.push(...result.value)
    }
  }

  // Deduplicate by URL
  const seen = new Set<string>()
  return jobs.filter((job) => {
    if (!job.url || seen.has(job.url)) return false
    seen.add(job.url)
    return true
  })
}