import { useEffect, useState } from 'react'
import { ArrowLeft, Check, FileText, Trash2 } from 'lucide-react'
import { testApi } from './services/api'
import './styles/test.css'

export default function TestHistory({ course, onBack }) {
  const [tests, setTests] = useState([])
  const [error, setError] = useState('')
  useEffect(() => { if (course?._id) testApi.list(course._id).then(response => setTests(response.data)).catch(() => setError('Unable to load test history.')) }, [course])
  async function removeTest(test) {
    if (!window.confirm(`Delete "${test.title}"?`)) return
    try { await testApi.remove(test._id); setTests(previous => previous.filter(item => item._id !== test._id)); setError('') } catch (requestError) { setError(requestError.response?.data?.message || 'Unable to delete this test.') }
  }
  async function removeAllTests() {
    if (!tests.length || !window.confirm(`Delete all ${tests.length} tests from this course?`)) return
    try { await testApi.removeAll(course._id); setTests([]); setError('') } catch (requestError) { setError(requestError.response?.data?.message || 'Unable to delete test history.') }
  }
  const average = tests.length ? Math.round(tests.reduce((sum, test) => sum + (test.percentage || 0), 0) / tests.length) : 0
  return <div className="test-screen history-screen"><header className="test-head"><button className="brand" onClick={onBack}><ArrowLeft size={16} /> CoursePilot</button><div className="test-title"><span>{course?.name}</span><strong>Test history</strong></div></header><main className="history-main"><div className="eyebrow">Your progress</div><h1>Practice over time</h1><div className="history-stats"><div><strong>{tests.length}</strong><span>Tests completed</span></div><div><strong>{average}%</strong><span>Average score</span></div><div><strong>{tests.filter(test => (test.percentage || 0) >= 70).length}</strong><span>Strong attempts</span></div></div><section className="progress-chart"><div className="chart-heading"><h2>Score trend</h2><span>Latest {tests.length ? `${tests[0].percentage || 0}%` : 'No scores yet'}</span></div><div className="chart-bars">{tests.slice().reverse().map((test, index) => <div className="chart-bar-wrap" key={test._id}><div className="chart-bar" style={{ height: `${Math.max(4, Math.min(100, test.percentage || 0))}%` }} title={`${test.title}: ${test.percentage || 0}%`}><b>{test.percentage || 0}%</b></div><small>{index + 1}</small></div>)}{!tests.length && <p className="empty-history">Complete a test to start tracking progress.</p>}</div></section><section className="history-list"><div className="history-list-heading"><h2>Completed tests</h2>{tests.length > 0 && <button className="history-delete-all" onClick={removeAllTests}><Trash2 size={14} /> Delete all</button>}</div>{error && <div className="form-error">{error}</div>}{tests.map(test => <article className="history-item" key={test._id}><div className="history-icon"><FileText size={18} /></div><div className="history-item-info"><strong>{test.title}</strong><span>{test.documentName ? `PDF: ${test.documentName}` : 'All course material'} · {test.questionType || 'MCQ'} · {test.questions?.length || 0} questions</span></div><div className="history-score"><strong>{test.percentage || 0}%</strong><small><Check size={12} /> {test.score ?? 0} points</small></div><button className="history-delete" title={`Delete ${test.title}`} aria-label={`Delete ${test.title}`} onClick={() => removeTest(test)}><Trash2 size={16} /></button></article>)}</section></main></div>
}
