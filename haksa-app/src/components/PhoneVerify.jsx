import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatPhone, onlyDigits, toMMSS } from '../utils/format.js'
import { isValidPhone } from '../utils/validation.js'

/**
 * 휴대폰번호 입력 + 문자 인증.
 * purpose: 'SIGNUP' | 'FIND_ID' | 'RESET_PW'
 * 인증이 끝나면 onVerified(token) 을 호출한다.
 * 번호를 바꾸면 인증이 풀린다. (onVerified(null))
 */
export default function PhoneVerify({ purpose, phone, onPhoneChange, token, onVerified }) {
  const [requestId, setRequestId] = useState(null) // 인증번호를 요청하면 서버가 주는 번호
  const [code, setCode] = useState('')
  const [expiresAt, setExpiresAt] = useState(0) // 인증번호가 만료되는 시각
  const [resendAt, setResendAt] = useState(0) // 다시 보낼 수 있게 되는 시각
  const [now, setNow] = useState(Date.now())
  const [message, setMessage] = useState(null) // { type, text }
  const [busy, setBusy] = useState(false)
  const [devCode, setDevCode] = useState(null) // 개발 모드(문자 미발송)에서만 서버가 알려 주는 인증번호

  const isWaitingForCode = Boolean(requestId) && !token

  // 남은 시간을 보여 주기 위해 1초마다 현재 시각을 갱신한다.
  useEffect(() => {
    if (!isWaitingForCode) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isWaitingForCode])

  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000))

  const resetVerification = () => {
    onVerified(null)
    setRequestId(null)
    setCode('')
    setMessage(null)
    setDevCode(null)
  }

  const changePhone = (value) => {
    onPhoneChange(formatPhone(value))
    if (token || requestId) resetVerification()
  }

  const sendCode = async () => {
    if (!isValidPhone(phone)) {
      setMessage({ type: 'error', text: '휴대폰번호가 올바르지 않습니다. (예: 010-1234-5678)' })
      return
    }
    setBusy(true)
    try {
      const result = await api('POST', '/auth/sms/send', { phone, purpose })
      const sentAt = Date.now()
      setRequestId(result.requestId)
      setExpiresAt(sentAt + result.expiresInSeconds * 1000)
      setResendAt(sentAt + result.resendAfterSeconds * 1000)
      setNow(sentAt)
      setCode('')
      setDevCode(result.devCode ?? null)
      setMessage({
        type: 'ok',
        text: result.devCode
          ? '인증번호를 발급했습니다. 아래 6자리를 입력하세요.'
          : '인증번호를 보냈습니다. 문자로 받은 6자리를 입력하세요.',
      })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusy(false)
    }
  }

  const verifyCode = async () => {
    if (code.length !== 6) {
      setMessage({ type: 'error', text: '인증번호 6자리를 입력하세요.' })
      return
    }
    if (secondsLeft === 0) {
      setMessage({ type: 'error', text: '인증번호 유효시간이 지났습니다. 다시 요청하세요.' })
      return
    }
    setBusy(true)
    try {
      const result = await api('POST', '/auth/sms/verify', { requestId, code })
      onVerified(result.verificationToken)
      setDevCode(null)
      setMessage({ type: 'ok', text: '휴대폰 인증이 완료되었습니다.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
      // 429 = 시도 횟수 초과. 인증번호를 새로 요청해야 한다.
      if (error.status === 429) setRequestId(null)
    } finally {
      setBusy(false)
    }
  }

  let sendButtonText = '인증번호 받기'
  if (requestId) sendButtonText = resendIn > 0 ? `재발송 ${resendIn}초` : '재발송'

  return (
    <div className="phone-verify">
      <label>휴대폰번호
        <div className="inline-field">
          <input
            value={phone}
            inputMode="tel"
            placeholder="010-1234-5678"
            autoComplete="tel"
            readOnly={!!token}
            onChange={(event) => changePhone(event.target.value)}
          />
          {token ? (
            <button type="button" className="btn" onClick={() => changePhone('')}>번호 변경</button>
          ) : (
            <button type="button" className="btn" onClick={sendCode} disabled={busy || resendIn > 0}>
              {sendButtonText}
            </button>
          )}
        </div>
      </label>

      {isWaitingForCode && (
        <div className="inline-field code-row">
          <input
            value={code}
            inputMode="numeric"
            placeholder="인증번호 6자리"
            autoComplete="one-time-code"
            onChange={(event) => setCode(onlyDigits(event.target.value, 6))}
          />
          <span className={`timer ${secondsLeft < 30 ? 'warn' : ''}`}>{toMMSS(secondsLeft)}</span>
          <button type="button" className="btn primary" onClick={verifyCode} disabled={busy}>확인</button>
        </div>
      )}

      {isWaitingForCode && devCode && (
        <div className="dev-code">
          <span className="dev-badge">개발 모드</span>
          실제 문자는 발송되지 않습니다. 인증번호: <b>{devCode}</b>
        </div>
      )}

      {token && <span className="hint ok">✓ 휴대폰 인증 완료</span>}
      {!token && message && <span className={`hint ${message.type}`}>{message.text}</span>}
    </div>
  )
}
