import { useState } from 'react'
import Modal from '../components/Modal.jsx'
import { useStore } from '../store.jsx'
import { parseTime, periodLabel, periodStart, periodEnd, FIRST_PERIOD_START, LAST_PERIOD } from '../components/TimetableGrid.jsx'

const DAYS = ['월', '화', '수', '목', '금', '토']
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

const EMPTY = { code: '', name: '', professor: '', credits: 3, capacity: 40, time: '' }

export default function Courses() {
  const { state, dispatch } = useStore()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)

  const list = state.courses
    .filter((c) => c.name.includes(q) || c.code.toLowerCase().includes(q.toLowerCase()) || c.professor.includes(q))
    .sort((a, b) => a.code.localeCompare(b.code))

  const remove = (c) => {
    if (window.confirm(`'${c.name}' 과목을 삭제할까요? 해당 과목의 수강·성적 기록도 함께 삭제됩니다.`)) dispatch({ type: 'deleteCourse', id: c.id })
  }

  return (
    <section className="card">
      <div className="toolbar">
        <input placeholder="과목명, 코드, 교수명 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="spacer" />
        <button className="btn primary" onClick={() => setEditing(EMPTY)}>+ 과목 개설</button>
      </div>
      <table>
        <thead>
          <tr><th>과목코드</th><th>과목명</th><th>담당교수</th><th className="num">학점</th><th>강의시간</th><th className="num">수강인원</th><th /></tr>
        </thead>
        <tbody>
          {list.map((c) => {
            const n = c.enrolledCount
            return (
              <tr key={c.id}>
                <td>{c.code}</td>
                <td><b>{c.name}</b></td>
                <td>{c.professor}</td>
                <td className="num">{c.credits}</td>
                <td>{c.time}{periodLabel(parseTime(c.time)) && <span className="muted small"> ({periodLabel(parseTime(c.time))})</span>}</td>
                <td className="num"><span className={n >= c.capacity ? 'full' : ''}>{n} / {c.capacity}</span></td>
                <td className="actions">
                  <button className="btn small" onClick={() => setEditing(c)}>수정</button>
                  <button className="btn small danger" onClick={() => remove(c)}>삭제</button>
                </td>
              </tr>
            )
          })}
          {list.length === 0 && <tr><td colSpan={7} className="empty">과목이 없습니다.</td></tr>}
        </tbody>
      </table>

      {editing && (
        <CourseForm
          initial={editing}
          existing={state.courses}
          enrolledCount={editing.enrolledCount ?? 0}
          onClose={() => setEditing(null)}
          onSave={async (c) => { const r = await dispatch({ type: 'saveCourse', payload: c }, { silent: true }); if (r.ok) setEditing(null); return r }}
        />
      )}
    </section>
  )
}

function CourseForm({ initial, existing, enrolledCount, onClose, onSave }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState('')
  // 강의시간은 요일 + 시작 교시 + 연속 교시 수로 입력받아 "월 13:00-15:50" 로 저장
  // (1교시 09:00 시작, 수업 50분 + 쉬는 시간 10분)
  const t0 = parseTime(initial.time)
  const [days, setDays] = useState(t0?.days ?? [])
  const [first, setFirst] = useState(t0 ? Math.min(LAST_PERIOD, Math.max(1, Math.floor((t0.start - FIRST_PERIOD_START) / 60) + 1)) : 1)
  const [count, setCount] = useState(t0 ? Math.min(4, Math.max(1, Math.round((t0.end - t0.start + 10) / 60))) : Number(initial.credits) || 3)
  const maxCount = Math.min(4, LAST_PERIOD - first + 1)
  const toggleDay = (d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : DAYS.filter((x) => x === d || days.includes(x)))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const code = f.code.trim().toUpperCase()
    if (!code || !f.name.trim() || !f.professor.trim()) return setErr('과목코드, 과목명, 담당교수는 필수입니다.')
    if (existing.some((c) => c.code === code && c.id !== f.id)) return setErr('이미 존재하는 과목코드입니다.')
    const capacity = Number(f.capacity)
    if (!(capacity > 0)) return setErr('정원은 1명 이상이어야 합니다.')
    if (capacity < enrolledCount) return setErr(`현재 수강인원(${enrolledCount}명)보다 정원을 작게 할 수 없습니다.`)
    if (days.length === 0) return setErr('강의 요일을 하나 이상 선택하세요.')
    const n = Math.min(count, maxCount)
    const time = `${days.join('')} ${toHHMM(periodStart(first))}-${toHHMM(periodEnd(first, n))}`
    const res = await onSave({ ...f, code, name: f.name.trim(), professor: f.professor.trim(), credits: Number(f.credits), capacity, time })
    if (!res.ok) setErr(res.message)
  }

  return (
    <Modal title={f.id ? '과목 수정' : '과목 개설'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label>과목코드<input value={f.code} onChange={set('code')} placeholder="CSE101" /></label>
        <label>과목명<input value={f.name} onChange={set('name')} /></label>
        <label>담당교수<input value={f.professor} onChange={set('professor')} /></label>
        <label>학점<select value={f.credits} onChange={set('credits')}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}학점</option>)}</select></label>
        <label>정원<input type="number" min="1" value={f.capacity} onChange={set('capacity')} /></label>
        <div className="form-wide">
          <span className="field-label">강의시간</span>
          <div className="time-picker">
            {DAYS.map((d) => (
              <button type="button" key={d} className={days.includes(d) ? 'day on' : 'day'} onClick={() => toggleDay(d)}>{d}</button>
            ))}
            <select value={first} onChange={(e) => setFirst(Number(e.target.value))} aria-label="시작 교시">
              {Array.from({ length: LAST_PERIOD }, (_, i) => i + 1).map((p) => (
                <option key={p} value={p}>{p}교시 ({toHHMM(periodStart(p))})</option>
              ))}
            </select>
            <select value={Math.min(count, maxCount)} onChange={(e) => setCount(Number(e.target.value))} aria-label="연속 교시 수">
              {Array.from({ length: maxCount }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}시간{n > 1 ? ' 연강' : ''}</option>
              ))}
            </select>
          </div>
          <p className="muted small">
            {toHHMM(periodStart(first))} ~ {toHHMM(periodEnd(first, Math.min(count, maxCount)))} · 한 교시는 수업 50분 + 쉬는 시간 10분
          </p>
        </div>
        {err && <p className="error">{err}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn primary">저장</button>
        </div>
      </form>
    </Modal>
  )
}
