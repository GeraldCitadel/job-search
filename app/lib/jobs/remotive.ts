import type { NormalizedJob } from './types'

export async function fetchRemotiveJobs(): Promise<NormalizedJob[]> {
  try {
    const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=25')
    if (!res.ok) return []
    const data = await res.json()

    return (data.jobs || []).map((job: any) => ({
      title: job.title || '',
      company: job.company_name || 'Unknown Company',
      locationRaw: job.candidate_required_location || 'Remote',
      description: job.description || '',
      url: job.url || '',
      source: 'Remotive',
      salary: job.salary || undefined,
    }))
  } catch (error) {
    console.error('Remotive Fetch Error:', error)
    return []
  }
}