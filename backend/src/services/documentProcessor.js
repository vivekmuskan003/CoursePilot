import fs from 'node:fs/promises'
import { PDFParse } from 'pdf-parse'
import { Chunk, Document } from '../models/models.js'

export async function processPdf(documentId) {
  const document = await Document.findById(documentId)
  if (!document) throw new Error('Document not found')
  document.status = 'processing'; await document.save()
  try {
    const buffer = await fs.readFile(document.fileUrl)
    const parser = new PDFParse({ data: buffer })
    const parsed = await parser.getText()
    await parser.destroy()
    const clean = parsed.text.replace(/\\s+/g, ' ').trim()
    const words = clean.split(' '); const size = 180; const chunks = []
    for (let index = 0; index < words.length; index += size) chunks.push({ userId: document.userId, courseId: document.courseId, documentId: document._id, documentName: document.name, content: words.slice(index, index + size).join(' '), pageNumber: Math.floor(index / 550) + 1, section: 'Extracted course material', chunkIndex: chunks.length })
    await Chunk.deleteMany({ documentId: document._id, userId: document.userId })
    if (chunks.length) await Chunk.insertMany(chunks)
    document.status = 'ready'; await document.save(); return document
  } catch (error) { document.status = 'failed'; document.error = error.message; await document.save(); throw error }
}
