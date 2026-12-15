import { useState } from 'react'
import { GRADES, GRADE_POINTS, useStore } from '../store.jsx'

export default function Grades() {
  const { state, dispatch } = useStore()
  const { students, courses, enrollments } = state
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '')

  const course = courses.find((c) => c.id === courseId)
  const rows = enrollments
    .filter((e) => e.courseId === courseId)
    .map((e) => ({ e, s: students.find((s) => s.id === e.studentId) }))
    .filter((r) => r.s)
    .sort((a, b) => a.s.studentNo.localeCompare(b.s.studentNo))

  const graded = rows.filter((r) => r.e.grade)
  const avg = graded.length ? graded.reduce((a, r) => a + GRADE_POINTS[r.e.grade], 0) / graded.length : null
  const dist = GRADES.map((g) => ({ g, n: rows.filter((r) => r.e.grade === g).length }))
  const maxN = Math.max(1, ...dist.map((d) => d.n))

  return (
    <>
      <section className="card">
        <div className="toolbar">
          <label className="inline">과목 선택
            <select value={courseId} onChange={(e) => setCourseId(Number(e.target.value))}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} {c.name} ({c.professor})</option>)}
            </select>
          </label>
          <div className="spacer" />
          {course && <span className="muted">수강 {rows.length}명 · 입력 {graded.length}명 · 평균 {avg == null ? '-' : avg.toFixed(2)}</span>}
        </div>
      </section>

      {course && (
        <div className="grid2 wide-left">
          <section className="card">
            <h2>성적 입력</h2>
            <table>
              <thead><tr><th>학번</th><th>이름</th><th>학과</th><th>성적</th></tr></thead>
              <tbody>
                {rows.map(({ e, s }) => (
                  <tr key={e.id}>
                    <td>{s.studentNo}</td><td><b>{s.name}</b></td><td>{s.dept}</td>
                    <td>
                      <select value={e.grade ?? ''} onChange={(ev) => dispatch({ type: 'setGrade', id: e.id, grade: ev.target.value })}>
                        <option value="">미입력</option>
                        {GRADES.map((g) => <option key={g}>{g}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={4} className="empty">수강생이 없습니다.</td></tr>}
              </tbody>
            </table>
          </section>

          <section className="card">
            <h2>성적 분포</h2>
            {dist.map(({ g, n }) => (
              <div className="bar-row" key={g}>
                <span className="bar-label short">{g}</span>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(n / maxN) * 100}%` }} /></div>
                <span className="bar-val">{n}</span>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  )
}
