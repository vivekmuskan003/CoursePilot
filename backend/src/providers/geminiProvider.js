import { env } from '../config/env.js'

export async function geminiGenerate(prompt) {
  if (!env.geminiKey) throw new Error('Gemini is not configured')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiKey}`
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) })
  if (!response.ok) { const details = await response.text(); throw new Error(`Gemini request failed for ${env.geminiModel}: ${response.status}${details ? ` - ${details.slice(0, 240)}` : ''}`) }
  return (await response.json()).candidates?.[0]?.content?.parts?.[0]?.text || ''
}
