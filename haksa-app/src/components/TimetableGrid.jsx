/** 강의시간 "월수 09:00-10:50" → { days: ['월','수'], start: 540, end: 650 } (형식이 다르면 null) */
export function parseTime(text) {
  const m = /^([월화수목금토]+) (\d{2}):(\d{2})-(\d{2}):(\d{2})$/.exec((text ?? '').trim())
  if (!m) return null
  return { days: [...m[1]], start: +m[2] * 60 + +m[3], end: +m[4] * 60 + +m[5] }
}

// 교시: 1교시 09:00 시작, 수업 50분 + 쉬는 시간 10분
export const FIRST_PERIOD_START = 9 * 60
export const LAST_PERIOD = 13
export const periodStart = (p) => FIRST_PERIOD_START + (p - 1) * 60
export const periodEnd = (p, count) => periodStart(p) + (count - 1) * 60 + 50
const periodOf = (min) => Math.floor((min - FIRST_PERIOD_START) / 60) + 1
/** { start, end } → "5~7교시" (교시 규칙에 안 맞으면 '') */
export function periodLabel(t) {
  if (!t || t.start % 60 !== 0 || t.end % 60 !== 50 || t.start < FIRST_PERIOD_START) return ''
  const a = periodOf(t.start)
  const b = periodOf(t.end)
  return a === b ? `${a}교시` : `${a}~${b}교시`
}

const WEEK = ['월', '화', '수', '목', '금', '토']
const COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#fee2e2', '#ede9fe']
const BORDERS = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#8b5cf6']
const ROW_PX = 26 // 30분 = 26px

const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/**
 * 주간 시간표.
 * items: [{ course, grade? }]  — course.time 이 형식에 맞는 것만 표시
 */
export default function TimetableGrid({ items, emptyText = '신청한 과목이 없습니다.' }) {
  const blocks = items
    .map((it, i) => ({ ...it, t: parseTime(it.course.time), color: i % COLORS.length }))
    .filter((b) => b.t)
  const unplaced = items.filter((it) => !parseTime(it.course.time))

  const hasSat = blocks.some((b) => b.t.days.includes('토'))
  const days = hasSat ? WEEK : WEEK.slice(0, 5)
  // 표시 범위: 기본 09:00~18:00, 그보다 이르거나 늦은 수업이 있으면 넓힘 (정시 단위)
  const from = Math.min(9 * 60, ...blocks.map((b) => Math.floor(b.t.start / 60) * 60))
  const to = Math.max(18 * 60, ...blocks.map((b) => Math.ceil(b.t.end / 60) * 60))
  const slots = (to - from) / 30
  const hours = []
  for (let h = from; h < to; h += 60) hours.push(h)

  if (items.length === 0) return <p className="muted">{emptyText}</p>

  return (
    <>
      <div className="tt" style={{ '--cols': days.length }}>
        <div className="tt-head tt-corner" />
        {days.map((d) => <div key={d} className="tt-head">{d}</div>)}

        <div className="tt-times" style={{ height: slots * ROW_PX }}>
          {hours.map((h) => (
            <div key={h} className="tt-hour" style={{ top: ((h - from) / 30) * ROW_PX }}>
              {h >= FIRST_PERIOD_START && <b>{periodOf(h)}교시</b>}
              {hhmm(h)}
            </div>
          ))}
        </div>
        {days.map((d) => (
          <div key={d} className="tt-col" style={{ height: slots * ROW_PX, backgroundSize: `100% ${ROW_PX * 2}px` }}>
            {blocks.filter((b) => b.t.days.includes(d)).map((b) => (
              <div
                key={b.course.id}
                className="tt-block"
                title={`${b.course.name} (${b.course.code})\n${b.course.professor} · ${b.course.time}`}
                style={{
                  top: ((b.t.start - from) / 30) * ROW_PX,
                  height: ((b.t.end - b.t.start) / 30) * ROW_PX - 2,
                  background: COLORS[b.color],
                  borderLeftColor: BORDERS[b.color],
                }}
              >
                <b>{b.course.name}</b>
                <span>{b.course.professor}</span>
                <span>{periodLabel(b.t) && `${periodLabel(b.t)} · `}{hhmm(b.t.start)}~{hhmm(b.t.end)}</span>
                {b.grade && <span className="tt-grade">{b.grade}</span>}
              </div>
            ))}
          </div>
        ))}
      </div>
      {unplaced.length > 0 && (
        <p className="muted small">시간 정보가 없어 시간표에 표시하지 못한 과목: {unplaced.map((u) => u.course.name).join(', ')}</p>
      )}
    </>
  )
}
