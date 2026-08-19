import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import authRoutes from './routes/auth.js'
import courseRoutes from './routes/courses.js'
import documentRoutes from './routes/documents.js'
import chatRoutes from './routes/chat.js'
import testRoutes from './routes/tests.js'

const app = express()
app.use(cors({ origin: env.clientOrigin, credentials: true }))
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())
app.get('/api/health', (_, res) => res.json({ ok: true, service: 'CoursePilot API' }))
app.use('/api/auth', authRoutes)
app.use('/api/courses', courseRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/tests', testRoutes)
app.use((error, req, res, next) => { console.error(error); res.status(error.status || 500).json({ message: error.publicMessage || 'Something went wrong. Please try again.' }) })
export default app
