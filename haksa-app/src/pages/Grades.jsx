import { useState } from 'react'
import BarRow from '../components/BarRow.jsx'
import { GRADES, GRADE_POINTS } from '../constants.js'
import { useStore } from '../store.jsx'

/** 관리자: 과목별 성적 입력과 성적 분포 */
export default function Grades() {
  const { state, dispatch } = useStore()
  const { students, courses, enrollments } = state
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '')

  const course = courses.find((c) => c.id === courseId)

  // 이 과목을 듣는 학생 목록 [{ enrollment, student }] (학번 순)
  const rows = []
  for (const enrollment of enrollments) {
    if (enrollment.courseId !== courseId) continue
    const student = students.find((s) => s.id === enrollment.studentId)
    if (student) rows.push({ enrollment, student })
  }
  rows.sort((a, b) => a.student.studentNo.localeCompare(b.student.studentNo))

  // 성적이 입력된 학생들의 평균 평점
  const gradedRows = rows.filter((row) => row.enrollment.grade)
  let average = null
  if (gradedRows.length > 0) {
    const totalPoints = gradedRows.reduce((sum, row) => sum + GRADE_POINTS[row.enrollment.grade], 0)
    average = totalPoints / gradedRows.length
  }

  // 성적별 인원 수
  const distribution = GRADES.map((grade) => ({
    grade,
    count: rows.filter((row) => row.enrollment.grade === grade).length,
  }))
  const maxCount = Math.max(1, ...distribution.map((item) => item.count))

  const changeGrade = (enrollment, grade) => {
    dispatch({ type: 'setGrade', id: enrollment.id, grade })
  }

  return (
    <>
      <section className="card">
        <div className="toolbar">
          <label className="inline">과목 선택
            <select value={courseId} onChange={(event) => setCourseId(Number(event.target.value))}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} {c.name} ({c.professor})</option>)}
            </select>
          </label>
          <div className="spacer" />
          {course && (
            <span className="muted">
              수강 {rows.length}명 · 입력 {gradedRows.length}명 · 평균 {average == null ? '-' : average.toFixed(2)}
            </span>
          )}
        </div>
      </section>

      {course && (
        <div className="grid2 wide-left">
          <section className="card">
            <h2>성적 입력</h2>
            <table>
              <thead><tr><th>학번</th><th>이름</th><th>학과</th><th>성적</th></tr></thead>
              <tbody>
                {rows.map(({ enrollment, student }) => (
                  <tr key={enrollment.id}>
                    <td>{student.studentNo}</td>
                    <td><b>{student.name}</b></td>
                    <td>{student.dept}</td>
                    <td>
                      <select value={enrollment.grade ?? ''} onChange={(event) => changeGrade(enrollment, event.target.value)}>
                        <option value="">미입력</option>
                        {GRADES.map((grade) => <option key={grade}>{grade}</option>)}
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
            {distribution.map(({ grade, count }) => (
              <BarRow key={grade} label={grade} labelClass="short" percent={(count / maxCount) * 100} valueText={count} />
            ))}
          </section>
        </div>
      )}
    </>
  )
}
