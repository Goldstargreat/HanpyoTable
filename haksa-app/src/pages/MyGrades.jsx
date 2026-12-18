import StatCard from '../components/StatCard.jsx'
import { useStore } from '../store.jsx'
import { calcGpa, sumCredits, withCourses } from '../utils/academic.js'
import { formatGpa } from '../utils/format.js'

/** 학생: 본인 성적 조회 */
export default function MyGrades() {
  const { state } = useStore()
  // 학생으로 로그인하면 enrollments 에는 본인 수강 기록만 들어 있다.
  const { courses, enrollments } = state

  const rows = withCourses(enrollments, courses).sort((a, b) => a.course.code.localeCompare(b.course.code))
  const gradedRows = rows.filter((row) => row.enrollment.grade)
  const passedRows = gradedRows.filter((row) => row.enrollment.grade !== 'F')

  return (
    <>
      <div className="stats three">
        <StatCard label="신청 학점" value={sumCredits(rows)} sub={`${rows.length}과목`} />
        <StatCard label="취득 학점" value={sumCredits(passedRows)} sub={`성적 입력 ${gradedRows.length}과목`} />
        <StatCard label="평점" value={formatGpa(calcGpa(enrollments, courses))} sub="4.5 만점" />
      </div>
      <section className="card">
        <table>
          <thead>
            <tr><th>과목코드</th><th>과목명</th><th>담당교수</th><th className="num">학점</th><th>성적</th></tr>
          </thead>
          <tbody>
            {rows.map(({ enrollment, course }) => (
              <tr key={enrollment.id}>
                <td>{course.code}</td>
                <td><b>{course.name}</b></td>
                <td>{course.professor}</td>
                <td className="num">{course.credits}</td>
                <td>{enrollment.grade ? <b>{enrollment.grade}</b> : <span className="muted">미입력</span>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="empty">수강 내역이 없습니다.</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  )
}
