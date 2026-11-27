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

/**
 * Robust LLM Execution Wrapper with Automatic Groq Failover
 */
async function callAIWithFallback(prompt: string, systemInstruction?: string): Promise<string> {
  // Primary Attempt: Google Gemini
  try {
    const { text } = await generateText({
      model: google('gemini-3.8-flash'),
      system: systemInstruction,
      prompt,
      temperature: 0.2,
    })
    return text
  } catch (geminiError) {
    console.warn('Gemini API call failed/rate-limited. Retrying with Groq Fallback...', geminiError)
  
  // Secondary Fallback: Groq Llama-3.3-70b
  try {
    const { text } = await generateText({
      // model: groq('llama-3.3-70b-versatile'),
      model: groq('qwen/qwen3.8-27b') || groq('openai/gpt-oss-120b'),
      system: systemInstruction,
      prompt,
      temperature: 0.1,
    })
    if (!text || text.trim().length === 0) {
      throw new Error('Groq returned an empty response string.');
    }
    return text
  } catch (groqError) {
    console.error('Both Gemini and Groq AI requests failed:', groqError)
    throw new Error('AI Engine temporarily unavailable due to rate limits.')
  }
}
}


/**
 * Step 1: Evaluate Job Relevance, Location Matching, and Match Score in a Single Batched LLM Call
 */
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
Analyze the following job opportunity against the candidate's target preferences and CV background.

CANDIDATE TARGET PREFERENCES:
- Target Roles: ${userProfile.targetRoles.join(', ')}
- Target Skills: ${userProfile.skills.join(', ')}
- Target Cities: ${userProfile.targetCities.join(', ')}
- Target Countries: ${userProfile.targetCountries.join(', ')}

CANDIDATE BASE CV TEXT:
${userProfile.rawCvText.slice(0, 2000)}

JOB OPPORTUNITY:
- Title: ${jobTitle}
- Location String: ${locationRaw}
- Description Excerpt: ${jobDescription.slice(0, 2500)}

TASK:
Output ONLY valid JSON matching this exact structure:
{
  "isRelevant": boolean, // True if the job matches frontend/fullstack/software engineering roles
  "matchScore": number, // Integer 0-100 indicating match quality based on candidate skills
  "isInTargetLocation": boolean, // True if location is REMOTE OR matches target cities/countries
  "city": string or null,
  "country": string or null,
  "locationType": "ONSITE" | "REMOTE" | "HYBRID",
  "reasoning": "A concise 2-sentence explanation of why this job is or isn't a good fit."
}
  `.trim()

  const systemInstruction = 'You are an accurate career match AI. Respond strictly in valid JSON without markdown formatting.'

  const responseText = await callAIWithFallback(prompt, systemInstruction)
  const cleanedJson = responseText.replace(/```json|```/g, '').trim()

  try {
    console.log(cleanedJson)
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

/**
 * Step 2: On-Demand Tailoring for High-Match Opportunities
 */
export async function generateTailoredApplicationMaterial(
  jobTitle: string,
  company: string,
  jobDescription: string,
  userProfile: { fullName: string; rawCvText: string; skills: string[] }
): Promise<AITailoredOutput> {
  const prompt = `
CANDIDATE NAME: ${userProfile.fullName}
CANDIDATE BASE CV:
${userProfile.rawCvText.slice(0, 3000)}

JOB TITLE: ${jobTitle} at ${company}
JOB DESCRIPTION:
${jobDescription.slice(0, 3000)}

TASK:
1. Rewrite 3 bullet points from the candidate's experience to emphasize skills relevant to this specific role.
2. Draft a concise 200-word cover letter specifically addressing ${company}.

Output strictly in valid JSON with this schema:
{
  "tailoredCvBulletPoints": ["bullet 1", "bullet 2", "bullet 3"],
  "coverLetter": "Plaintext formatted cover letter string..."
}
  `.trim()

  const systemInstruction = 'You are a career strategist. Respond strictly in valid JSON without markdown tags.'

  const responseText = await callAIWithFallback(prompt, systemInstruction)
  const cleanedJson = responseText.replace(/```json|```/g, '').trim()

  try {
    return JSON.parse(cleanedJson) as AITailoredOutput
  } catch {
    return {
      tailoredCvBulletPoints: ['Experienced fullstack engineer skilled in React and Node.js.'],
      coverLetter: `Dear Hiring Team at ${company},\n\nI am excited to apply for the ${jobTitle} position. With my background in fullstack development, I am confident I can add immediate value to your team.\n\nBest regards,\n${userProfile.fullName}`,
    }
  }
}