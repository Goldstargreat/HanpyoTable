import { useState } from 'react'
import TimetableGrid from '../components/TimetableGrid.jsx'
import { MAX_CREDITS, useStore } from '../store.jsx'

export default function Enrollment() {
  const { state, dispatch, isAdmin, me } = useStore()
  const { students, courses, enrollments } = state
  // 관리자는 학생을 골라서 대신 신청, 학생은 본인만
  const [studentId, setStudentId] = useState(isAdmin ? students.find((s) => s.status === '재학')?.id ?? '' : me.studentId)
  const [msg, setMsg] = useState(null)

  const student = isAdmin ? students.find((s) => s.id === studentId) : { id: me.studentId, name: me.name, studentNo: me.username }
  const mine = enrollments.filter((e) => e.studentId === studentId)
  const myCredits = mine.reduce((a, e) => a + Number(courses.find((c) => c.id === e.courseId)?.credits ?? 0), 0)
  const myItems = mine.map((e) => ({ course: courses.find((c) => c.id === e.courseId), grade: e.grade })).filter((it) => it.course)

  // 정원·학점·학적 상태·시간 중복 검사는 서버(EnrollmentService)에서 하고, 실패 사유를 그대로 표시
  const enroll = async (c) => {
    const res = await dispatch({ type: 'enroll', studentId, courseId: c.id }, { silent: true })
    setMsg(res.ok ? { type: 'ok', text: `'${c.name}' 수강 신청 완료` } : { type: 'error', text: res.message })
  }

  const drop = async (e, c) => {
    if (e.grade && !window.confirm(`'${c.name}'에 성적(${e.grade})이 입력되어 있습니다. 그래도 취소할까요?`)) return
    const res = await dispatch({ type: 'drop', id: e.id }, { silent: true })
    setMsg(res.ok ? { type: 'ok', text: `'${c.name}' 수강 취소 완료` } : { type: 'error', text: res.message })
  }

  return (
    <>
      <section className="card">
        <div className="toolbar">
          {isAdmin ? (
            <label className="inline">학생 선택
              <select value={studentId} onChange={(e) => { setStudentId(Number(e.target.value)); setMsg(null) }}>
                {students.map((s) => <option key={s.id} value={s.id}>{s.studentNo} {s.name} ({s.dept}, {s.status})</option>)}
              </select>
            </label>
          ) : (
            <b>{me.name} ({me.username})</b>
          )}
          <div className="spacer" />
          {student && (
            <div className="credit-meter">
              신청 학점 <b>{myCredits}</b> / {MAX_CREDITS}
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(myCredits / MAX_CREDITS) * 100}%` }} /></div>
            </div>
          )}
        </div>
        {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}
      </section>

      {student ? (
        <div className="grid2 enroll-grid">
          <section className="card">
            <h2>개설 과목 목록</h2>
            <table>
              <thead><tr><th>과목명</th><th>담당교수</th><th className="num">학점</th><th>강의시간</th><th className="num">인원</th><th /></tr></thead>
              <tbody>
                {courses.map((c) => {
                  const my = mine.find((e) => e.courseId === c.id)
                  return (
                    <tr key={c.id} className={my ? 'selected' : ''}>
                      <td><b>{c.name}</b><div className="muted small">{c.code}</div></td><td>{c.professor}</td>
                      <td className="num">{c.credits}</td><td className="nowrap">{c.time}</td>
                      <td className="num"><span className={c.enrolledCount >= c.capacity ? 'full' : ''}>{c.enrolledCount}/{c.capacity}</span></td>
                      <td className="actions">
                        {my
                          ? <button className="btn small danger" onClick={() => drop(my, c)}>신청 취소</button>
                          : <button className="btn small primary" onClick={() => enroll(c)}>신청</button>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <section className="card">
            <h2>시간표 미리보기</h2>
            <TimetableGrid items={myItems} />
          </section>
        </div>
      ) : (
        <p className="muted">등록된 학생이 없습니다.</p>
      )}
    </>
  )
}
