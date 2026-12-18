import { useState } from 'react'
import Alert from '../../components/Alert.jsx'
import { useStore } from '../../store.jsx'

export default function LoginForm({ notice, goTo }) {
  const { login } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('아이디와 비밀번호를 입력하세요.')
      return
    }
    setBusy(true)
    setError('')
    try {
      // 성공하면 App 이 메인 화면으로 바꿔 준다.
      await login(username.trim(), password)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <Alert type="ok" text={notice} />
      <label>아이디
        <input value={username} onChange={(event) => setUsername(event.target.value)} autoFocus autoComplete="username" />
      </label>
      <label>비밀번호
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
      </label>
      <Alert text={error} />
      <button className="btn primary login-btn" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button>
      <div className="auth-links">
        <button type="button" className="link-dark" onClick={() => goTo('findId')}>아이디 찾기</button>
        <span>|</span>
        <button type="button" className="link-dark" onClick={() => goTo('findPw')}>비밀번호 찾기</button>
        <span>|</span>
        <button type="button" className="link-dark strong" onClick={() => goTo('signup')}>회원가입</button>
      </div>
    </form>
  )
}
