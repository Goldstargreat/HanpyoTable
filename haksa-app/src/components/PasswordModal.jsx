import { useState } from 'react'
import { api } from '../api.js'
import { PASSWORD_MESSAGE, PASSWORD_RULE } from '../utils/validation.js'
import Alert from './Alert.jsx'
import Modal from './Modal.jsx'

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirm: '' }

/** 로그인한 사용자의 비밀번호 변경 창 */
export default function PasswordModal({ onClose }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [message, setMessage] = useState(null) // { type, text }

  const updateField = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    if (!PASSWORD_RULE.test(form.newPassword)) {
      setMessage({ type: 'error', text: PASSWORD_MESSAGE })
      return
    }
    if (form.newPassword !== form.confirm) {
      setMessage({ type: 'error', text: '새 비밀번호가 서로 다릅니다.' })
      return
    }
    try {
      await api('POST', '/auth/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setMessage({ type: 'ok', text: '비밀번호가 변경되었습니다.' })
      setForm(EMPTY_FORM)
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    }
  }

  return (
    <Modal title="비밀번호 변경" onClose={onClose}>
      <form className="form single" onSubmit={submit} noValidate>
        <label>현재 비밀번호
          <input type="password" value={form.currentPassword} onChange={updateField('currentPassword')} autoComplete="current-password" />
        </label>
        <label>새 비밀번호 (영문+숫자 8자 이상)
          <input type="password" value={form.newPassword} onChange={updateField('newPassword')} autoComplete="new-password" />
        </label>
        <label>새 비밀번호 확인
          <input type="password" value={form.confirm} onChange={updateField('confirm')} autoComplete="new-password" />
        </label>
        <Alert type={message?.type} text={message?.text} />
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>닫기</button>
          <button className="btn primary">변경</button>
        </div>
      </form>
    </Modal>
  )
}
