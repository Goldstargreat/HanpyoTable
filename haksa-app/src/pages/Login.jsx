import { useState } from 'react'
import LoginForm from './login/LoginForm.jsx'
import SignupForm from './login/SignupForm.jsx'
import FindIdForm from './login/FindIdForm.jsx'
import FindPasswordForm from './login/FindPasswordForm.jsx'

/** 로그인 / 회원가입 / 아이디 찾기 / 비밀번호 찾기 화면 */
export default function Login() {
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'findId' | 'findPw'
  const [notice, setNotice] = useState(null) // 다른 화면에서 로그인으로 돌아올 때 보여 줄 안내

  /** 다른 화면으로 이동한다. message 는 이동한 화면에 보여 줄 안내 문구 */
  const goTo = (nextMode, message = null) => {
    setMode(nextMode)
    setNotice(message)
  }

  return (
    <div className="login-page">
      <div className={`login-card ${mode === 'signup' ? 'wide' : ''}`}>
        <div className="login-brand">
          <div className="app-logo">한표</div>
          <p>한국기술교육대학교 학사관리</p>
        </div>
        {mode === 'login' && <LoginForm notice={notice} goTo={goTo} />}
        {mode === 'signup' && <SignupForm goTo={goTo} />}
        {mode === 'findId' && <FindIdForm goTo={goTo} />}
        {mode === 'findPw' && <FindPasswordForm goTo={goTo} />}
      </div>
    </div>
  )
}
