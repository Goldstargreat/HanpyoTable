/**
 * 강의시간 관련 함수.
 * 강의시간은 "월수 09:00-10:50" 같은 문자열로 저장된다.
 * 교시 규칙: 1교시는 09:00 시작, 한 교시는 수업 50분 + 쉬는 시간 10분.
 */

export const DAYS = ['월', '화', '수', '목', '금', '토']
export const FIRST_PERIOD_START = 9 * 60 // 09:00 (분 단위)
export const LAST_PERIOD = 13

/** "월수 09:00-10:50" → { days: ['월', '수'], start: 540, end: 650 }. 형식이 다르면 null */
export function parseTime(text) {
  const match = /^([월화수목금토]+) (\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec((text ?? '').trim())
  if (!match) return null

  const [, days, startHour, startMinute, endHour, endMinute] = match
  return {
    days: days.split(''),
    start: Number(startHour) * 60 + Number(startMinute),
    end: Number(endHour) * 60 + Number(endMinute),
  }
}

/** 두 강의시간이 같은 요일에 겹치는지. (끝나는 시각 = 시작 시각은 겹치지 않음, 서버 LectureTime.overlaps 와 같은 규칙) */
export function timesOverlap(a, b) {
  if (!a || !b) return false
  const hasSameDay = a.days.some((day) => b.days.includes(day))
  return hasSameDay && a.start < b.end && b.start < a.end
}

/** period 교시가 시작하는 시각(분) */
export function periodStart(period) {
  return FIRST_PERIOD_START + (period - 1) * 60
}

/** period 교시부터 count 교시 연속 수업이 끝나는 시각(분) */
export function periodEnd(period, count) {
  return periodStart(period) + (count - 1) * 60 + 50
}

/** 시각(분)이 몇 교시인지 */
export function periodOf(minutes) {
  return Math.floor((minutes - FIRST_PERIOD_START) / 60) + 1
}

/** { start, end } → "5~7교시". 교시 규칙에 맞지 않으면 '' */
export function periodLabel(time) {
  if (!time) return ''
  const startsOnTheHour = time.start % 60 === 0
  const endsAtFifty = time.end % 60 === 50
  if (!startsOnTheHour || !endsAtFifty || time.start < FIRST_PERIOD_START) return ''

  const first = periodOf(time.start)
  const last = periodOf(time.end)
  return first === last ? `${first}교시` : `${first}~${last}교시`
}
