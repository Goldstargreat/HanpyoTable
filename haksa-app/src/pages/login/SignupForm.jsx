import { useState } from 'react'
import { api } from '../../api.js'
import Alert from '../../components/Alert.jsx'
import BirthGenderInput from '../../components/BirthGenderInput.jsx'
import PhoneVerify from '../../components/PhoneVerify.jsx'
import { onlyDigits } from '../../utils/format.js'
import {
  BIRTH_MESSAGE, PASSWORD_MESSAGE, PASSWORD_RULE, PHONE_NOT_VERIFIED_MESSAGE,
  STUDENT_NO_MESSAGE, USERNAME_MESSAGE, USERNAME_RULE, isValidBirth, isValidStudentNo,
} from '../../utils/validation.js'
import BackToLogin from './BackToLogin.jsx'

const EMPTY_FORM = {
  username: '',
  password: '',
  confirm: '',
  name: '',
  studentNo: '',
  phone: '',
  birth: '',
  genderCode: '',
}

export default function SignupForm({ goTo }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [token, setToken] = useState(null) // 휴대폰 인증이 끝나면 받는 값
  const [agree, setAgree] = useState(false)
  const [idCheck, setIdCheck] = useState(null) // 중복 확인 결과 { username, available }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))
  const updateField = (field) => (event) => setField(field, event.target.value)

  const isUsernameValid = USERNAME_RULE.test(form.username)
  // 지금 입력된 아이디로 중복 확인을 했는지
  const isIdChecked = idCheck?.username === form.username

  const changeUsername = (event) => {
    setField('username', event.target.value.toLowerCase())
    setIdCheck(null) // 아이디를 바꾸면 중복 확인을 다시 해야 한다.
  }

  const checkUsername = async () => {
    if (!isUsernameValid) {
      setError(USERNAME_MESSAGE)
      return
    }
    setError('')
    const result = await api('GET', `/auth/check-username?username=${encodeURIComponent(form.username)}`)
    setIdCheck({ username: form.username, available: result.available })
  }

  /** 입력값을 검사해서 문제가 있으면 오류 문구를, 없으면 '' 를 돌려준다. */
  const validate = () => {
    if (!isUsernameValid) return USERNAME_MESSAGE
    if (!isIdChecked) return '아이디 중복 확인을 해 주세요.'
    if (!idCheck.available) return '이미 사용 중인 아이디입니다.'
    if (!PASSWORD_RULE.test(form.password)) return PASSWORD_MESSAGE
    if (form.password !== form.confirm) return '비밀번호 확인이 일치하지 않습니다.'
    if (!form.name.trim()) return '이름을 입력하세요.'
    if (!isValidStudentNo(form.studentNo)) return STUDENT_NO_MESSAGE
    if (!isValidBirth(form.birth, form.genderCode)) return BIRTH_MESSAGE
    if (!token) return PHONE_NOT_VERIFIED_MESSAGE
    if (!agree) return '개인정보 수집·이용에 동의해야 가입할 수 있습니다.'
    return ''
  }

  const submit = async (event) => {
    event.preventDefault()
    const message = validate()
    if (message) {
      setError(message)
      return
    }
    setBusy(true)
    setError('')
    try {
      await api('POST', '/auth/signup', {
        username: form.username,
        password: form.password,
        name: form.name.trim(),
        studentNo: form.studentNo,
        birth: form.birth,
        genderCode: form.genderCode,
        phone: form.phone,
        verificationToken: token,
        agreePrivacy: agree,
      })
      goTo('login', '회원가입이 완료되었습니다. 로그인해 주세요.')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">회원가입</h2>
      <p className="muted small">학사 담당자가 등록한 학번과 이름으로 가입할 수 있습니다.</p>

      <label>아이디
        <div className="inline-field">
          <input value={form.username} onChange={changeUsername} placeholder="영문 소문자 시작 4~20자" autoComplete="username" />
          <button type="button" className="btn" onClick={checkUsername}>중복 확인</button>
        </div>
        {isIdChecked && (
          <span className={idCheck.available ? 'hint ok' : 'hint error'}>
            {idCheck.available ? '사용할 수 있는 아이디입니다.' : '이미 사용 중인 아이디입니다.'}
          </span>
        )}
      </label>

      <div className="two">
        <label>비밀번호
          <input type="password" value={form.password} onChange={updateField('password')} placeholder="영문+숫자 8자 이상" autoComplete="new-password" />
        </label>
        <label>비밀번호 확인
          <input type="password" value={form.confirm} onChange={updateField('confirm')} autoComplete="new-password" />
        </label>
      </div>

      <div className="two">
        <label>이름
          <input value={form.name} onChange={updateField('name')} autoComplete="name" />
        </label>
        <label>학번
          <input
            value={form.studentNo}
            inputMode="numeric"
            placeholder="2501110205"
            onChange={(event) => setField('studentNo', onlyDigits(event.target.value, 10))}
          />
        </label>
      </div>

      <BirthGenderInput
        birth={form.birth}
        genderCode={form.genderCode}
        onChange={(birth, genderCode) => setForm((prev) => ({ ...prev, birth, genderCode }))}
      />
      <PhoneVerify
        purpose="SIGNUP"
        phone={form.phone}
        onPhoneChange={(phone) => setField('phone', phone)}
        token={token}
        onVerified={setToken}
      />

      <div className="consent">
        <b>개인정보 수집·이용 동의 (필수)</b>
        <ul>
          <li>수집 항목: 이름, 학번, 생년월일, 성별(주민등록번호 뒷자리 첫 글자), 휴대폰번호</li>
          <li>이용 목적: 본인 확인, 아이디·비밀번호 찾기, 학사 행정</li>
          <li>보유 기간: 회원 탈퇴 또는 졸업 후 관계 법령에 따른 기간까지</li>
          <li>주민등록번호 전체는 수집하지 않습니다.</li>
        </ul>
        <label className="check">
          <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} /> 위 내용에 동의합니다.
        </label>
      </div>

      <Alert text={error} />
      <button className="btn primary login-btn" disabled={busy}>{busy ? '가입 중…' : '가입하기'}</button>
      <BackToLogin goTo={goTo} />
    </form>
  )
}
