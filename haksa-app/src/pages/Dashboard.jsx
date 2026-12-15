import { DEPARTMENTS, calcGpa, fmtGpa, useStore } from '../store.jsx'

export default function Dashboard() {
  const { state } = useStore()
  const { students, courses, enrollments } = state

  const active = students.filter((s) => s.status === '재학').length
  const graded = enrollments.filter((e) => e.grade).length
  const avgGpa = calcGpa(enrollments, courses)

  const byDept = DEPARTMENTS.map((d) => ({ d, n: students.filter((s) => s.dept === d).length }))
  const maxDept = Math.max(1, ...byDept.map((x) => x.n))

  const top = students
    .map((s) => ({ s, gpa: calcGpa(enrollments.filter((e) => e.studentId === s.id), courses) }))
    .filter((x) => x.gpa != null)
    .sort((a, b) => b.gpa - a.gpa)
    .slice(0, 5)

  return (
    <>
      <div className="stats">
        <Stat label="전체 학생" value={students.length} sub={`재학 ${active}명`} />
        <Stat label="개설 과목" value={courses.length} sub={`총 ${courses.reduce((a, c) => a + Number(c.credits), 0)}학점`} />
        <Stat label="수강 신청" value={enrollments.length} sub={`성적 입력 ${graded}건`} />
        <Stat label="전체 평균 평점" value={fmtGpa(avgGpa)} sub="4.5 만점" />
      </div>

      <div className="grid2">
        <section className="card">
          <h2>학과별 학생 수</h2>
          {byDept.map(({ d, n }) => (
            <div className="bar-row" key={d}>
              <span className="bar-label">{d}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(n / maxDept) * 100}%` }} /></div>
              <span className="bar-val">{n}</span>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>과목별 수강 현황</h2>
          {courses.map((c) => {
            const n = enrollments.filter((e) => e.courseId === c.id).length
            return (
              <div className="bar-row" key={c.id}>
                <span className="bar-label">{c.name}</span>
                <div className="bar-track"><div className="bar-fill alt" style={{ width: `${Math.min(100, (n / c.capacity) * 100)}%` }} /></div>
                <span className="bar-val">{n}/{c.capacity}</span>
              </div>
            )
          })}
        </section>
      </div>

      <section className="card">
        <h2>평점 상위 학생</h2>
        {top.length === 0 ? <p className="muted">성적이 입력된 학생이 없습니다.</p> : (
          <table>
            <thead><tr><th>순위</th><th>학번</th><th>이름</th><th>학과</th><th className="num">평점</th></tr></thead>
            <tbody>
              {top.map(({ s, gpa }, i) => (
                <tr key={s.id}><td>{i + 1}</td><td>{s.studentNo}</td><td>{s.name}</td><td>{s.dept}</td><td className="num"><b>{fmtGpa(gpa)}</b></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

function Stat({ label, value, sub }) {
  return (
    <div className="card stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="muted">{sub}</div>
    </div>
  )
}
