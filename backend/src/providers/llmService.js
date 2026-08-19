import { groqGenerate } from './groqProvider.js'
import { geminiGenerate } from './geminiProvider.js'

export async function generateWithFallback(prompt) {
  try { return { text: await groqGenerate(prompt), provider: 'groq' } } catch (groqError) {
    try { return { text: await geminiGenerate(prompt), provider: 'gemini', fallback: true } } catch (geminiError) { const error = new Error('AI generation failed for all configured providers.'); error.publicMessage = `AI generation failed. Groq: ${groqError.message}; Gemini: ${geminiError.message}`; error.cause = { groq: groqError.message, gemini: geminiError.message }; throw error }
  }
}

export function removeReasoning(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .trim()
}

export function parseJson(text) {
  const cleaned = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  try { return JSON.parse(cleaned) } catch {
    const start = cleaned.indexOf('{'); const end = cleaned.lastIndexOf('}')
    if (start < 0 || end <= start) return null
    try { return JSON.parse(cleaned.slice(start, end + 1)) } catch { return null }
  }
}
