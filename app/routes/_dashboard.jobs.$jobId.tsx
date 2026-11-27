import { useState } from 'react'
import { useFetcher, useLoaderData, useNavigate } from 'react-router'
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { TailoredCvPdf } from '~/components/pdf/TailoredCvPdf'
import { requireUserId } from '~/lib/auth/session.server'
import { prisma } from '~/lib/db.server'
import { generateTailoredApplicationMaterial } from '~/lib/jobs/ai/chain'

export async function loader({ params, request }: LoaderFunctionArgs) {
  const userId = await requireUserId(request)
  const { jobId } = params

  const job = await prisma.job.findFirst({
    where: { id: jobId, userId },
  })

  if (!job) throw new Response('Job not found', { status: 404 })

  const profile = await prisma.userProfile.findUnique({
    where: { userId },
  })

  return { job, profile }
}

export async function action({ request, params }: ActionFunctionArgs) {
  const userId = await requireUserId(request)
  const { jobId } = params
  const formData = await request.formData()
  const intent = formData.get('intent')

  if (intent === 'TAILOR') {
    const job = await prisma.job.findFirst({ where: { id: jobId, userId } })
    const profile = await prisma.userProfile.findUnique({ where: { userId } })

    if (job && profile) {
      const output = await generateTailoredApplicationMaterial(
        job.title,
        job.company,
        job.description,
        {
          fullName: profile.fullName,
          rawCvText: profile.rawCvText,
          skills: profile.skills,
        }
      )

      await prisma.job.update({
        where: { id: jobId },
        data: {
          tailoredCv: output.tailoredCvBulletPoints,
          coverLetter: output.coverLetter,
        },
      })
    }
    return { success: true }
  }

  if (intent === 'MARK_APPLIED') {
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: 'APPLIED',
        appliedAt: new Date(),
      },
    })
    return { success: true }
  }

  return null
}

export default function JobDetailDrawer() {
  const { job, profile } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const fetcher = useFetcher()
  const [copied, setCopied] = useState(false)

  const tailoredBullets = (job.tailoredCv as string[]) || []

  // 1-Click Application Flow Trigger
  const handleOneClickApply = () => {
    // 1. Copy Cover Letter to Clipboard
    if (job.coverLetter) {
      navigator.clipboard.writeText(job.coverLetter)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    }

    // 2. Open Job URL in New Tab
    window.open(job.url, '_blank', 'noopener,noreferrer')

    // 3. Update DB Status to APPLIED
    fetcher.submit({ intent: 'MARK_APPLIED' }, { method: 'post' })
  }

  // Client-Side PDF Download
  const handleDownloadPdf = async () => {
    const element = document.getElementById('tailored-cv-document')
    if (!element) return

    const canvas = await html2canvas(element, { scale: 2 })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')
    const imgWidth = 210
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
    pdf.save(`${profile?.fullName.replace(/\s+/g, '_')}_CV_${job.company}.pdf`)
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl overflow-y-auto p-6 space-y-6 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800">
                {job.matchScore}% Match
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">{job.title}</h2>
              <p className="text-xs text-slate-500">{job.company} • {job.locationRaw}</p>
            </div>
            <button
              onClick={() => navigate('/jobs')}
              className="text-slate-400 hover:text-slate-600 font-bold text-xl p-2 cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Action Bar */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap gap-2 items-center justify-between">
            <button
              onClick={handleOneClickApply}
              className="px-5 py-2.5 rounded-xl bg-burgundy-800 hover:bg-burgundy-900 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              🚀 1-Click Apply & Copy Cover Letter
            </button>

            <button
              onClick={handleDownloadPdf}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-sm transition cursor-pointer"
            >
              📄 Download PDF CV
            </button>

            {!job.coverLetter && (
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="TAILOR" />
                <button
                  type="submit"
                  disabled={fetcher.state !== 'idle'}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs shadow-sm hover:bg-slate-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {fetcher.state !== 'idle' ? 'Tailoring...' : '✨ Tailor CV & Cover Letter'}
                </button>
              </fetcher.Form>
            )}
          </div>

          {copied && (
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
              ✓ Cover Letter copied to clipboard! Job link opened in a new tab.
            </div>
          )}

          {/* Cover Letter Section */}
          {job.coverLetter && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  Tailored Cover Letter
                </h3>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(job.coverLetter || '')
                    setCopied(true)
                  }}
                  className="text-xs text-teal-600 hover:underline font-medium cursor-pointer"
                >
                  Copy Text
                </button>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
                {job.coverLetter}
              </div>
            </div>
          )}

          {/* Printable CV Render Preview */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Tailored Resume Preview
            </h3>
            <TailoredCvPdf
              fullName={profile?.fullName || 'Gerald Citadel'}
              email="geraldcitadel@gmail.com"
              phone={profile?.phone || ''}
              jobTitle={job.title}
              company={job.company}
              bulletPoints={tailoredBullets}
              rawCvText={profile?.rawCvText || ''}
            />
          </div>

          {/* Raw Job Description */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Job Description
            </h3>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
              {job.description}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}