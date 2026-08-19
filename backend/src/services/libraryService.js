import fs from 'node:fs/promises'
import { Chunk, Document, Folder } from '../models/models.js'

export async function removeDocument({ documentId, userId }) {
  const document = await Document.findOne({ _id: documentId, userId })
  if (!document) return null

  await Chunk.deleteMany({ documentId: document._id, userId })
  await Document.deleteOne({ _id: document._id, userId })
  if (document.fileUrl) await fs.unlink(document.fileUrl).catch(() => {})
  return document
}

export async function removeFolder({ folderId, userId }) {
  const folder = await Folder.findOne({ _id: folderId, userId }).lean()
  if (!folder) return null

  const folders = await Folder.find({ userId, courseId: folder.courseId }).select('_id parentFolderId').lean()
  const folderIds = new Set([String(folder._id)])
  let foundChild = true
  while (foundChild) {
    foundChild = false
    for (const child of folders) {
      if (child.parentFolderId && folderIds.has(String(child.parentFolderId)) && !folderIds.has(String(child._id))) {
        folderIds.add(String(child._id))
        foundChild = true
      }
    }
  }

  const documents = await Document.find({ userId, folderId: { $in: [...folderIds] } }).select('_id fileUrl').lean()
  if (documents.length) {
    await Chunk.deleteMany({ userId, documentId: { $in: documents.map(document => document._id) } })
    await Document.deleteMany({ userId, _id: { $in: documents.map(document => document._id) } })
    await Promise.all(documents.filter(document => document.fileUrl).map(document => fs.unlink(document.fileUrl).catch(() => {})))
  }
  await Folder.deleteMany({ userId, _id: { $in: [...folderIds] } })
  return { folder, folderCount: folderIds.size, documentCount: documents.length }
}