import { Chunk } from '../models/models.js'

export async function retrieveContext({ userId, courseId, documentId, documentIds, query, limit = 6 }) {
  if (!Chunk.db?.readyState) return []
  const documentScope = documentId ? { documentId } : documentIds?.length ? { documentId: { $in: documentIds } } : {}
  const terms = query.toLowerCase().split(/\s+/).filter(term => term.length > 3).slice(0, 8)
  const regex = documentId ? /.*/ : terms.length ? new RegExp(terms.join('|'), 'i') : /.*/
  const chunks = await Chunk.find({ userId, courseId, ...documentScope, content: regex }).sort({ createdAt: -1 }).limit(documentId ? Math.max(limit, 20) : limit).lean()
  return chunks.map(chunk => ({ content: chunk.content, source: { document: chunk.documentName, page: chunk.pageNumber || 1, section: chunk.section || 'Course material' } }))
}

export function contextText(items) { return items.map(item => `[${item.source.document}, page ${item.source.page}, ${item.source.section}]\n${item.content}`).join('\n\n') }
