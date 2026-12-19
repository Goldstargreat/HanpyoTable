import { useState } from 'react'
import Alert from '../components/Alert.jsx'
import { ApprovalStatusBadge, ExceptionTags } from '../components/ApprovalBadges.jsx'
import Modal from '../components/Modal.jsx'
import { MAX_CREDITS } from '../constants.js'
import { useStore } from '../store.jsx'
import { sumCredits, withCourses } from '../utils/academic.js'
import { formatDateTime } from '../utils/format.js'

/** 관리자: 수강 신청 승인 요청 처리 (정원 초과·학점 초과 예외) */
export default function Approvals() {
  const { state, dispatch } = useStore()
  const { courses, enrollments, approvalRequests } = state
  const [showAll, setShowAll] = useState(false) // false = 대기 중인 것만
  const [message, setMessage] = useState(null)
  const [decision, setDecision] = useState(null) // { request, type: 'approve' | 'reject' }

  const pendingCount = approvalRequests.filter((request) => request.status === 'PENDING').length
  const visibleRequests = showAll
    ? approvalRequests
    : approvalRequests.filter((request) => request.status === 'PENDING')

  /** 학생이 지금 신청한 학점 */
  const currentCreditsOf = (studentId) => {
    const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === studentId)
    return sumCredits(withCourses(myEnrollments, courses))
  }

  const findCourse = (courseId) => courses.find((course) => course.id === courseId)

  const decide = async (comment) => {
    const { request, type } = decision
    const result = await dispatch({ type, id: request.id, comment }, { silent: true })
    if (result.ok) {
      setDecision(null)
      const action = type === 'approve' ? '승인' : '거절'
      setMessage({ type: 'ok', text: `${request.studentName} 학생의 '${request.courseName}' 요청을 ${action}했습니다.` })
    }
    return result
  }

  return (
    <>
      <section className="card">
        <div className="toolbar">
          <div className="tabs">
            <button className={showAll ? 'btn small' : 'btn small primary'} onClick={() => setShowAll(false)}>
              대기 중 ({pendingCount})
            </button>
            <button className={showAll ? 'btn small primary' : 'btn small'} onClick={() => setShowAll(true)}>
              전체 ({approvalRequests.length})
            </button>
          </div>
          <div className="spacer" />
          <span className="muted small">정원 마감·최대 학점({MAX_CREDITS}학점) 초과로 바로 신청할 수 없는 과목의 요청입니다.</span>
        </div>
        <Alert type={message?.type} text={message?.text} />
      </section>

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>요청일</th><th>학생</th><th>과목</th><th>사유</th>
              <th className="num">수강인원</th><th className="num">신청 학점</th><th>상태</th><th />
            </tr>
          </thead>
          <tbody>
            {visibleRequests.map((request) => {
              const course = findCourse(request.courseId)
              const credits = currentCreditsOf(request.studentId)
              return (
                <tr key={request.id}>
                  <td className="nowrap">{formatDateTime(request.createdAt)}</td>
                  <td><b>{request.studentName}</b><div className="muted small">{request.studentNo}</div></td>
                  <td><b>{request.courseName}</b><div className="muted small">{request.courseCode}</div></td>
                  <td><ExceptionTags request={request} /><div className="small">{request.reason}</div></td>
                  <td className="num">{course ? `${course.enrolledCount}/${course.capacity}` : '-'}</td>
                  <td className="num">{credits}{course && request.status === 'PENDING' && <span className="muted small"> +{course.credits}</span>}</td>
                  <td>
                    <ApprovalStatusBadge status={request.status} />
                    {request.adminComment && <div className="muted small">{request.adminComment}</div>}
                  </td>
                  <td className="actions">
                    {request.status === 'PENDING' && (
                      <>
                        <button className="btn small primary" onClick={() => setDecision({ request, type: 'approve' })}>승인</button>
                        <button className="btn small danger" onClick={() => setDecision({ request, type: 'reject' })}>거절</button>
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
            {visibleRequests.length === 0 && (
              <tr><td colSpan={8} className="empty">{showAll ? '승인 요청이 없습니다.' : '처리할 요청이 없습니다.'}</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {decision && (
        <DecisionModal
          request={decision.request}
          type={decision.type}
          onClose={() => setDecision(null)}
          onSubmit={decide}
        />
      )}
    </>
  )
}

/** 승인·거절 확인 창. 학생에게 보여 줄 메모를 남길 수 있다. */
function DecisionModal({ request, type, onClose, onSubmit }) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isApprove = type === 'approve'

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    const result = await onSubmit(comment.trim())
    if (!result.ok) {
      setError(result.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={isApprove ? '승인 요청 승인' : '승인 요청 거절'} onClose={onClose}>
      <form className="form single" onSubmit={submit} noValidate>
        <p className="muted">
          {request.studentName}({request.studentNo}) · {request.courseName}
          <br />학생 사유: {request.reason}
        </p>
        {isApprove && (
          <p className="muted small">승인하면 정원·최대 학점과 관계없이 바로 수강 신청이 됩니다.</p>
        )}
        <label>{isApprove ? '메모 (선택)' : '거절 사유 (선택)'}
          <textarea
            value={comment}
            maxLength={200}
            placeholder={isApprove ? '예: 졸업 요건 확인 후 승인' : '예: 정원 확대가 어렵습니다.'}
            onChange={(event) => setComment(event.target.value)}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className={isApprove ? 'btn primary' : 'btn danger'} disabled={busy}>
            {isApprove ? '승인' : '거절'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
