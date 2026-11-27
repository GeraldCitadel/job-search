import { useState } from 'react'
import { Link, Outlet, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import type { LoaderFunctionArgs } from 'react-router'
import { Pagination } from '~/components/Pagination'
import { requireUserId } from '~/lib/auth/session.server'
import { prisma } from '~/lib/db.server'



const PAGE_SIZE = 10

export async function loader({ request }: LoaderFunctionArgs) {
  const userId = await requireUserId(request)

  const url = new URL(request.url)
  const filterType = url.searchParams.get('type') || 'ALL'
  const filterMinScore = parseInt(url.searchParams.get('minScore') || '0', 10)
  const searchQuery = url.searchParams.get('q') || ''
  const rawPage = parseInt(url.searchParams.get('page') || '1', 10)
  const requestedPage = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage

  const whereClause: any = {
    userId,
    isRelevant: true,
  }

  if (filterType === 'REMOTE') whereClause.locationType = 'REMOTE'
  if (filterType === 'ONSITE') whereClause.locationType = 'ONSITE'
  if (filterMinScore > 0) whereClause.matchScore = { gte: filterMinScore }
  if (searchQuery) {
    whereClause.OR = [
      { title: { contains: searchQuery, mode: 'insensitive' } },
      { company: { contains: searchQuery, mode: 'insensitive' } },
    ]
  }

  // Run total count and metric counts across all matching jobs
  const [totalJobs, highMatchJobs, appliedJobs] = await Promise.all([
    prisma.job.count({ where: whereClause }),
    prisma.job.count({
      where: { ...whereClause, matchScore: { gte: 80 } },
    }),
    prisma.job.count({
      where: { ...whereClause, status: 'APPLIED' },
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(totalJobs / PAGE_SIZE))
  const currentPage = Math.min(requestedPage, totalPages)
  const skip = (currentPage - 1) * PAGE_SIZE

  const jobs = await prisma.job.findMany({
    where: whereClause,
    orderBy: [{ matchScore: 'desc' }, { id: 'desc' }],
    take: PAGE_SIZE,
    skip,
  })

  return {
    jobs,
    totalJobs,
    highMatchJobs,
    appliedJobs,
    currentPage,
    totalPages,

  }
}

export default function JobsDashboardPage() {
  const { jobs, totalJobs, highMatchJobs, appliedJobs, currentPage, totalPages } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()

  const getScoreBadge = (score: number | null) => {
    if (!score) return <span className="text-xs text-slate-400">N/A</span>
    if (score >= 80) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200">
          {score}% Match
        </span>
      )
    }
    if (score >= 65) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          {score}% Match
        </span>
      )
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-burgundy-50 text-burgundy-800 border border-burgundy-200">
        {score}% Match
      </span>
    )
  }


  function handlePageChange(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('page', String(nextPage))
    setSearchParams(nextParams)
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header & Metrics Overview */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Finder Feed</h1>
          <p className="text-sm text-slate-500 mt-1">
            Opportunities matched and scored against your profile settings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              fetch('/api/cron/jobs').then(() => window.location.reload())
            }}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            Sync Opportunities Now
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Discovered</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{totalJobs}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
            All
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-teal-700 uppercase tracking-wide">High Match (&ge;80%)</p>
            <p className="text-2xl font-bold text-teal-800 mt-1">{highMatchJobs}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
            &ge;80
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-burgundy-800 uppercase tracking-wide">Applied</p>
            <p className="text-2xl font-bold text-burgundy-900 mt-1">{appliedJobs}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-burgundy-50 text-burgundy-800 flex items-center justify-center font-bold">
            ✓
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <input
          type="text"
          placeholder="Search by title or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') navigate(`/jobs?q=${encodeURIComponent(search)}`)
          }}
          className="w-full sm:w-80 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
        />

        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Link
            to="/jobs"
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            All
          </Link>
          <Link
            to="/jobs?type=REMOTE"
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-50 hover:bg-teal-100 text-teal-800"
          >
            Remote
          </Link>
          <Link
            to="/jobs?minScore=80"
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-100 hover:bg-teal-200 text-teal-900 font-semibold"
          >
            &ge;80% Match
          </Link>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {jobs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="text-base font-semibold">No job listings found.</p>
            <p className="text-xs text-slate-400 mt-1">
              Click &quot;Sync Opportunities Now&quot; to aggregate new matches.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Role & Company
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Match Score
                  </th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-semibold text-sm text-slate-900">{job.title}</div>
                      <div className="text-xs text-slate-500">{job.company} • {job.source}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {job.locationType} - {job.locationRaw}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getScoreBadge(job.matchScore)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${job.status === 'APPLIED'
                          ? 'bg-burgundy-800 text-white'
                          : 'bg-slate-100 text-slate-700'
                          }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <Link
                        to={`/jobs/${job.id}`}
                        className="inline-flex items-center px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium shadow-sm transition"
                      >
                        Inspect & Apply
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      <Outlet />
    </div>
  )
}