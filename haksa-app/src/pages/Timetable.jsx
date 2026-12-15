import { useState } from 'react'
import TimetableGrid from '../components/TimetableGrid.jsx'
import { useStore } from '../store.jsx'

/** 관리자: 학생을 골라서 / 학생: 본인 시간표 */
export default function Timetable({ goTo }) {
  const { state, isAdmin, me } = useStore()
  const { students, courses, enrollments } = state
  const [studentId, setStudentId] = useState(isAdmin ? students[0]?.id ?? '' : me.studentId)

  const student = isAdmin ? students.find((s) => s.id === studentId) : { name: me.name, studentNo: me.username }
  const items = enrollments
    .filter((e) => e.studentId === studentId)
    .map((e) => ({ course: courses.find((c) => c.id === e.courseId), grade: e.grade }))
    .filter((it) => it.course)
  const credits = items.reduce((a, it) => a + Number(it.course.credits), 0)

  return (
    <section className="card">
      <div className="toolbar">
        {isAdmin ? (
          <label className="inline">학생 선택
            <select value={studentId} onChange={(e) => setStudentId(Number(e.target.value))}>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentNo} {s.name} ({s.dept})</option>)}
            </select>
          </label>
        ) : (
          <b>{student.name} ({student.studentNo})</b>
        )}
        <div className="spacer" />
        <span className="muted">{items.length}과목 · {credits}학점</span>
        {!isAdmin && <button className="btn small" onClick={() => goTo('enroll')}>수강 신청하러 가기</button>}
      </div>
      {student ? <TimetableGrid items={items} /> : <p className="muted">등록된 학생이 없습니다.</p>}
    </section>
  )
}
