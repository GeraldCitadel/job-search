import { extractText, getDocumentProxy } from 'unpdf'

/* Extracts raw text from an uploaded PDF File buffer. */
export async function parsePdfToText(fileBuffer: Buffer): Promise<string> {
  try {
    const uint8Array = new Uint8Array(fileBuffer)
    const pdf = await getDocumentProxy(uint8Array)
    const { text } = await extractText(pdf, { mergePages: true })

    if (!text || text.trim().length === 0) {
      throw new Error('No readable text found in PDF. Make sure it is not an image-only scan.')
    }

    // Clean up excessive whitespace/formatting noise for the AI context window
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  } catch (error) {
    console.error('Error parsing PDF:', error)
    throw new Error('Failed to extract text from PDF document.')
  }
}