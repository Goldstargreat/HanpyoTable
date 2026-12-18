import { useState } from 'react'
import Modal from '../components/Modal.jsx'
import StudentPhoto from '../components/StudentPhoto.jsx'
import { DEPARTMENTS, STATUSES, calcGpa, fmtGpa, useStore } from '../store.jsx'

const EMPTY = { studentNo: '', name: '', dept: DEPARTMENTS[0], year: 1, status: '재학', email: '' }

export default function Students() {
  const { state, dispatch } = useStore()
  const { students, courses, enrollments } = state
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('')
  const [editing, setEditing] = useState(null)
  const [detail, setDetail] = useState(null)

  const list = students
    .filter((s) => (!dept || s.dept === dept) && (s.name.includes(q) || s.studentNo.includes(q)))
    .sort((a, b) => a.studentNo.localeCompare(b.studentNo))

  const remove = (s) => {
    if (window.confirm(`${s.name} 학생을 삭제할까요? 수강 기록도 함께 삭제됩니다.`)) dispatch({ type: 'deleteStudent', id: s.id })
  }

  return (
    <section className="card">
      <div className="toolbar">
        <input placeholder="이름 또는 학번 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">전체 학과</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <div className="spacer" />
        <button className="btn primary" onClick={() => setEditing(EMPTY)}>+ 학생 등록</button>
      </div>

      <table>
        <thead>
          <tr><th>학번</th><th>이름</th><th>학과</th><th>학년</th><th>상태</th><th className="num">수강</th><th className="num">평점</th><th /></tr>
        </thead>
        <tbody>
          {list.map((s) => {
            const mine = enrollments.filter((e) => e.studentId === s.id)
            return (
              <tr key={s.id} className="clickable" onClick={() => setDetail(s)}>
                <td>{s.studentNo}</td>
                <td>
                  <span className="name-with-photo">
                    <StudentPhoto studentNo={s.studentNo} name={s.name} size={28} />
                    <b>{s.name}</b>
                  </span>
                </td>
                <td>{s.dept}</td>
                <td>{s.year}학년</td>
                <td><span className={`badge st-${s.status}`}>{s.status}</span></td>
                <td className="num">{mine.length}</td>
                <td className="num">{fmtGpa(calcGpa(mine, courses))}</td>
                <td className="actions" onClick={(e) => e.stopPropagation()}>
                  <button className="btn small" onClick={() => setEditing(s)}>수정</button>
                  <button className="btn small danger" onClick={() => remove(s)}>삭제</button>
                </td>
              </tr>
            )
          })}
          {list.length === 0 && <tr><td colSpan={8} className="empty">검색 결과가 없습니다.</td></tr>}
        </tbody>
      </table>

      {editing && (
        <StudentForm
          initial={editing}
          existing={students}
          onClose={() => setEditing(null)}
          onSave={async (s) => { const r = await dispatch({ type: 'saveStudent', payload: s }, { silent: true }); if (r.ok) setEditing(null); return r }}
        />
      )}
      {detail && <StudentDetail student={detail} onClose={() => setDetail(null)} />}
    </section>
  )
}

function StudentForm({ initial, existing, onClose, onSave }) {
  const [f, setF] = useState(initial)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\d{10}$/.test(f.studentNo)) return setErr('학번은 숫자 10자리로 입력하세요.')
    if (!f.name.trim()) return setErr('이름을 입력하세요.')
    const email = (f.email ?? '').trim()
    if (!email) return setErr('이메일을 입력하세요.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr('이메일 형식이 올바르지 않습니다.')
    if (existing.some((s) => s.studentNo === f.studentNo && s.id !== f.id)) return setErr('이미 존재하는 학번입니다.')
    const res = await onSave({ ...f, name: f.name.trim(), email, year: Number(f.year) })
    if (!res.ok) setErr(res.message)
  }

  return (
    <Modal title={f.id ? '학생 정보 수정' : '학생 등록'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label>학번 *<input value={f.studentNo} inputMode="numeric" placeholder="2501110205"
          onChange={(e) => setF({ ...f, studentNo: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></label>
        <label>이름 *<input value={f.name} onChange={set('name')} /></label>
        <label>학과<select value={f.dept} onChange={set('dept')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></label>
        <label>학년<select value={f.year} onChange={set('year')}>{[1, 2, 3, 4].map((y) => <option key={y} value={y}>{y}학년</option>)}</select></label>
        <label>학적 상태<select value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>이메일 *<input type="email" value={f.email ?? ''} onChange={set('email')} placeholder="name@koreatech.ac.kr" /></label>
        {err && <p className="error">{err}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn primary">저장</button>
        </div>
      </form>
    </Modal>
  )
}

function StudentDetail({ student, onClose }) {
  const { state } = useStore()
  const mine = state.enrollments.filter((e) => e.studentId === student.id)
  const rows = mine.map((e) => ({ e, c: state.courses.find((c) => c.id === e.courseId) })).filter((r) => r.c)
  const totalCredits = rows.reduce((a, r) => a + Number(r.c.credits), 0)

  return (
    <Modal title={`${student.name} (${student.studentNo})`} onClose={onClose}>
      <div className="detail-profile">
        <StudentPhoto studentNo={student.studentNo} name={student.name} size={88} />
        <p className="muted">{student.dept} · {student.year}학년 · {student.status} · {student.email || '이메일 없음'}</p>
      </div>
      <div className="detail-stats">
        <div><span>수강 과목</span><b>{rows.length}</b></div>
        <div><span>신청 학점</span><b>{totalCredits}</b></div>
        <div><span>평점</span><b>{fmtGpa(calcGpa(mine, state.courses))}</b></div>
      </div>
      <table>
        <thead><tr><th>과목코드</th><th>과목명</th><th className="num">학점</th><th>성적</th></tr></thead>
        <tbody>
          {rows.map(({ e, c }) => (
            <tr key={e.id}><td>{c.code}</td><td>{c.name}</td><td className="num">{c.credits}</td><td>{e.grade ?? <span className="muted">미입력</span>}</td></tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="empty">수강 내역이 없습니다.</td></tr>}
        </tbody>
      </table>
    </Modal>
  )
}
