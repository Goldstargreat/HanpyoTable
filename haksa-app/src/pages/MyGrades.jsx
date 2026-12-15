import { calcGpa, fmtGpa, useStore } from '../store.jsx'

/** 학생 본인 성적 조회 */
export default function MyGrades() {
  const { state } = useStore()
  const { courses, enrollments } = state // 학생 로그인 시 enrollments 는 본인 것만 내려온다
  const rows = enrollments
    .map((e) => ({ e, c: courses.find((c) => c.id === e.courseId) }))
    .filter((r) => r.c)
    .sort((a, b) => a.c.code.localeCompare(b.c.code))
  const graded = rows.filter((r) => r.e.grade)
  const credits = rows.reduce((a, r) => a + Number(r.c.credits), 0)
  const earned = graded.filter((r) => r.e.grade !== 'F').reduce((a, r) => a + Number(r.c.credits), 0)

  return (
    <>
      <div className="stats three">
        <div className="card stat"><div className="stat-label">신청 학점</div><div className="stat-value">{credits}</div><div className="muted">{rows.length}과목</div></div>
        <div className="card stat"><div className="stat-label">취득 학점</div><div className="stat-value">{earned}</div><div className="muted">성적 입력 {graded.length}과목</div></div>
        <div className="card stat"><div className="stat-label">평점</div><div className="stat-value">{fmtGpa(calcGpa(enrollments, courses))}</div><div className="muted">4.5 만점</div></div>
      </div>
      <section className="card">
        <table>
          <thead><tr><th>과목코드</th><th>과목명</th><th>담당교수</th><th className="num">학점</th><th>성적</th></tr></thead>
          <tbody>
            {rows.map(({ e, c }) => (
              <tr key={e.id}>
                <td>{c.code}</td><td><b>{c.name}</b></td><td>{c.professor}</td><td className="num">{c.credits}</td>
                <td>{e.grade ? <b>{e.grade}</b> : <span className="muted">미입력</span>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="empty">수강 내역이 없습니다.</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  )
}
