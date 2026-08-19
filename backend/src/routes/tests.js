import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { Document, Test } from '../models/models.js'
import { retrieveContext, contextText } from '../rag/retrieval.js'
import { quizPrompt, explanationPrompt } from '../rag/prompts.js'
import { generateWithFallback, parseJson } from '../providers/llmService.js'

const router = Router()
router.use(requireAuth)

function normalizeQuestionType(value) {
  const type = String(value || '').trim().toLowerCase()
  if (type === 'mcq-based' || type === 'mcq') return 'MCQ'
  if (type === 'descriptive' || type === 'subjective') return 'descriptive'
  if (type === 'mcq and descriptive' || type === 'mixed' || type === 'both') return 'MCQ and descriptive'
  return 'MCQ'
}

router.get('/', async (req, res, next) => {
  try { res.json(await Test.find({ userId: req.user.id, ...(req.query.courseId ? { courseId: req.query.courseId } : {}) }).sort({ createdAt: -1 })) } catch (error) { next(error) }
})

router.delete('/', async (req, res, next) => {
  try {
    const result = await Test.deleteMany({ userId: req.user.id, ...(req.query.courseId ? { courseId: req.query.courseId } : {}) })
    res.json({ deletedCount: result.deletedCount })
  } catch (error) { next(error) }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const test = await Test.findOneAndDelete({ _id: req.params.id, userId: req.user.id })
    if (!test) return res.status(404).json({ message: 'Test not found.' })
    res.json({ deleted: true })
  } catch (error) { next(error) }
})

router.post('/generate', async (req, res, next) => {
  try {
    const config = {
      ...req.body,
      questionType: normalizeQuestionType(req.body.questionType),
      number: Math.max(1, Number(req.body.number) || 10),
      duration: Math.max(1, Number(req.body.duration) || 15),
      topics: Array.isArray(req.body.topics) ? req.body.topics : String(req.body.topics || '').split(',').map(topic => topic.trim()).filter(Boolean)
    }
    if (config.documentId && !(await Document.exists({ _id: config.documentId, userId: req.user.id, courseId: config.courseId }))) return res.status(404).json({ message: 'The selected PDF is not available in this course.' })
    const pastPapers = !config.documentId && ['descriptive', 'MCQ and descriptive'].includes(config.questionType)
      ? await Document.find({ userId: req.user.id, courseId: config.courseId, name: /past|previous|question.?paper|exam|midterm|final/i }).select('_id name').lean()
      : []
    const context = await retrieveContext({ userId: req.user.id, courseId: config.courseId, documentId: config.documentId, documentIds: pastPapers.map(document => document._id), query: (config.topics || []).join(' ') || 'past exam question paper descriptive questions', limit: 10 })
    const result = await generateWithFallback(quizPrompt(contextText(context).slice(0, 18000), config))
    let parsed = parseJson(result.text)
    if (!parsed?.questions?.length) {
      const repairPrompt = `Convert the following text into valid JSON only. Keep the same title and questions. Output format: {"title":"...","questions":[{"type":"mcq|subjective","question":"...","options":["..."],"correctAnswer":"...","explanation":"...","source":{"document":"...","page":1}}]}\n\nTEXT:\n${String(result.text || '').slice(0, 20000)}`
      const repaired = await generateWithFallback(repairPrompt)
      parsed = parseJson(repaired.text)
    }
    if (!parsed?.questions?.length) return res.status(503).json({ message: 'The AI returned an invalid test. Please try again.' })
    const test = await Test.create({ userId: req.user.id, courseId: config.courseId, documentId: config.documentId, documentName: config.documentName || (pastPapers.length ? 'Past exam papers' : undefined), title: parsed.title || 'CoursePilot practice test', subject: config.subject, topics: config.topics, difficulty: config.difficulty, questionType: config.questionType, duration: config.duration, negativeMarking: Number(config.negativeMarking) || 0, questions: parsed.questions })
    res.status(201).json(test)
  } catch (error) { error.publicMessage = error.publicMessage || error.message || 'Could not generate this test right now.'; next(error) }
})

router.post('/:id/submit', async (req, res, next) => {
  try {
    const test = await Test.findOne({ _id: req.params.id, userId: req.user.id })
    if (!test) return res.status(404).json({ message: 'Test not found.' })
    const answers = req.body.answers || {}
    const questions = Array.isArray(test.questions) ? test.questions : []
    const correct = questions.filter((question, index) => answers[index] && answers[index] === question.correctAnswer).length
    const incorrect = questions.filter((question, index) => answers[index] && answers[index] !== question.correctAnswer).length
    const unanswered = questions.length - correct - incorrect
    const score = correct - incorrect * Number(test.negativeMarking || 0)
    test.score = score; test.percentage = questions.length ? Math.round(score / questions.length * 100) : 0; await test.save()
    res.json({ test, correct, incorrect, unanswered })
  } catch (error) { next(error) }
})

router.post('/:id/questions/:questionId/explain', async (req, res, next) => {
  try {
    const test = await Test.findOne({ _id: req.params.id, userId: req.user.id })
    if (!test) return res.status(404).json({ message: 'Test not found.' })
    const question = test.questions[Number(req.params.questionId)]
    const context = await retrieveContext({ userId: req.user.id, courseId: test.courseId, documentId: test.documentId, query: question.question })
    const result = await generateWithFallback(explanationPrompt(contextText(context), question.question, req.body.answer))
    res.json({ explanation: result.text, sources: context.map(item => item.source), provider: result.provider })
  } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
  try { const test = await Test.findOne({ _id: req.params.id, userId: req.user.id }); if (!test) return res.status(404).json({ message: 'Test not found.' }); res.json(test) } catch (error) { next(error) }
})

export default router
