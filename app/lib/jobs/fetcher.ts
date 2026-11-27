import { fetchArbeitnowJobs } from './arbeitnow'
import { fetchRemotiveJobs } from './remotive'
import { fetchRemoteOKJobs } from './remoteok'
import { fetchJobicyJobs } from './jobicy'
import type { NormalizedJob } from './types'

export async function fetchAllJobsInParallel(
  targetRoles: string[] = []
): Promise<NormalizedJob[]> {
  const results = await Promise.allSettled([
    fetchArbeitnowJobs(targetRoles),
    fetchRemotiveJobs(targetRoles),
    fetchRemoteOKJobs(targetRoles),
    fetchJobicyJobs(targetRoles),
  ])

  const jobs: NormalizedJob[] = []
  for (const result of results) {
    if (result.status === 'fulfilled') {
      jobs.push(...result.value)
    }
  }

  const seen = new Set<string>()
  return jobs.filter((job) => {
    if (!job.url || seen.has(job.url)) return false
    seen.add(job.url)
    return true
  })
}