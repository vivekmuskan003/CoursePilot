import app from './app.js'
import { connectDatabase } from './config/db.js'
import { env } from './config/env.js'

connectDatabase().catch(error => console.error('MongoDB connection failed:', error.message))
app.listen(env.port, () => console.log(`CoursePilot API listening on http://localhost:${env.port}`))
