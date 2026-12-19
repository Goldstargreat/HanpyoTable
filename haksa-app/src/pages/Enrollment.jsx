import { useState } from 'react'
import Alert from '../components/Alert.jsx'
import { ApprovalStatusBadge, ExceptionTags } from '../components/ApprovalBadges.jsx'
import ApprovalRequestModal from '../components/ApprovalRequestModal.jsx'
import TimetableGrid from '../components/TimetableGrid.jsx'
import { MAX_CREDITS } from '../constants.js'
import { useStore } from '../store.jsx'
import { sumCredits, withCourses } from '../utils/academic.js'
import { formatDateTime } from '../utils/format.js'
import { parseTime, timesOverlap } from '../utils/lectureTime.js'

/**
 * 수강 신청.
 * 관리자는 학생을 골라서 대신 신청하고, 학생은 본인 것만 신청한다.
 * 정원 마감·최대 학점 초과인 과목은 학생이 바로 신청할 수 없고, 사유를 적어 승인 요청을 보낸다.
 * 관리자는 승인 권한이 있으므로 확인만 받고 바로 신청한다.
 */
export default function Enrollment() {
  const { state, dispatch, isAdmin, me } = useStore()
  const { students, courses, enrollments, approvalRequests } = state

  const firstActiveStudentId = students.find((student) => student.status === '재학')?.id ?? ''
  const [studentId, setStudentId] = useState(isAdmin ? firstActiveStudentId : me.studentId)
  const [message, setMessage] = useState(null) // { type, text }
  const [requestingCourse, setRequestingCourse] = useState(null) // 승인 요청 창을 띄울 과목

  const student = isAdmin
    ? students.find((s) => s.id === studentId)
    : { id: me.studentId, name: me.name, studentNo: me.username }

  const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === studentId)
  const myRows = withCourses(myEnrollments, courses)
  const myCredits = sumCredits(myRows)
  const myRequests = approvalRequests.filter((request) => request.studentId === studentId)

  /** 이 과목을 바로 신청할 수 없는 이유 목록. 비어 있으면 바로 신청할 수 있다. */
  const getBlockedReasons = (course) => {
    const reasons = []
    if (course.enrolledCount >= course.capacity) reasons.push('정원 마감')
    if (myCredits + Number(course.credits) > MAX_CREDITS) reasons.push('최대 학점 초과')
    return reasons
  }

  /** 이미 신청한 과목 중 시간이 겹치는 과목 (없으면 undefined). 겹치면 승인을 받아도 들을 수 없다. */
  const findTimeConflict = (course) => {
    const time = parseTime(course.time)
    return myRows.find((row) => row.course.id !== course.id && timesOverlap(time, parseTime(row.course.time)))
  }

  /** 이 과목에 대해 처리를 기다리는 승인 요청 */
  const findPendingRequest = (course) =>
    myRequests.find((request) => request.courseId === course.id && request.status === 'PENDING')

  // 정원·학점·학적 상태·시간 중복 검사는 서버(EnrollmentService)에서 하고, 실패 사유를 그대로 보여 준다.
  const enroll = async (course) => {
    // 관리자가 정원·학점 예외 과목을 신청할 때는 한 번 확인한다.
    const blockedReasons = getBlockedReasons(course)
    if (isAdmin && blockedReasons.length > 0) {
      const confirmed = window.confirm(`${blockedReasons.join(', ')}인 과목입니다. 관리자 권한으로 신청할까요?`)
      if (!confirmed) return
    }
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

  const sendApprovalRequest = async (reason) => {
    const course = requestingCourse
    const result = await dispatch(
      { type: 'requestApproval', studentId, courseId: course.id, reason },
      { silent: true },
    )
    if (result.ok) {
      setRequestingCourse(null)
      setMessage({ type: 'ok', text: `'${course.name}' 승인 요청을 보냈습니다. 학사 담당자가 처리하면 결과가 아래에 표시됩니다.` })
    }
    return result
  }

  const cancelApprovalRequest = async (request, course) => {
    if (!window.confirm(`'${course.name}' 승인 요청을 취소할까요?`)) return
    const result = await dispatch({ type: 'cancelApproval', id: request.id }, { silent: true })
    if (result.ok) setMessage({ type: 'ok', text: `'${course.name}' 승인 요청을 취소했습니다.` })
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
                  const pendingRequest = findPendingRequest(course)
                  const blockedReasons = getBlockedReasons(course)
                  const conflict = findTimeConflict(course)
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
                        <EnrollAction
                          myEnrollment={myEnrollment}
                          pendingRequest={pendingRequest}
                          blockedReasons={blockedReasons}
                          conflict={conflict}
                          canSkipApproval={isAdmin}
                          onEnroll={() => enroll(course)}
                          onDrop={() => drop(myEnrollment, course)}
                          onRequest={() => setRequestingCourse(course)}
                          onCancelRequest={() => cancelApprovalRequest(pendingRequest, course)}
                        />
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

      {student && myRequests.length > 0 && <MyApprovalRequests requests={myRequests} />}

      {requestingCourse && (
        <ApprovalRequestModal
          course={requestingCourse}
          reasons={getBlockedReasons(requestingCourse)}
          onClose={() => setRequestingCourse(null)}
          onSubmit={sendApprovalRequest}
        />
      )}
    </>
  )
}

/**
 * 과목 한 줄의 버튼.
 * 신청한 과목 → 신청 취소 / 승인 대기 중 → 요청 취소 / 시간 겹침 → 신청 불가 표시
 * 정원 마감·학점 초과 → 학생은 승인 요청, 관리자는 신청 / 그 외 → 신청
 */
function EnrollAction({
  myEnrollment, pendingRequest, blockedReasons, conflict, canSkipApproval,
  onEnroll, onDrop, onRequest, onCancelRequest,
}) {
  if (myEnrollment) {
    return <button className="btn small danger" onClick={onDrop}>신청 취소</button>
  }
  if (pendingRequest) {
    return (
      <>
        <span className="pending-label">승인 대기</span>
        <button className="btn small" onClick={onCancelRequest}>요청 취소</button>
      </>
    )
  }
  if (conflict) {
    return (
      <span className="muted small" title={`'${conflict.course.name}' (${conflict.course.time}) 과목과 시간이 겹칩니다.`}>
        시간 겹침
      </span>
    )
  }
  if (blockedReasons.length > 0 && !canSkipApproval) {
    return (
      <button className="btn small" title={blockedReasons.join(', ')} onClick={onRequest}>승인 요청</button>
    )
  }
  return <button className="btn small primary" onClick={onEnroll}>신청</button>
}

/** 승인 요청 내역 (최근 것부터) */
function MyApprovalRequests({ requests }) {
  return (
    <section className="card">
      <h2>승인 요청 내역</h2>
      <table>
        <thead>
          <tr><th>요청일</th><th>과목</th><th>사유</th><th>상태</th><th>담당자 메모</th></tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id}>
              <td className="nowrap">{formatDateTime(request.createdAt)}</td>
              <td><b>{request.courseName}</b><div className="muted small">{request.courseCode}</div></td>
              <td><ExceptionTags request={request} /><div className="small">{request.reason}</div></td>
              <td><ApprovalStatusBadge status={request.status} /></td>
              <td>{request.adminComment ?? <span className="muted">-</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
