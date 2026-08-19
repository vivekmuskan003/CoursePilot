import 'dotenv/config'

export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET || 'coursepilot-development-secret',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  groqKey: process.env.GROQ_API_KEY,
  groqModel: process.env.GROQ_MODEL || 'qwen/qwen3.6-27b',
  geminiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
  unstructuredKey: process.env.UNSTRUCTURED_API_KEY
}
