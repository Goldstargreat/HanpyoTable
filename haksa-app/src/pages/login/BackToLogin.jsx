/** 폼 아래쪽의 "← 로그인으로" 링크 */
export default function BackToLogin({ goTo }) {
  return (
    <div className="auth-links">
      <button type="button" className="link-dark" onClick={() => goTo('login')}>← 로그인으로</button>
    </div>
  )
}
