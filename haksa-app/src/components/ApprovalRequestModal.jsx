import { useState } from 'react'
import Modal from './Modal.jsx'

/**
 * 승인 요청 사유 입력 창.
 * reasons: 이 과목을 바로 신청할 수 없는 이유 목록 (예: ['정원 마감'])
 * onSubmit(reason) 은 { ok, message } 를 돌려준다.
 */
export default function ApprovalRequestModal({ course, reasons, onClose, onSubmit }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!reason.trim()) {
      setError('요청 사유를 입력하세요.')
      return
    }
    setBusy(true)
    const result = await onSubmit(reason.trim())
    if (!result.ok) {
      setError(result.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={`승인 요청 — ${course.name}`} onClose={onClose}>
      <form className="form single" onSubmit={submit} noValidate>
        <p className="muted">
          {reasons.join(', ')}(으)로 바로 신청할 수 없는 과목입니다.
          사유를 적어 보내면 학사 담당자가 확인 후 승인 또는 거절합니다.
        </p>
        <label>요청 사유
          <textarea
            value={reason}
            maxLength={200}
            placeholder="예: 졸업에 꼭 필요한 과목입니다."
            onChange={(event) => setReason(event.target.value)}
            autoFocus
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn primary" disabled={busy}>요청 보내기</button>
        </div>
      </form>
    </Modal>
  )
}
