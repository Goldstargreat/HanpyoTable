import BarRow from '../components/BarRow.jsx'
import StatCard from '../components/StatCard.jsx'
import { DEPARTMENTS } from '../constants.js'
import { useStore } from '../store.jsx'
import { calcGpa } from '../utils/academic.js'
import { formatGpa } from '../utils/format.js'

const TOP_STUDENT_COUNT = 5

/** 관리자 첫 화면: 전체 현황 요약 */
export default function Dashboard() {
  const { state } = useStore()
  const { students, courses, enrollments } = state

  const activeCount = students.filter((student) => student.status === '재학').length
  const gradedCount = enrollments.filter((enrollment) => enrollment.grade).length
  const totalCredits = courses.reduce((sum, course) => sum + Number(course.credits), 0)
  const averageGpa = calcGpa(enrollments, courses)

  // 학과별 학생 수 (가장 많은 학과를 막대 100% 로 잡는다)
  const deptCounts = DEPARTMENTS.map((dept) => ({
    dept,
    count: students.filter((student) => student.dept === dept).length,
  }))
  const maxDeptCount = Math.max(1, ...deptCounts.map((item) => item.count))

  // 평점 상위 학생
  const topStudents = students
    .map((student) => {
      const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === student.id)
      return { student, gpa: calcGpa(myEnrollments, courses) }
    })
    .filter((item) => item.gpa != null)
    .sort((a, b) => b.gpa - a.gpa)
    .slice(0, TOP_STUDENT_COUNT)

  return (
    <>
      <div className="stats">
        <StatCard label="전체 학생" value={students.length} sub={`재학 ${activeCount}명`} />
        <StatCard label="개설 과목" value={courses.length} sub={`총 ${totalCredits}학점`} />
        <StatCard label="수강 신청" value={enrollments.length} sub={`성적 입력 ${gradedCount}건`} />
        <StatCard label="전체 평균 평점" value={formatGpa(averageGpa)} sub="4.5 만점" />
      </div>

      <div className="grid2">
        <section className="card">
          <h2>학과별 학생 수</h2>
          {deptCounts.map(({ dept, count }) => (
            <BarRow key={dept} label={dept} percent={(count / maxDeptCount) * 100} valueText={count} />
          ))}
        </section>

        <section className="card">
          <h2>과목별 수강 현황</h2>
          {courses.map((course) => {
            const count = enrollments.filter((enrollment) => enrollment.courseId === course.id).length
            return (
              <BarRow
                key={course.id}
                label={course.name}
                percent={Math.min(100, (count / course.capacity) * 100)}
                valueText={`${count}/${course.capacity}`}
                fillClass="alt"
              />
            )
          })}
        </section>
      </div>

      <section className="card">
        <h2>평점 상위 학생</h2>
        {topStudents.length === 0 ? (
          <p className="muted">성적이 입력된 학생이 없습니다.</p>
        ) : (
          <table>
            <thead>
              <tr><th>순위</th><th>학번</th><th>이름</th><th>학과</th><th className="num">평점</th></tr>
            </thead>
            <tbody>
              {topStudents.map(({ student, gpa }, index) => (
                <tr key={student.id}>
                  <td>{index + 1}</td>
                  <td>{student.studentNo}</td>
                  <td>{student.name}</td>
                  <td>{student.dept}</td>
                  <td className="num"><b>{formatGpa(gpa)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
