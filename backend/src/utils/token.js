import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function setAuthCookie(res, user) {
  const token = jwt.sign({ id: user._id.toString(), email: user.email }, env.jwtSecret, { expiresIn: '7d' })
  res.cookie('coursepilot_token', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800000 })
}
