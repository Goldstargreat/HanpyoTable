import { DAYS, FIRST_PERIOD_START, parseTime, periodLabel, periodOf } from '../utils/lectureTime.js'
import { toHHMM } from '../utils/format.js'

// 과목마다 다른 색을 쓰기 위한 배경색 / 테두리색 (같은 순서끼리 짝)
const BACKGROUND_COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#fee2e2', '#ede9fe']
const BORDER_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#8b5cf6']

const ROW_HEIGHT = 26 // 30분 한 칸의 높이(px)
const DEFAULT_START = 9 * 60 // 기본 표시 범위 09:00 ~
const DEFAULT_END = 18 * 60 // ~ 18:00

/** 분 → 시간표 위쪽에서부터의 거리(px) */
function toPixels(minutes) {
  return (minutes / 30) * ROW_HEIGHT
}

/**
 * 주간 시간표.
 * rows: [{ enrollment, course }] — course.time 형식이 맞는 과목만 칸에 그린다.
 */
export default function TimetableGrid({ rows, emptyText = '신청한 과목이 없습니다.' }) {
  if (rows.length === 0) return <p className="muted">{emptyText}</p>

  // 시간표에 그릴 과목(blocks)과 시간 정보가 없어 못 그리는 과목(unplaced)으로 나눈다.
  const blocks = []
  const unplaced = []
  rows.forEach((row, index) => {
    const time = parseTime(row.course.time)
    if (time) {
      blocks.push({ ...row, time, colorIndex: index % BACKGROUND_COLORS.length })
    } else {
      unplaced.push(row)
    }
  })

  // 토요일 수업이 있을 때만 토요일 칸을 보여 준다.
  const hasSaturday = blocks.some((block) => block.time.days.includes('토'))
  const days = hasSaturday ? DAYS : DAYS.slice(0, 5)

  // 기본 09:00~18:00. 더 이르거나 늦은 수업이 있으면 정시 단위로 넓힌다.
  let from = DEFAULT_START
  let to = DEFAULT_END
  for (const block of blocks) {
    from = Math.min(from, Math.floor(block.time.start / 60) * 60)
    to = Math.max(to, Math.ceil(block.time.end / 60) * 60)
  }
  const totalHeight = toPixels(to - from)

  const hours = []
  for (let hour = from; hour < to; hour += 60) hours.push(hour)

  return (
    <>
      <div className="tt" style={{ '--cols': days.length }}>
        <div className="tt-head tt-corner" />
        {days.map((day) => <div key={day} className="tt-head">{day}</div>)}

        {/* 왼쪽 시간 눈금 */}
        <div className="tt-times" style={{ height: totalHeight }}>
          {hours.map((hour) => (
            <div key={hour} className="tt-hour" style={{ top: toPixels(hour - from) }}>
              {hour >= FIRST_PERIOD_START && <b>{periodOf(hour)}교시</b>}
              {toHHMM(hour)}
            </div>
          ))}
        </div>

        {/* 요일별 칸 */}
        {days.map((day) => (
          <div key={day} className="tt-col" style={{ height: totalHeight, backgroundSize: `100% ${ROW_HEIGHT * 2}px` }}>
            {blocks
              .filter((block) => block.time.days.includes(day))
              .map((block) => (
                <TimetableBlock key={block.course.id} block={block} from={from} />
              ))}
          </div>
        ))}
      </div>

      {unplaced.length > 0 && (
        <p className="muted small">
          시간 정보가 없어 시간표에 표시하지 못한 과목: {unplaced.map((row) => row.course.name).join(', ')}
        </p>
      )}
    </>
  )
}

/** 시간표 안의 과목 한 칸 */
function TimetableBlock({ block, from }) {
  const { course, enrollment, time, colorIndex } = block
  const period = periodLabel(time)

  return (
    <div
      className="tt-block"
      title={`${course.name} (${course.code})\n${course.professor} · ${course.time}`}
      style={{
        top: toPixels(time.start - from),
        height: toPixels(time.end - time.start) - 2,
        background: BACKGROUND_COLORS[colorIndex],
        borderLeftColor: BORDER_COLORS[colorIndex],
      }}
    >
      <b>{course.name}</b>
      <span>{course.professor}</span>
      <span>{period && `${period} · `}{toHHMM(time.start)}~{toHHMM(time.end)}</span>
      {enrollment.grade && <span className="tt-grade">{enrollment.grade}</span>}
    </div>
  )
}
