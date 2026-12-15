import { useState } from 'react'
import Modal from './Modal.jsx'
import { api } from '../store.jsx'
import { PASSWORD_MESSAGE, PASSWORD_RULE } from './AuthFields.jsx'

export default function PasswordModal({ onClose }) {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [msg, setMsg] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!PASSWORD_RULE.test(f.newPassword)) return setMsg({ type: 'error', text: PASSWORD_MESSAGE })
    if (f.newPassword !== f.confirm) return setMsg({ type: 'error', text: '새 비밀번호가 서로 다릅니다.' })
    try {
      await api('POST', '/auth/password', { currentPassword: f.currentPassword, newPassword: f.newPassword })
      setMsg({ type: 'ok', text: '비밀번호가 변경되었습니다.' })
      setF({ currentPassword: '', newPassword: '', confirm: '' })
    } catch (ex) {
      setMsg({ type: 'error', text: ex.message })
    }
  }

  return (
    <Modal title="비밀번호 변경" onClose={onClose}>
      <form className="form single" onSubmit={submit} noValidate>
        <label>현재 비밀번호<input type="password" value={f.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" /></label>
        <label>새 비밀번호 (영문+숫자 8자 이상)<input type="password" value={f.newPassword} onChange={set('newPassword')} autoComplete="new-password" /></label>
        <label>새 비밀번호 확인<input type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
        {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>닫기</button>
          <button className="btn primary">변경</button>
        </div>
      </form>
    </Modal>
  )
}
