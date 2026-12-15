import { useState } from 'react'
import { api, useStore } from '../store.jsx'
import {
  BirthGenderInput, PASSWORD_MESSAGE, PASSWORD_RULE, PhoneVerify, isValidBirth, onlyDigits,
} from '../components/AuthFields.jsx'

/** 로그인 / 회원가입 / 아이디 찾기 / 비밀번호 찾기 */
export default function Login() {
  const [mode, setMode] = useState('login')
  const [notice, setNotice] = useState(null) // 다른 화면에서 돌아올 때 보여줄 안내
  const go = (m, msg = null) => { setMode(m); setNotice(msg) }

  return (
    <div className="login-page">
      <div className={`login-card ${mode === 'signup' ? 'wide' : ''}`}>
        <div className="login-brand">
          <div className="app-logo">한표</div>
          <p>한국기술교육대학교 학사관리</p>
        </div>
        {mode === 'login' && <LoginForm notice={notice} go={go} />}
        {mode === 'signup' && <SignupForm go={go} />}
        {mode === 'findId' && <FindIdForm go={go} />}
        {mode === 'findPw' && <FindPwForm go={go} />}
      </div>
    </div>
  )
}

function LoginForm({ notice, go }) {
  const { login } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) return setErr('아이디와 비밀번호를 입력하세요.')
    setBusy(true)
    setErr('')
    try {
      await login(username.trim(), password)
    } catch (ex) {
      setErr(ex.message)
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {notice && <div className="alert ok">{notice}</div>}
      <label>아이디
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
      </label>
      <label>비밀번호
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      {err && <div className="alert error">{err}</div>}
      <button className="btn primary login-btn" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button>
      <div className="auth-links">
        <button type="button" className="link-dark" onClick={() => go('findId')}>아이디 찾기</button>
        <span>|</span>
        <button type="button" className="link-dark" onClick={() => go('findPw')}>비밀번호 찾기</button>
        <span>|</span>
        <button type="button" className="link-dark strong" onClick={() => go('signup')}>회원가입</button>
      </div>
    </form>
  )
}

function SignupForm({ go }) {
  const [f, setF] = useState({ username: '', password: '', confirm: '', name: '', studentNo: '', phone: '' })
  const [bg, setBg] = useState({ birth: '', genderCode: '' })
  const [token, setToken] = useState(null)
  const [agree, setAgree] = useState(false)
  const [idCheck, setIdCheck] = useState(null) // { username, available }
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const idValid = /^[a-z][a-z0-9_]{3,19}$/.test(f.username)

  const checkId = async () => {
    if (!idValid) return setErr('아이디는 영문 소문자로 시작하는 4~20자(소문자·숫자·_)로 입력하세요.')
    setErr('')
    const res = await api('GET', `/auth/check-username?username=${encodeURIComponent(f.username)}`)
    setIdCheck({ username: f.username, available: res.available })
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!idValid) return setErr('아이디는 영문 소문자로 시작하는 4~20자(소문자·숫자·_)로 입력하세요.')
    if (idCheck?.username !== f.username) return setErr('아이디 중복 확인을 해 주세요.')
    if (!idCheck.available) return setErr('이미 사용 중인 아이디입니다.')
    if (!PASSWORD_RULE.test(f.password)) return setErr(PASSWORD_MESSAGE)
    if (f.password !== f.confirm) return setErr('비밀번호 확인이 일치하지 않습니다.')
    if (!f.name.trim()) return setErr('이름을 입력하세요.')
    if (!/^\d{10}$/.test(f.studentNo)) return setErr('학번은 숫자 10자리로 입력하세요.')
    if (!isValidBirth(bg.birth, bg.genderCode)) return setErr('생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.')
    if (!token) return setErr('휴대폰 인증을 완료하세요.')
    if (!agree) return setErr('개인정보 수집·이용에 동의해야 가입할 수 있습니다.')
    setBusy(true)
    setErr('')
    try {
      await api('POST', '/auth/signup', {
        username: f.username, password: f.password, name: f.name.trim(), studentNo: f.studentNo,
        birth: bg.birth, genderCode: bg.genderCode, phone: f.phone, verificationToken: token, agreePrivacy: agree,
      })
      go('login', '회원가입이 완료되었습니다. 로그인해 주세요.')
    } catch (ex) {
      setErr(ex.message)
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">회원가입</h2>
      <p className="muted small">학사 담당자가 등록한 학번과 이름으로 가입할 수 있습니다.</p>
      <label>아이디
        <div className="inline-field">
          <input value={f.username} onChange={(e) => { setF({ ...f, username: e.target.value.toLowerCase() }); setIdCheck(null) }}
            placeholder="영문 소문자 시작 4~20자" autoComplete="username" />
          <button type="button" className="btn" onClick={checkId}>중복 확인</button>
        </div>
        {idCheck?.username === f.username && (
          <span className={idCheck.available ? 'hint ok' : 'hint error'}>
            {idCheck.available ? '사용할 수 있는 아이디입니다.' : '이미 사용 중인 아이디입니다.'}
          </span>
        )}
      </label>
      <div className="two">
        <label>비밀번호<input type="password" value={f.password} onChange={set('password')} placeholder="영문+숫자 8자 이상" autoComplete="new-password" /></label>
        <label>비밀번호 확인<input type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
      </div>
      <div className="two">
        <label>이름<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <label>학번<input value={f.studentNo} inputMode="numeric" placeholder="2501110205"
          onChange={(e) => setF({ ...f, studentNo: onlyDigits(e.target.value, 10) })} /></label>
      </div>
      <BirthGenderInput birth={bg.birth} genderCode={bg.genderCode} onChange={(birth, genderCode) => setBg({ birth, genderCode })} />
      <PhoneVerify purpose="SIGNUP" phone={f.phone} onPhoneChange={(phone) => setF((p) => ({ ...p, phone }))} token={token} onVerified={setToken} />

      <div className="consent">
        <b>개인정보 수집·이용 동의 (필수)</b>
        <ul>
          <li>수집 항목: 이름, 학번, 생년월일, 성별(주민등록번호 뒷자리 첫 글자), 휴대폰번호</li>
          <li>이용 목적: 본인 확인, 아이디·비밀번호 찾기, 학사 행정</li>
          <li>보유 기간: 회원 탈퇴 또는 졸업 후 관계 법령에 따른 기간까지</li>
          <li>주민등록번호 전체는 수집하지 않습니다.</li>
        </ul>
        <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> 위 내용에 동의합니다.</label>
      </div>

      {err && <div className="alert error">{err}</div>}
      <button className="btn primary login-btn" disabled={busy}>{busy ? '가입 중…' : '가입하기'}</button>
      <div className="auth-links"><button type="button" className="link-dark" onClick={() => go('login')}>← 로그인으로</button></div>
    </form>
  )
}

