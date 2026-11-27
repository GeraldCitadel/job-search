import { data } from 'react-router'
import type { ActionFunctionArgs } from 'react-router'
import { requireUserId } from '~/lib/auth/session.server'
import { prisma } from '~/lib/db.server'
import { parsePdfToText } from '~/lib/pdf-parser.server'

export async function action({ request }: ActionFunctionArgs) {
  const userId = await requireUserId(request)

  if (request.method !== 'POST') {
    return data({ error: 'Method not allowed' }, { status: 405 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('cvFile') as File | null

    if (!file || file.type !== 'application/pdf') {
      return data({ error: 'Please upload a valid PDF document (.pdf)' }, { status: 400 })
    }

    // Convert file to Node Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Extract text
    const extractedText = await parsePdfToText(buffer)

    // Save extracted CV text to DB profile
    const updatedProfile = await prisma.userProfile.update({
      where: { userId },
      data: {
        rawCvText: extractedText,
      },
    })

    return data({
      success: true,
      rawCvText: updatedProfile.rawCvText,
      message: 'CV uploaded and text extracted successfully!',
    })
  } catch (err: any) {
    return data({ error: err.message || 'Failed to process PDF' }, { status: 500 })
  }
}