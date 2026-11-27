import { useState } from 'react'
import { Form, useFetcher, useLoaderData } from 'react-router'
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { requireUserId } from '~/lib/auth/session.server'
import { prisma } from '~/lib/db.server'

export async function loader({ request }: LoaderFunctionArgs) {
  const userId = await requireUserId(request)

  let profile = await prisma.userProfile.findUnique({
    where: { userId },
  })

  if (!profile) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    profile = await prisma.userProfile.create({
      data: {
        userId,
        fullName: user?.name || 'Developer User',
        rawCvText: '',
        skills: ['React', 'React Router', 'TypeScript', 'Tailwind CSS', 'Node.js', 'PostgreSQL', 'Prisma'],
        targetRoles: ['Frontend Developer', 'Fullstack Developer'],
        targetCities: ['Port Harcourt', 'Abuja', 'Lagos', 'Owerri'],
        targetCountries: ['Nigeria', 'Canada', 'United Kingdom', 'United States', 'Germany'],
      },
    })
  }

  return { profile }
}

export async function action({ request }: ActionFunctionArgs) {
  const userId = await requireUserId(request)
  const formData = await request.formData()

  const fullName = formData.get('fullName') as string
  const phone = formData.get('phone') as string
  const rawCvText = formData.get('rawCvText') as string

  const skillsStr = formData.get('skills') as string
  const targetRolesStr = formData.get('targetRoles') as string
  const targetCitiesStr = formData.get('targetCities') as string
  const targetCountriesStr = formData.get('targetCountries') as string

  const parseCommaList = (str: string) =>
    str
      ? str
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []

  await prisma.userProfile.update({
    where: { userId },
    data: {
      fullName,
      phone,
      rawCvText,
      skills: parseCommaList(skillsStr),
      targetRoles: parseCommaList(targetRolesStr),
      targetCities: parseCommaList(targetCitiesStr),
      targetCountries: parseCommaList(targetCountriesStr),
    },
  })

  return { success: true, message: 'Preferences updated successfully!' }
}

export default function SettingsPage() {
  const { profile } = useLoaderData<typeof loader>()
  const pdfFetcher = useFetcher()
  const [cvText, setCvText] = useState(profile.rawCvText || '')

  const isUploadingPdf = pdfFetcher.state !== 'idle'

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Job Preferences & CV Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure target criteria for the AI engine and manage your parsed resume base.
        </p>
      </div>

      {/* PDF Upload Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Upload Resume PDF</h2>
            <p className="text-xs text-slate-500">
              Upload your PDF resume to extract structured text automatically for AI tailoring.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
            PDF Parser Ready
          </span>
        </div>

        <pdfFetcher.Form
          method="post"
          action="/api/parse-cv"
          encType="multipart/form-data"
          className="border-2 border-dashed border-slate-300 hover:border-teal-600 rounded-xl p-8 text-center bg-slate-50 transition cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div>
            <label htmlFor="cvFile" className="text-sm font-medium text-teal-600 hover:text-teal-700 cursor-pointer">
              Choose a PDF file
            </label>
            <span className="text-sm text-slate-500"> or drag and drop here</span>
            <input
              id="cvFile"
              name="cvFile"
              type="file"
              accept=".pdf"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  pdfFetcher.submit(e.target.form)
                }
              }}
            />
          </div>
          <p className="text-xs text-slate-400">PDF documents up to 10MB supported</p>
        </pdfFetcher.Form>

        {pdfFetcher.data?.error && (
          <div className="p-3 rounded-lg bg-burgundy-50 border border-burgundy-200 text-burgundy-800 text-sm">
            {pdfFetcher.data.error}
          </div>
        )}

        {pdfFetcher.data?.success && (
          <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-sm">
            {pdfFetcher.data.message}
          </div>
        )}
      </div>

      {/* Main Settings Form */}
      <Form method="post" className="space-y-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-lg font-semibold text-slate-900 border-b border-slate-100 pb-3">
            Target Match Preferences
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                name="fullName"
                defaultValue={profile.fullName}
                required
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Phone Number</label>
              <input
                type="text"
                name="phone"
                defaultValue={profile.phone || ''}
                placeholder="+234..."
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                Target Roles (Comma-separated)
              </label>
              <input
                type="text"
                name="targetRoles"
                defaultValue={profile.targetRoles.join(', ')}
                placeholder="Frontend Developer, Fullstack Developer, React Engineer"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Target Onsite Cities (Comma-separated)
              </label>
              <input
                type="text"
                name="targetCities"
                defaultValue={profile.targetCities.join(', ')}
                placeholder="Port Harcourt, Abuja, Lagos, Owerri"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Target Remote Countries (Comma-separated)
              </label>
              <input
                type="text"
                name="targetCountries"
                defaultValue={profile.targetCountries.join(', ')}
                placeholder="Nigeria, Canada, United Kingdom, United States, Germany"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700">
                Core Match Skills (Comma-separated)
              </label>
              <input
                type="text"
                name="skills"
                defaultValue={profile.skills.join(', ')}
                placeholder="React, React Router, TypeScript, Prisma, PostgreSQL, Tailwind CSS"
                className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-slate-900 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>
          </div>
        </div>

        {/* Parsed CV Text Editor */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Extracted CV Text Base</h2>
            <span className="text-xs text-slate-400">
              Used directly by Gemini to tailor bullet points and write cover letters.
            </span>
          </div>

          <textarea
            name="rawCvText"
            rows={12}
            value={pdfFetcher.data?.rawCvText || cvText}
            onChange={(e) => setCvText(e.target.value)}
            placeholder="Parsed CV text will appear here after PDF upload..."
            className="w-full rounded-xl border border-slate-300 p-4 text-slate-800 font-mono text-xs focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 bg-slate-50"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm shadow-sm transition"
          >
            Save Profile & Preferences
          </button>
        </div>
      </Form>
    </div>
  )
}