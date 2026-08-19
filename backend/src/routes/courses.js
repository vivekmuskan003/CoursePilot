import { Router } from 'express'
import { Course } from '../models/models.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router(); router.use(requireAuth)
router.get('/', async (req, res, next) => { try { res.json(await Course.find({ userId: req.user.id }).sort({ createdAt: -1 })) } catch (error) { next(error) } })
router.post('/', async (req, res, next) => { try { if (!req.body.name?.trim()) return res.status(400).json({ message: 'Course name is required.' }); res.status(201).json(await Course.create({ userId: req.user.id, name: req.body.name.trim(), description: req.body.description })) } catch (error) { next(error) } })
router.get('/:id', async (req, res, next) => { try { const course = await Course.findOne({ _id: req.params.id, userId: req.user.id }); if (!course) return res.status(404).json({ message: 'Course not found.' }); res.json(course) } catch (error) { next(error) } })
router.put('/:id', async (req, res, next) => { try { const course = await Course.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { name: req.body.name, description: req.body.description }, { new: true }); if (!course) return res.status(404).json({ message: 'Course not found.' }); res.json(course) } catch (error) { next(error) } })
router.delete('/:id', async (req, res, next) => { try { await Course.deleteOne({ _id: req.params.id, userId: req.user.id }); res.json({ ok: true }) } catch (error) { next(error) } })
export default router
