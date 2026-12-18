import { useState } from 'react'
import { api } from '../../api.js'
import Alert from '../../components/Alert.jsx'
import BirthGenderInput from '../../components/BirthGenderInput.jsx'
import PhoneVerify from '../../components/PhoneVerify.jsx'
import { BIRTH_MESSAGE, PHONE_NOT_VERIFIED_MESSAGE, isValidBirth } from '../../utils/validation.js'
import BackToLogin from './BackToLogin.jsx'

export default function FindIdForm({ goTo }) {
  const [form, setForm] = useState({ name: '', birth: '', genderCode: '', phone: '' })
  const [token, setToken] = useState(null)
  const [foundUsername, setFoundUsername] = useState(null)
  const [error, setError] = useState('')

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const validate = () => {
    if (!form.name.trim()) return '이름을 입력하세요.'
    if (!isValidBirth(form.birth, form.genderCode)) return BIRTH_MESSAGE
    if (!token) return PHONE_NOT_VERIFIED_MESSAGE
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
      const result = await api('POST', '/auth/find-id', {
        name: form.name.trim(),
        birth: form.birth,
        genderCode: form.genderCode,
        phone: form.phone,
        verificationToken: token,
      })
      setFoundUsername(result.username)
    } catch (err) {
      setError(err.message)
    }
  }

  // 아이디를 찾았으면 결과 화면을 보여 준다.
  if (foundUsername) {
    return (
      <div className="auth-form">
        <h2 className="auth-title">아이디 찾기</h2>
        <div className="found">회원님의 아이디는 <b>{foundUsername}</b> 입니다.</div>
        <button className="btn primary login-btn" onClick={() => goTo('login')}>로그인하기</button>
        <div className="auth-links">
          <button type="button" className="link-dark" onClick={() => goTo('findPw')}>비밀번호 찾기</button>
        </div>
      </div>
    )
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">아이디 찾기</h2>
      <p className="muted small">가입할 때 입력한 정보와 휴대폰 문자 인증으로 본인 확인을 합니다.</p>
      <label>이름
        <input value={form.name} onChange={(event) => setField('name', event.target.value)} autoFocus />
      </label>
      <BirthGenderInput
        birth={form.birth}
        genderCode={form.genderCode}
        onChange={(birth, genderCode) => setForm((prev) => ({ ...prev, birth, genderCode }))}
      />
      <PhoneVerify
        purpose="FIND_ID"
        phone={form.phone}
        onPhoneChange={(phone) => setField('phone', phone)}
        token={token}
        onVerified={setToken}
      />
      <Alert text={error} />
      <button className="btn primary login-btn">아이디 찾기</button>
      <BackToLogin goTo={goTo} />
    </form>
  )
}
