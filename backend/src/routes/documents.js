import { Router } from 'express'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { Document, Course, Folder } from '../models/models.js'
import { requireAuth } from '../middleware/auth.js'
import { processPdf } from '../services/documentProcessor.js'
import { removeDocument, removeFolder } from '../services/libraryService.js'

const router = Router(); router.use(requireAuth)
const upload = multer({ dest: 'uploads/', limits: { fileSize: 15 * 1024 * 1024 }, fileFilter: (_, file, cb) => cb(null, file.mimetype === 'application/pdf') })
router.get('/', async (req, res, next) => { try { const query = { userId: req.user.id }; if (req.query.courseId) query.courseId = req.query.courseId; if (req.query.search) query.name = new RegExp(req.query.search, 'i'); res.json(await Document.find(query).sort({ createdAt: -1 })) } catch (error) { next(error) } })
router.post('/upload', upload.single('file'), async (req, res, next) => { try { if (!req.file) return res.status(400).json({ message: 'Please upload a PDF file under 15 MB.' }); const course = await Course.findOne({ _id: req.body.courseId, userId: req.user.id }); if (!course) return res.status(404).json({ message: 'Course not found.' }); const document = await Document.create({ userId: req.user.id, courseId: course._id, folderId: req.body.folderId || undefined, name: req.file.originalname, type: 'pdf', fileUrl: path.resolve(req.file.path), status: 'uploaded' }); processPdf(document._id).catch(error => console.error('Document processing failed:', error.message)); res.status(202).json(document) } catch (error) { next(error) } })
router.post('/:id/process', async (req, res, next) => { try { const document = await Document.findOne({ _id: req.params.id, userId: req.user.id }); if (!document) return res.status(404).json({ message: 'Document not found.' }); await processPdf(document._id); res.json(await Document.findById(document._id)) } catch (error) { next(error) } })
router.delete('/:id', async (req, res, next) => { try { const document = await removeDocument({ documentId: req.params.id, userId: req.user.id }); if (!document) return res.status(404).json({ message: 'Document not found.' }); res.json({ ok: true }) } catch (error) { next(error) } })
router.post('/folders', async (req, res, next) => { try { const course = await Course.exists({ _id: req.body.courseId, userId: req.user.id }); if (!course) return res.status(404).json({ message: 'Course not found.' }); if (req.body.parentFolderId && !(await Folder.exists({ _id: req.body.parentFolderId, courseId: req.body.courseId, userId: req.user.id }))) return res.status(404).json({ message: 'Parent folder not found.' }); res.status(201).json(await Folder.create({ userId: req.user.id, courseId: req.body.courseId, parentFolderId: req.body.parentFolderId || undefined, name: req.body.name })) } catch (error) { next(error) } })
router.get('/folders', async (req, res, next) => { try { const course = await Course.exists({ _id: req.query.courseId, userId: req.user.id }); if (!course) return res.status(404).json({ message: 'Course not found.' }); res.json(await Folder.find({ userId: req.user.id, courseId: req.query.courseId })) } catch (error) { next(error) } })
router.delete('/folders/:id', async (req, res, next) => { try { const result = await removeFolder({ folderId: req.params.id, userId: req.user.id }); if (!result) return res.status(404).json({ message: 'Folder not found.' }); res.json({ ok: true, ...result }) } catch (error) { next(error) } })
export default router
