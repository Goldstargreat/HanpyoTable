/** 화면에 보여 주기 위한 변환 함수들 */

/** 숫자만 남기고 최대 max 글자로 자른다. 예) onlyDigits('010-12', 11) → '01012' */
export function onlyDigits(text, max) {
  return text.replace(/\D/g, '').slice(0, max)
}

/** 01012345678 → 010-1234-5678 */
export function formatPhone(text) {
  const digits = onlyDigits(text, 11)
  if (digits.length < 4) return digits
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

function twoDigits(number) {
  return String(number).padStart(2, '0')
}

/** 분 → "HH:MM". 예) 540 → "09:00" */
export function toHHMM(minutes) {
  return `${twoDigits(Math.floor(minutes / 60))}:${twoDigits(minutes % 60)}`
}

/** 초 → "M:SS". 예) 125 → "2:05" */
export function toMMSS(seconds) {
  return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`
}

/** 서버 시각 "2026-12-19T17:05:12.345" → "12-19 17:05". 값이 없으면 '' */
export function formatDateTime(text) {
  if (!text) return ''
  const [date, time] = text.split('T')
  return `${date.slice(5)} ${time.slice(0, 5)}`
}

/** 평점 표시. 값이 없으면 '-' */
export function formatGpa(gpa) {
  return gpa == null ? '-' : gpa.toFixed(2)
}
