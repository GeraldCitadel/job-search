import type { NormalizedJob } from './types'

export async function fetchArbeitnowJobs(): Promise<NormalizedJob[]> {
  try {
    const res = await fetch('https://www.arbeitnow.com/api/job-board-api', {
      headers: { 'User-Agent': 'ApplyPilot/1.0' },
    })
    if (!res.ok) return []
    const data = await res.json()

    return (data.data || []).slice(0, 25).map((job: any) => ({
      title: job.title || '',
      company: job.company_name || 'Unknown Company',
      locationRaw: job.location || (job.remote ? 'Remote' : 'Unknown'),
      description: job.description || '',
      url: job.url || '',
      source: 'Arbeitnow',
      salary: job.tags?.join(', ') || undefined,
    }))
  } catch (error) {
    console.error('Arbeitnow Fetch Error:', error)
    return []
  }
}