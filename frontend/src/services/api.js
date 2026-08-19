import axios from 'axios'

const api = axios.create({ baseURL: '/api', withCredentials: true })

export const authApi = {
  me: () => api.get('/auth/me'),
  login: (payload) => api.post('/auth/login', payload),
  signup: (payload) => api.post('/auth/signup', payload),
  logout: () => api.post('/auth/logout'),
  update: (payload) => api.put('/auth/me', payload)
}

export const courseApi = {
  list: () => api.get('/courses'),
  create: (payload) => api.post('/courses', payload)
}

export const chatApi = {
  ask: (payload) => api.post('/chat', payload),
  list: () => api.get('/chats')
}

export const documentApi = {
  list: (courseId) => api.get('/documents', { params: { courseId } }),
  upload: (formData) => api.post('/documents/upload', formData),
  remove: (documentId) => api.delete(`/documents/${documentId}`),
  listFolders: (courseId) => api.get('/documents/folders', { params: { courseId } }),
  createFolder: (payload) => api.post('/documents/folders', payload),
  removeFolder: (folderId) => api.delete(`/documents/folders/${folderId}`)
}

export const testApi = {
  list: (courseId) => api.get('/tests', { params: { courseId } }),
  remove: (testId) => api.delete(`/tests/${testId}`),
  removeAll: (courseId) => api.delete('/tests', { params: { courseId } }),
  generate: (payload) => api.post('/tests/generate', payload),
  submit: (testId, answers) => api.post(`/tests/${testId}/submit`, { answers }),
  explain: (testId, questionId, payload) => api.post(`/tests/${testId}/questions/${questionId}/explain`, payload)
}

export default api
