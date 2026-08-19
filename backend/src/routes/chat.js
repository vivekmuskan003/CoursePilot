import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { Chat, Document, Folder, Message } from '../models/models.js'
import { retrieveContext, contextText } from '../rag/retrieval.js'
import { groundingPrompt } from '../rag/prompts.js'
import { generateWithFallback, removeReasoning } from '../providers/llmService.js'
import { removeDocument, removeFolder } from '../services/libraryService.js'

const router = Router()
router.use(requireAuth)

router.get('/chats', async (req, res, next) => {
  try { res.json(await Chat.find({ userId: req.user.id }).sort({ updatedAt: -1 })) } catch (error) { next(error) }
})

router.post('/', async (req, res, next) => {
  try {
    const { courseId, documentId, message, chatId } = req.body
    if (!message?.trim()) return res.status(400).json({ message: 'Ask a question to get started.' })

    const deleteMatch = message.match(/^\s*(?:please\s+)?(?:delete|remove)\s+(?:the\s+)?(?:(?:file|document|folder)\s+)?["']?(.+?)["']?\s*[.!?]*\s*$/i)
    if (deleteMatch) {
      const requestedName = deleteMatch[1].trim()
      const name = new RegExp(`^${requestedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      const document = await Document.findOne({ userId: req.user.id, ...(courseId ? { courseId } : {}), name })
      const folder = document ? null : await Folder.findOne({ userId: req.user.id, ...(courseId ? { courseId } : {}), name })
      if (document) {
        await removeDocument({ documentId: document._id, userId: req.user.id })
        return res.json({ answer: `Deleted ${document.name} and removed its indexed course content.`, sources: [], grounded: false, action: 'delete', deleted: { type: 'document', id: document._id } })
      }
      if (folder) {
        const result = await removeFolder({ folderId: folder._id, userId: req.user.id })
        return res.json({ answer: `Deleted folder ${folder.name} and its ${result.documentCount} indexed file${result.documentCount === 1 ? '' : 's'}.`, sources: [], grounded: false, action: 'delete', deleted: { type: 'folder', id: folder._id } })
      }
      return res.json({ answer: `I couldn't find a file or folder named "${requestedName}" in this course.`, sources: [], grounded: false, action: 'delete', deleted: null })
    }

    if (documentId) {
      const document = await Document.exists({ _id: documentId, userId: req.user.id, courseId })
      if (!document) return res.status(404).json({ message: 'That document is not available in this course.' })
    }
    const chat = chatId ? await Chat.findOne({ _id: chatId, userId: req.user.id }) : await Chat.create({ userId: req.user.id, courseId, title: message.slice(0, 60) })
    const history = chat ? await Message.find({ chatId: chat._id }).sort({ createdAt: -1 }).limit(8).lean() : []
    const context = await retrieveContext({ userId: req.user.id, courseId, documentId, query: message, limit: 4 })
    const result = await generateWithFallback(groundingPrompt(contextText(context).slice(0, 18000), message, history.reverse()))
    const answer = removeReasoning(result.text) || (context.length ? `Based on ${context[0].source.document}, your material indicates: ${context[0].content}` : "I couldn't find enough information about this in your uploaded course material.")
    const generalAnswer = /couldn't find this specific topic in your uploaded PDF|not (?:covered|mentioned) in your uploaded PDF|not explicitly covered in your uploaded PDF|not directly covered in your uploaded PDF/i.test(answer)
    const sources = generalAnswer ? [] : [...new Map(context.map(item => [item.source.document, item.source])).values()]
    if (chat) { await Message.create({ chatId: chat._id, role: 'user', content: message }); await Message.create({ chatId: chat._id, role: 'assistant', content: answer, sources }) }
    res.json({ answer, sources, grounded: !generalAnswer && context.length > 0, provider: result.provider, chatId: chat?._id })
  } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id })
    if (!chat) return res.status(404).json({ message: 'Chat not found.' })
    const messages = (await Message.find({ chatId: chat._id }).sort({ createdAt: 1 })).map(message => ({ ...message.toObject(), content: message.role === 'assistant' ? removeReasoning(message.content) : message.content }))
    res.json({ chat, messages })
  } catch (error) { next(error) }
})

export default router
