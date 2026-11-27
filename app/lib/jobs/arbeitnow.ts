import type { NormalizedJob } from './types'
import { filterJobsByRoles, stripHtmlToPlainText } from '~/lib/utils'

export async function fetchArbeitnowJobs(targetRoles: string[] = []): Promise<NormalizedJob[]> {
  try {
    const res = await fetch('https://www.arbeitnow.com/api/job-board-api', {
      headers: { 'User-Agent': 'ApplyPilot/1.0' },
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) return []
    const data = await res.json()

    const normalized: NormalizedJob[] = (data.data || []).map((job: any) => ({
      title: job.title || '',
      company: job.company_name || 'Unknown Company',
      locationRaw: job.location || (job.remote ? 'Remote' : 'Unknown'),
      description: stripHtmlToPlainText(job.description || ''),
      url: job.url || '',
      source: 'Arbeitnow',
      salary: undefined,
    }))

    return filterJobsByRoles(normalized, targetRoles, 30)
  } catch (error) {
    console.error('Arbeitnow Fetch Error:', error)
    return []
  }
}