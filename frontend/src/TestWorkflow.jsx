import { useEffect, useState } from 'react'
import { ArrowRight, Check, Clock3, X } from 'lucide-react'
import { testApi } from './services/api'
import './styles/test.css'

const initialConfig = { subject: '', topics: '', questionType: 'MCQ', difficulty: 'Moderate', number: 10, duration: 15, negativeMarking: 0, documentId: '' }

export default function TestWorkflow({ course, files = [], onExit }) {
  const [stage, setStage] = useState('config')
  const [config, setConfig] = useState(initialConfig)
  const [test, setTest] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [analysis, setAnalysis] = useState(false)
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => { if (stage !== 'quiz' || !seconds) return undefined; const timer = setInterval(() => setSeconds(value => Math.max(0, value - 1)), 1000); return () => clearInterval(timer) }, [stage, seconds])
  useEffect(() => { if (stage === 'quiz' && seconds === 0 && test) submitTest() }, [seconds])

  function update(name, value) { setConfig(previous => ({ ...previous, [name]: value })) }
  async function generate(event) {
    event.preventDefault()
    if (!course?._id) return setError('Your course is still loading. Please try again in a moment.')
    setGenerating(true)
    setError('')
    try {
      const source = files.find(file => file._id === config.documentId)
      const response = await testApi.generate({
        ...config,
        courseId: course._id,
        documentId: config.documentId || undefined,
        documentName: source?.name,
        topics: String(config.topics || '').split(',').map(topic => topic.trim()).filter(Boolean),
        number: Number(config.number),
        duration: Number(config.duration),
        negativeMarking: Number(config.negativeMarking) || 0
      })
      setTest(response.data)
      setSeconds(Number(config.duration) * 60)
      setStage('quiz')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not generate this test.')
    } finally {
      setGenerating(false)
    }
  }
  async function submitTest() { if (!test || result) return; try { const response = await testApi.submit(test._id, answers); setResult(response.data); setStage('result') } catch (requestError) { setError(requestError.response?.data?.message || 'Could not submit this test.') } }
  function choose(index, value) { setAnswers(previous => ({ ...previous, [index]: value })) }
  const formatTime = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`

  if (stage === 'config') return <div className="test-screen test-config"><header className="test-head"><button className="brand" onClick={onExit}>CoursePilot</button><button className="icon-button" onClick={onExit}><X size={18} /></button></header><main className="test-config-main"><div className="eyebrow">Build your assessment</div><h1>What should this test measure?</h1><p>Choose the format and scope. Descriptive questions prioritize uploaded past exam papers when available.</p><form className="test-config-form" onSubmit={generate}><label>Subject<input value={config.subject} onChange={event => update('subject', event.target.value)} placeholder={course?.name || 'Physics'} /></label><label>Questions from PDF <span>(optional)</span><select value={config.documentId} onChange={event => update('documentId', event.target.value)}><option value="">Auto-select / all course material</option>{files.map(file => <option value={file._id} key={file._id}>{file.name}</option>)}</select></label><label>Topics <span>(optional)</span><input value={config.topics} onChange={event => update('topics', event.target.value)} placeholder="Speed, Acceleration" /></label><label>Test format<select value={config.questionType} onChange={event => update('questionType', event.target.value)}><option value="MCQ">MCQ-based</option><option value="descriptive">Descriptive Q/A-based</option><option value="MCQ and descriptive">Both</option></select></label><label>Difficulty<select value={config.difficulty} onChange={event => update('difficulty', event.target.value)}><option>Easy</option><option>Moderate</option><option>Hard</option><option>Mixed</option></select></label><label>Number of questions<input type="number" min="1" max="50" value={config.number} onChange={event => update('number', event.target.value)} /></label><label>Duration (minutes)<input type="number" min="1" max="180" value={config.duration} onChange={event => update('duration', event.target.value)} /></label><label>Negative marking per wrong answer<input type="number" min="0" max="1" step="0.25" value={config.negativeMarking} onChange={event => update('negativeMarking', event.target.value)} /></label>{error && <div className="form-error">{error}</div>}<div className="test-config-actions"><button type="button" className="button button-quiet" onClick={onExit}>Cancel</button><button type="submit" className="button button-dark" disabled={generating}>{generating ? 'Generating...' : 'Generate test'} <ArrowRight size={16} /></button></div></form></main></div>

  if (stage === 'quiz') return <div className="test-screen quiz-screen"><header className="test-head"><button className="brand" onClick={onExit}>CoursePilot</button><div className="test-title"><span>{config.subject || course?.name}</span><strong>{test.title}</strong></div><span className="timer-badge"><Clock3 size={14} /> {formatTime(seconds)}</span></header><main className="quiz-main"><div className="quiz-progress"><span>{Object.keys(answers).length} of {test.questions.length} answered</span><div><i style={{ width: `${Object.keys(answers).length / test.questions.length * 100}%` }} /></div><span>{Math.round(Object.keys(answers).length / test.questions.length * 100)}%</span></div>{test.questions.map((question, index) => <article className="question-card" key={index}><div className="question-kicker">QUESTION {index + 1} OF {test.questions.length} <span>{question.type === 'subjective' ? 'DESCRIPTIVE Q/A' : 'MCQ'}</span></div><h2>{question.question}</h2>{question.type === 'subjective' ? <textarea value={answers[index] || ''} onChange={event => choose(index, event.target.value)} placeholder="Write your answer..." /> : <div className="answer-options">{(question.options || []).map((option, optionIndex) => <button className={answers[index] === option ? 'chosen' : ''} key={optionIndex} onClick={() => choose(index, option)}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}</div>}</article>)}<button className="button button-dark submit-test" onClick={submitTest}>Submit test <ArrowRight size={16} /></button></main></div>

  return <div className="test-screen result-screen"><header className="test-head"><button className="brand" onClick={onExit}>CoursePilot</button><div className="test-title"><span>{config.subject || course?.name}</span><strong>{test.title}</strong></div><button className="button button-soft" onClick={() => setAnalysis(previous => !previous)}>{analysis ? 'Hide analysis' : 'Show analysis'}</button></header><main className="result-main"><section className="result-summary"><div className="eyebrow">Test complete</div><h1>{result.correct} / {test.questions.length} correct</h1><p>Score: {result.test.percentage}% · {result.incorrect} wrong · {result.unanswered} unanswered</p></section>{analysis && <div className="analysis-list">{test.questions.map((question, index) => { const answer = answers[index]; const correct = answer === question.correctAnswer; return <article className={`analysis-card ${correct ? 'correct' : 'wrong'}`} key={index}><div><strong>Q{index + 1}. {correct ? 'Correct' : answer ? 'Needs review' : 'Unanswered'}</strong><p>{question.question}</p></div><div className="analysis-answer"><small>Your answer</small><p>{answer || 'No answer'}</p><small>Perfect answer</small><p>{question.correctAnswer}</p><small>Why</small><p>{question.explanation || 'Review the course material for this question.'}</p></div></article>})}</div>}<button className="button button-dark" onClick={onExit}>Return to workspace <ArrowRight size={16} /></button></main></div>
}
