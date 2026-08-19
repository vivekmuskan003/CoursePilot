import { env } from '../config/env.js'

function resolveGroqModel(model) {
  const value = String(model || '').trim()
  if (!value) return 'qwen/qwen3.6-27b'
  // Keep backward compatibility with old OpenAI-prefixed defaults.
  if (value.startsWith('openai/')) return 'qwen/qwen3.6-27b'
  return value
}

export async function groqGenerate(prompt) {
  if (!env.groqKey) throw new Error('Groq is not configured')
  const model = resolveGroqModel(env.groqModel)
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${env.groqKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: 'user', content: prompt }] }) })
  if (!response.ok) { const details = await response.text(); throw new Error(`Groq request failed for ${model}: ${response.status}${details ? ` - ${details.slice(0, 240)}` : ''}`) }
  return (await response.json()).choices?.[0]?.message?.content || ''
}
