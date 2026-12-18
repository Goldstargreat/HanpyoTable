import { useState } from 'react'
import Alert from '../components/Alert.jsx'
import TimetableGrid from '../components/TimetableGrid.jsx'
import { MAX_CREDITS } from '../constants.js'
import { useStore } from '../store.jsx'
import { sumCredits, withCourses } from '../utils/academic.js'

/**
 * 수강 신청.
 * 관리자는 학생을 골라서 대신 신청하고, 학생은 본인 것만 신청한다.
 */
export default function Enrollment() {
  const { state, dispatch, isAdmin, me } = useStore()
  const { students, courses, enrollments } = state

  const firstActiveStudentId = students.find((student) => student.status === '재학')?.id ?? ''
  const [studentId, setStudentId] = useState(isAdmin ? firstActiveStudentId : me.studentId)
  const [message, setMessage] = useState(null) // { type, text }

  const student = isAdmin
    ? students.find((s) => s.id === studentId)
    : { id: me.studentId, name: me.name, studentNo: me.username }

  const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === studentId)
  const myRows = withCourses(myEnrollments, courses)
  const myCredits = sumCredits(myRows)

  // 정원·학점·학적 상태·시간 중복 검사는 서버(EnrollmentService)에서 하고, 실패 사유를 그대로 보여 준다.
  const enroll = async (course) => {
    const result = await dispatch({ type: 'enroll', studentId, courseId: course.id }, { silent: true })
    if (result.ok) setMessage({ type: 'ok', text: `'${course.name}' 수강 신청 완료` })
    else setMessage({ type: 'error', text: result.message })
  }

  const drop = async (enrollment, course) => {
    if (enrollment.grade) {
      const confirmed = window.confirm(`'${course.name}'에 성적(${enrollment.grade})이 입력되어 있습니다. 그래도 취소할까요?`)
      if (!confirmed) return
    }
    const result = await dispatch({ type: 'drop', id: enrollment.id }, { silent: true })
    if (result.ok) setMessage({ type: 'ok', text: `'${course.name}' 수강 취소 완료` })
    else setMessage({ type: 'error', text: result.message })
  }

  const changeStudent = (event) => {
    setStudentId(Number(event.target.value))
    setMessage(null)
  }

  return (
    <>
      <section className="card">
        <div className="toolbar">
          {isAdmin ? (
            <label className="inline">학생 선택
              <select value={studentId} onChange={changeStudent}>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.studentNo} {s.name} ({s.dept}, {s.status})</option>
                ))}
              </select>
            </label>
          ) : (
            <b>{me.name} ({me.username})</b>
          )}
          <div className="spacer" />
          {student && (
            <div className="credit-meter">
              신청 학점 <b>{myCredits}</b> / {MAX_CREDITS}
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(myCredits / MAX_CREDITS) * 100}%` }} />
              </div>
            </div>
          )}
        </div>
        <Alert type={message?.type} text={message?.text} />
      </section>

      {student ? (
        <div className="grid2 enroll-grid">
          <section className="card">
            <h2>개설 과목 목록</h2>
            <table>
              <thead>
                <tr>
                  <th>과목명</th><th>담당교수</th><th className="num">학점</th>
                  <th>강의시간</th><th className="num">인원</th><th />
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => {
                  // 이 학생이 이미 신청한 과목이면 그 수강 기록
                  const myEnrollment = myEnrollments.find((enrollment) => enrollment.courseId === course.id)
                  const isFull = course.enrolledCount >= course.capacity
                  return (
                    <tr key={course.id} className={myEnrollment ? 'selected' : ''}>
                      <td><b>{course.name}</b><div className="muted small">{course.code}</div></td>
                      <td>{course.professor}</td>
                      <td className="num">{course.credits}</td>
                      <td className="nowrap">{course.time}</td>
                      <td className="num">
                        <span className={isFull ? 'full' : ''}>{course.enrolledCount}/{course.capacity}</span>
                      </td>
                      <td className="actions">
                        {myEnrollment ? (
                          <button className="btn small danger" onClick={() => drop(myEnrollment, course)}>신청 취소</button>
                        ) : (
                          <button className="btn small primary" onClick={() => enroll(course)}>신청</button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <section className="card">
            <h2>시간표 미리보기</h2>
            <TimetableGrid rows={myRows} />
          </section>
        </div>
      ) : (
        <p className="muted">등록된 학생이 없습니다.</p>
      )}
    </>
  )
}
