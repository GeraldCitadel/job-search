import type { NormalizedJob } from './types'
import { filterJobsByRoles, stripHtmlToPlainText } from '../utils'

export async function fetchRemoteOKJobs(targetRoles: string[] = []): Promise<NormalizedJob[]> {
  try {
    const res = await fetch('https://remoteok.com/api', {
      headers: { 'User-Agent': 'ApplyPilot/1.0' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return []
    const data = await res.json()
    if (!Array.isArray(data)) return []

    const normalized: NormalizedJob[] = data
      .filter((item: any) => item && item.position && item.url)
      .map((job: any) => {
        const salary =
          job.salary_min && job.salary_max
            ? `$${job.salary_min} - $${job.salary_max}`
            : undefined

        return {
          title: job.position || '',
          company: job.company || 'Unknown Company',
          locationRaw: job.location || 'Remote',
          description: stripHtmlToPlainText(job.description || ''),
          url: job.url,
          source: 'RemoteOK',
          salary,
        }
      })

    return filterJobsByRoles(normalized, targetRoles, 30)
  } catch (error) {
    console.error('RemoteOK Fetch Error:', error)
    return []
  }
}