import { APPROVAL_STATUS_LABELS } from '../constants.js'

/** 승인 요청 상태 배지: 승인 대기 / 승인 / 거절 */
export function ApprovalStatusBadge({ status }) {
  return <span className={`badge ap-${status}`}>{APPROVAL_STATUS_LABELS[status]}</span>
}

/** 왜 승인이 필요한지: 정원 초과 / 학점 초과 */
export function ExceptionTags({ request }) {
  return (
    <>
      {request.overCapacity && <span className="badge ap-tag">정원 초과</span>}
      {request.overCredits && <span className="badge ap-tag">학점 초과</span>}
    </>
  )
}
