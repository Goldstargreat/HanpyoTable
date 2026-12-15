import { useEffect, useState } from 'react'
import { api } from '../store.jsx'

/** 회원가입·찾기 화면에서 함께 쓰는 입력칸 */

export const onlyDigits = (s, max) => s.replace(/\D/g, '').slice(0, max)

/** 01012345678 → 010-1234-5678 */
export function formatPhone(v) {
  const d = onlyDigits(v, 11)
  if (d.length < 4) return d
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
}

export const isValidPhone = (v) => /^01[016789]\d{7,8}$/.test(onlyDigits(v, 11))

/** 생년월일 6자리 + 주민등록번호 뒷자리 첫 글자(1~8)가 실제 날짜인지 */
export function isValidBirth(birth, genderCode) {
  if (!/^\d{6}$/.test(birth) || !/^[1-8]$/.test(genderCode)) return false
  const g = Number(genderCode)
  const year = ([1, 2, 5, 6].includes(g) ? 1900 : 2000) + Number(birth.slice(0, 2))
  const month = Number(birth.slice(2, 4))
  const day = Number(birth.slice(4, 6))
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day && date <= new Date()
}

export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,50}$/
export const PASSWORD_MESSAGE = '비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력하세요.'

/** 생년월일 6자리 - 뒷자리 첫 글자 ●●●●●● */
export function BirthGenderInput({ birth, genderCode, onChange }) {
  return (
    <label>생년월일 / 성별
      <div className="rrn">
        <input value={birth} inputMode="numeric" placeholder="생년월일 6자리 (예: 050315)" autoComplete="off"
          onChange={(e) => onChange(onlyDigits(e.target.value, 6), genderCode)} />
        <span>-</span>
        <input className="gender" value={genderCode} inputMode="numeric" placeholder="●" aria-label="주민등록번호 뒷자리 첫 글자" autoComplete="off"
          onChange={(e) => onChange(birth, e.target.value.replace(/[^1-8]/g, '').slice(-1))} />
        <span className="dots">●●●●●●</span>
      </div>
      <span className="hint">주민등록번호 뒷자리는 첫 글자만 입력합니다.</span>
    </label>
  )
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * 휴대폰번호 + 문자 인증.
 * purpose: SIGNUP | FIND_ID | RESET_PW
 * 인증이 끝나면 onVerified(token) 호출. 번호를 바꾸면 인증이 풀린다 (onVerified(null)).
 */
export function PhoneVerify({ purpose, phone, onPhoneChange, token, onVerified }) {
  const [requestId, setRequestId] = useState(null)
  const [code, setCode] = useState('')
  const [expiresAt, setExpiresAt] = useState(0)
  const [resendAt, setResendAt] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  // 개발 모드(문자 미발송)에서만 서버가 내려주는 인증번호
  const [devCode, setDevCode] = useState(null)

  // 남은 시간 표시용 1초 타이머
  useEffect(() => {
    if (!requestId || token) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [requestId, token])

  const left = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000))

  const changePhone = (v) => {
    onPhoneChange(formatPhone(v))
    if (token || requestId) {
      onVerified(null)
      setRequestId(null)
      setCode('')
      setMsg(null)
      setDevCode(null)
    }
  }

  const send = async () => {
    if (!isValidPhone(phone)) return setMsg({ type: 'error', text: '휴대폰번호가 올바르지 않습니다. (예: 010-1234-5678)' })
    setBusy(true)
    try {
      const res = await api('POST', '/auth/sms/send', { phone, purpose })
      const t = Date.now()
      setRequestId(res.requestId)
      setExpiresAt(t + res.expiresInSeconds * 1000)
      setResendAt(t + res.resendAfterSeconds * 1000)
      setNow(t)
      setCode('')
      setDevCode(res.devCode ?? null)
      setMsg({ type: 'ok', text: res.devCode ? '인증번호를 발급했습니다. 아래 6자리를 입력하세요.' : '인증번호를 보냈습니다. 문자로 받은 6자리를 입력하세요.' })
    } catch (ex) {
      setMsg({ type: 'error', text: ex.message })
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    if (code.length !== 6) return setMsg({ type: 'error', text: '인증번호 6자리를 입력하세요.' })
    if (left === 0) return setMsg({ type: 'error', text: '인증번호 유효시간이 지났습니다. 다시 요청하세요.' })
    setBusy(true)
    try {
      const res = await api('POST', '/auth/sms/verify', { requestId, code })
      onVerified(res.verificationToken)
      setDevCode(null)
      setMsg({ type: 'ok', text: '휴대폰 인증이 완료되었습니다.' })
    } catch (ex) {
      setMsg({ type: 'error', text: ex.message })
      if (ex.status === 429) setRequestId(null) // 횟수 초과: 새로 요청해야 함
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="phone-verify">
      <label>휴대폰번호
        <div className="inline-field">
          <input value={phone} inputMode="tel" placeholder="010-1234-5678" autoComplete="tel" readOnly={!!token}
            onChange={(e) => changePhone(e.target.value)} />
          {token ? (
            <button type="button" className="btn" onClick={() => changePhone('')}>번호 변경</button>
          ) : (
            <button type="button" className="btn" onClick={send} disabled={busy || resendIn > 0}>
              {requestId ? (resendIn > 0 ? `재발송 ${resendIn}초` : '재발송') : '인증번호 받기'}
            </button>
          )}
        </div>
      </label>
      {requestId && !token && (
        <div className="inline-field code-row">
          <input value={code} inputMode="numeric" placeholder="인증번호 6자리" autoComplete="one-time-code"
            onChange={(e) => setCode(onlyDigits(e.target.value, 6))} />
          <span className={`timer ${left < 30 ? 'warn' : ''}`}>{mmss(left)}</span>
          <button type="button" className="btn primary" onClick={verify} disabled={busy}>확인</button>
        </div>
      )}
      {requestId && !token && devCode && (
        <div className="dev-code">
          <span className="dev-badge">개발 모드</span>
          실제 문자는 발송되지 않습니다. 인증번호: <b>{devCode}</b>
        </div>
      )}
      {token && <span className="hint ok">✓ 휴대폰 인증 완료</span>}
      {msg && !token && <span className={`hint ${msg.type}`}>{msg.text}</span>}
    </div>
  )
}
