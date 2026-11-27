import React from 'react'

interface TailoredCvPdfProps {
  fullName: string
  email: string
  phone?: string
  jobTitle: string
  company: string
  bulletPoints: string[]
  rawCvText: string
}

export const TailoredCvPdf: React.FC<TailoredCvPdfProps> = ({
  fullName,
  email,
  phone,
  jobTitle,
  company,
  bulletPoints,
  rawCvText,
}) => {
  return (
    <div id="tailored-cv-document" className="p-8 bg-white font-sans text-slate-800 border border-slate-200 rounded-xl space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-tight">{fullName}</h1>
        <p className="text-sm font-medium text-teal-700 mt-0.5">
          Frontend / Fullstack Developer
        </p>
        <div className="flex gap-4 text-xs text-slate-500 mt-2">
          <span>{email}</span>
          {phone && <span>• {phone}</span>}
        </div>
      </div>

      {/* Target Focus Statement */}
      <div className="bg-teal-50/50 p-3.5 rounded-lg border border-teal-100">
        <span className="text-xs font-semibold text-teal-900 uppercase tracking-wider block mb-1">
          Target Role Application
        </span>
        <p className="text-xs text-slate-700">
          Tailored explicitly for the <strong className="text-slate-900">{jobTitle}</strong> position at{' '}
          <strong className="text-slate-900">{company}</strong>.
        </p>
      </div>

      {/* Highlighted Tailored Experience */}
      {bulletPoints && bulletPoints.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-1">
            Key Tailored Highlights
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700 leading-relaxed">
            {bulletPoints.map((bullet, idx) => (
              <li key={idx} className="pl-1">
                {bullet}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Full Base Background Excerpt */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-1">
          Professional Profile & Background
        </h2>
        <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
          {rawCvText ? rawCvText.slice(0, 1500) : 'Full profile summary available upon request.'}
        </p>
      </div>
    </div>
  )
}