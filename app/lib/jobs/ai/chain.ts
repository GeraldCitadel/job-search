import { generateText } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { createGroq } from '@ai-sdk/groq'

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || '',
})

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY || '',
})

export interface AIJobEvaluation {
  isRelevant: boolean
  matchScore: number
  isInTargetLocation: boolean
  city?: string
  country?: string
  locationType: 'ONSITE' | 'REMOTE' | 'HYBRID'
  reasoning: string
}

export interface AITailoredOutput {
  tailoredCvBulletPoints: string[]
  coverLetter: string
}

async function callAIWithFallback(prompt: string, systemInstruction?: string): Promise<string> {
  // Primary Attempt: Google Gemini (fail fast on 429/503)
  try {
    const { text } = await generateText({
      model: google('gemini-3.8-flash'),
      system: systemInstruction,
      prompt,
      temperature: 0.2,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(20_000),
    })
    if (text && text.trim().length > 0) {
      return text
    }
  } catch (geminiError) {
    console.warn('Gemini failed/rate-limited; falling back to Groq:', geminiError)
  }

  // Secondary Fallback: Groq primary model
  try {
    const { text } = await generateText({
      model: groq('qwen/qwen3.8-27b'),
      system: systemInstruction,
      prompt,
      temperature: 0.1,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(20_000),
    })
    if (text && text.trim().length > 0) {
      return text
    }
    throw new Error('Groq primary returned an empty response.')
  } catch (groqPrimaryError) {
    console.warn('Groq primary failed; trying secondary Groq model:', groqPrimaryError)
  }

  // Tertiary Fallback: Groq secondary model
  try {
    const { text } = await generateText({
      model: groq('openai/gpt-oss-120b'),
      system: systemInstruction,
      prompt,
      temperature: 0.1,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(20_000),
    })
    if (!text || text.trim().length === 0) {
      throw new Error('Groq secondary returned an empty response.')
    }
    return text
  } catch (groqSecondaryError) {
    console.error('All AI providers failed:', groqSecondaryError)
    throw new Error('AI Engine temporarily unavailable due to rate limits.')
  }
}

export async function evaluateJobOpportunity(
  jobTitle: string,
  jobDescription: string,
  locationRaw: string,
  userProfile: {
    skills: string[]
    rawCvText: string
    targetRoles: string[]
    targetCities: string[]
    targetCountries: string[]
  }
): Promise<AIJobEvaluation> {
  const prompt = `
Analyze the following job opportunity against the candidate's target preferences and CV background across ANY industry or profession.

CANDIDATE TARGET PREFERENCES:
- Target Roles:
${userProfile.targetRoles.length > 0 ? userProfile.targetRoles.join(', ') : 'Infer from candidate CV'}
- Target Skills:
${userProfile.skills.length > 0 ? userProfile.skills.join(', ') : 'Infer from candidate CV'}
- Target Cities:
${userProfile.targetCities.length > 0 ? userProfile.targetCities.join(', ') : 'Any'}
- Target Countries:
${userProfile.targetCountries.length > 0 ? userProfile.targetCountries.join(', ') : 'Any'}

CANDIDATE BASE CV TEXT:
${userProfile.rawCvText.slice(0, 2000)}

JOB OPPORTUNITY:
- Title:
${jobTitle}
- Location String:
${locationRaw}
- Description Excerpt:
${jobDescription.slice(0, 2500)}

TASK:
Output ONLY valid JSON matching this exact structure:
{
  "isRelevant": boolean, // True if the job aligns with the candidate's target roles, domain expertise, or CV background
  "matchScore": number, // Integer 0-100 indicating overall fit based on role alignment, required qualifications, and candidate skills/experience
  "isInTargetLocation": boolean, // True if job is REMOTE, or if no location restrictions are set, or if it matches target cities/countries
  "city": string or null,
  "country": string or null,
  "locationType": "ONSITE" | "REMOTE" | "HYBRID",
  "reasoning": "A concise 2-sentence explanation of why this job is or isn't a good fit for the candidate."
}
  `.trim()

  const systemInstruction =
    'You are an accurate, industry-agnostic career match AI. Respond strictly in valid JSON without markdown formatting.'

  const responseText = await callAIWithFallback(prompt, systemInstruction)
  const cleanedJson = responseText.replace(/```json|```/g, '').trim()

  try {
    return JSON.parse(cleanedJson) as AIJobEvaluation
  } catch {
    console.error('Failed to parse AI evaluation JSON:', cleanedJson)
    return {
      isRelevant: false,
      matchScore: 0,
      isInTargetLocation: false,
      locationType: 'REMOTE',
      reasoning: 'Failed to parse AI evaluation JSON.',
    }
  }
}

export async function generateTailoredApplicationMaterial(
  jobTitle: string,
  company: string,
  jobDescription: string,
  userProfile: { fullName: string; rawCvText: string; skills: string[] }
): Promise<AITailoredOutput> {
  const prompt = `
CANDIDATE NAME: ${userProfile.fullName}
CANDIDATE KEY SKILLS: ${userProfile.skills.join(', ')}
CANDIDATE BASE CV:
${userProfile.rawCvText.slice(0, 3000)}

JOB TITLE: ${jobTitle} at ${company}
JOB DESCRIPTION:
${jobDescription.slice(0, 3000)}

TASK:
1. Rewrite 3 bullet points from the candidate's experience to emphasize qualifications and results relevant to this specific role.
2. Draft a concise 200-word cover letter specifically addressing ${company} and aligning the candidate's background with the role.

Output strictly in valid JSON with this schema:
{
  "tailoredCvBulletPoints": ["bullet 1", "bullet 2", "bullet 3"],
  "coverLetter": "Plaintext formatted cover letter string..."
}
  `.trim()

  const systemInstruction =
    'You are a career strategist supporting candidates across all industries. Respond strictly in valid JSON without markdown tags.'

  const responseText = await callAIWithFallback(prompt, systemInstruction)
  const cleanedJson = responseText.replace(/```json|```/g, '').trim()

  try {
    return JSON.parse(cleanedJson) as AITailoredOutput
  } catch {
    return {
      tailoredCvBulletPoints: [
        'Results-driven professional with proven experience aligned to the core requirements of this role.',
      ],
      coverLetter: `Dear Hiring Team at ${company},\n\nI am excited to apply for the ${jobTitle} position. With my background and skills, I am confident I can contribute immediate value to your team.\n\nBest regards,\n${userProfile.fullName}`,
    }
  }
}