function FindIdForm({ go }) {
  const [name, setName] = useState('')
  const [bg, setBg] = useState({ birth: '', genderCode: '' })
  const [phone, setPhone] = useState('')
  const [token, setToken] = useState(null)
  const [found, setFound] = useState(null)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setErr('이름을 입력하세요.')
    if (!isValidBirth(bg.birth, bg.genderCode)) return setErr('생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.')
    if (!token) return setErr('휴대폰 인증을 완료하세요.')
    setErr('')
    try {
      const res = await api('POST', '/auth/find-id', { name: name.trim(), ...bg, phone, verificationToken: token })
      setFound(res.username)
    } catch (ex) {
      setErr(ex.message)
    }
  }

  if (found) {
    return (
      <div className="auth-form">
        <h2 className="auth-title">아이디 찾기</h2>
        <div className="found">회원님의 아이디는 <b>{found}</b> 입니다.</div>
        <button className="btn primary login-btn" onClick={() => go('login')}>로그인하기</button>
        <div className="auth-links"><button type="button" className="link-dark" onClick={() => go('findPw')}>비밀번호 찾기</button></div>
      </div>
    )
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">아이디 찾기</h2>
      <p className="muted small">가입할 때 입력한 정보와 휴대폰 문자 인증으로 본인 확인을 합니다.</p>
      <label>이름<input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
      <BirthGenderInput birth={bg.birth} genderCode={bg.genderCode} onChange={(birth, genderCode) => setBg({ birth, genderCode })} />
      <PhoneVerify purpose="FIND_ID" phone={phone} onPhoneChange={setPhone} token={token} onVerified={setToken} />
      {err && <div className="alert error">{err}</div>}
      <button className="btn primary login-btn">아이디 찾기</button>
      <div className="auth-links"><button type="button" className="link-dark" onClick={() => go('login')}>← 로그인으로</button></div>
    </form>
  )
}

function FindPwForm({ go }) {
  const [f, setF] = useState({ username: '', name: '', phone: '', password: '', confirm: '' })
  const [bg, setBg] = useState({ birth: '', genderCode: '' })
  const [token, setToken] = useState(null)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!f.username.trim() || !f.name.trim()) return setErr('아이디와 이름을 입력하세요.')
    if (!isValidBirth(bg.birth, bg.genderCode)) return setErr('생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.')
    if (!token) return setErr('휴대폰 인증을 완료하세요.')
    if (!PASSWORD_RULE.test(f.password)) return setErr(PASSWORD_MESSAGE)
    if (f.password !== f.confirm) return setErr('새 비밀번호 확인이 일치하지 않습니다.')
    setErr('')
    try {
      await api('POST', '/auth/reset-password', {
        username: f.username.trim(), name: f.name.trim(), ...bg, phone: f.phone, verificationToken: token, newPassword: f.password,
      })
      go('login', '비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.')
    } catch (ex) {
      setErr(ex.message)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <h2 className="auth-title">비밀번호 찾기</h2>
      <p className="muted small">휴대폰 문자 인증으로 본인 확인 후 새 비밀번호를 설정합니다.</p>
      <div className="two">
        <label>아이디<input value={f.username} onChange={set('username')} autoFocus /></label>
        <label>이름<input value={f.name} onChange={set('name')} /></label>
      </div>
      <BirthGenderInput birth={bg.birth} genderCode={bg.genderCode} onChange={(birth, genderCode) => setBg({ birth, genderCode })} />
      <PhoneVerify purpose="RESET_PW" phone={f.phone} onPhoneChange={(phone) => setF((p) => ({ ...p, phone }))} token={token} onVerified={setToken} />
      <div className="two">
        <label>새 비밀번호<input type="password" value={f.password} onChange={set('password')} placeholder="영문+숫자 8자 이상" autoComplete="new-password" /></label>
        <label>새 비밀번호 확인<input type="password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
      </div>
      {err && <div className="alert error">{err}</div>}
      <button className="btn primary login-btn">비밀번호 변경</button>
      <div className="auth-links"><button type="button" className="link-dark" onClick={() => go('login')}>← 로그인으로</button></div>
    </form>
  )
}
