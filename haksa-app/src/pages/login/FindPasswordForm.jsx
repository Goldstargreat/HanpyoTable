import { useState } from 'react'
import { api } from '../../api.js'
import Alert from '../../components/Alert.jsx'
import BirthGenderInput from '../../components/BirthGenderInput.jsx'
import PhoneVerify from '../../components/PhoneVerify.jsx'
import {
  BIRTH_MESSAGE, PASSWORD_MESSAGE, PASSWORD_RULE, PHONE_NOT_VERIFIED_MESSAGE, isValidBirth,
} from '../../utils/validation.js'
import BackToLogin from './BackToLogin.jsx'

const EMPTY_FORM = {
  username: '',
  name: '',
  birth: '',
  genderCode: '',
  phone: '',
  password: '',
  confirm: '',
}

export default function FindPasswordForm({ goTo }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [token, setToken] = useState(null)
  const [error, setError] = useState('')

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))
  const updateField = (field) => (event) => setField(field, event.target.value)

  const validate = () => {
    if (!form.username.trim() || !form.name.trim()) return '아이디와 이름을 입력하세요.'
    if (!isValidBirth(form.birth, form.genderCode)) return BIRTH_MESSAGE
    if (!token) return PHONE_NOT_VERIFIED_MESSAGE
    if (!PASSWORD_RULE.test(form.password)) return PASSWORD_MESSAGE
    if (form.password !== form.confirm) return '새 비밀번호 확인이 일치하지 않습니다.'
    return ''
  }

  const submit = async (event) => {
    event.preventDefault()
    const message = validate()
    if (message) {
      setError(message)
      return
    }
    setError('')
    try {
      await api('POST', '/auth/reset-password', {
        username: form.username.trim(),
        name: form.name.trim(),
        birth: form.birth,
        genderCode: form.genderCode,
        phone: form.phone,
        verificationToken: token,
        newPassword: form.password,
      })
      goTo('login', '비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">비밀번호 찾기</h2>
      <p className="muted small">휴대폰 문자 인증으로 본인 확인 후 새 비밀번호를 설정합니다.</p>
      <div className="two">
        <label>아이디<input value={form.username} onChange={updateField('username')} autoFocus /></label>
        <label>이름<input value={form.name} onChange={updateField('name')} /></label>
      </div>
      <BirthGenderInput
        birth={form.birth}
        genderCode={form.genderCode}
        onChange={(birth, genderCode) => setForm((prev) => ({ ...prev, birth, genderCode }))}
      />
      <PhoneVerify
        purpose="RESET_PW"
        phone={form.phone}
        onPhoneChange={(phone) => setField('phone', phone)}
        token={token}
        onVerified={setToken}
      />
      <div className="two">
        <label>새 비밀번호
          <input type="password" value={form.password} onChange={updateField('password')} placeholder="영문+숫자 8자 이상" autoComplete="new-password" />
        </label>
        <label>새 비밀번호 확인
          <input type="password" value={form.confirm} onChange={updateField('confirm')} autoComplete="new-password" />
        </label>
      </div>
      <Alert text={error} />
      <button className="btn primary login-btn">비밀번호 변경</button>
      <BackToLogin goTo={goTo} />
    </form>
  )
}
