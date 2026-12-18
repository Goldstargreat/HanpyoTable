import { useState } from 'react'
import TimetableGrid from '../components/TimetableGrid.jsx'
import { useStore } from '../store.jsx'
import { sumCredits, withCourses } from '../utils/academic.js'

/** 시간표. 관리자는 학생을 골라서 보고, 학생은 본인 시간표를 본다. */
export default function Timetable({ goTo }) {
  const { state, isAdmin, me } = useStore()
  const { students, courses, enrollments } = state
  const [studentId, setStudentId] = useState(isAdmin ? students[0]?.id ?? '' : me.studentId)

  const student = isAdmin
    ? students.find((s) => s.id === studentId)
    : { name: me.name, studentNo: me.username }

  const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === studentId)
  const rows = withCourses(myEnrollments, courses)

  return (
    <section className="card">
      <div className="toolbar">
        {isAdmin ? (
          <label className="inline">학생 선택
            <select value={studentId} onChange={(event) => setStudentId(Number(event.target.value))}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentNo} {s.name} ({s.dept})</option>)}
            </select>
          </label>
        ) : (
          <b>{student.name} ({student.studentNo})</b>
        )}
        <div className="spacer" />
        <span className="muted">{rows.length}과목 · {sumCredits(rows)}학점</span>
        {!isAdmin && <button className="btn small" onClick={() => goTo('enroll')}>수강 신청하러 가기</button>}
      </div>
      {student ? <TimetableGrid rows={rows} /> : <p className="muted">등록된 학생이 없습니다.</p>}
    </section>
  )
}
