import { useState } from 'react'
import Modal from '../components/Modal.jsx'
import { CREDIT_OPTIONS } from '../constants.js'
import { useStore } from '../store.jsx'
import { toHHMM } from '../utils/format.js'
import { DAYS, LAST_PERIOD, parseTime, periodEnd, periodLabel, periodOf, periodStart } from '../utils/lectureTime.js'

const EMPTY_COURSE = { code: '', name: '', professor: '', credits: 3, capacity: 40, time: '' }
const MAX_PERIOD_COUNT = 4 // 최대 연강 시간

/** 1부터 n까지의 배열. 예) range(3) → [1, 2, 3] */
function range(n) {
  const numbers = []
  for (let i = 1; i <= n; i++) numbers.push(i)
  return numbers
}

/** 값을 min ~ max 사이로 맞춘다. */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/** 관리자: 과목 목록 / 개설 / 수정 / 삭제 */
export default function Courses() {
  const { state, dispatch } = useStore()
  const [keyword, setKeyword] = useState('')
  const [editingCourse, setEditingCourse] = useState(null)

  const lowerKeyword = keyword.toLowerCase()
  const filteredCourses = state.courses
    .filter((course) =>
      course.name.includes(keyword)
      || course.code.toLowerCase().includes(lowerKeyword)
      || course.professor.includes(keyword))
    .sort((a, b) => a.code.localeCompare(b.code))

  const removeCourse = (course) => {
    if (window.confirm(`'${course.name}' 과목을 삭제할까요? 해당 과목의 수강·성적 기록도 함께 삭제됩니다.`)) {
      dispatch({ type: 'deleteCourse', id: course.id })
    }
  }

  const saveCourse = async (course) => {
    const result = await dispatch({ type: 'saveCourse', payload: course }, { silent: true })
    if (result.ok) setEditingCourse(null)
    return result
  }

  return (
    <section className="card">
      <div className="toolbar">
        <input placeholder="과목명, 코드, 교수명 검색" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <div className="spacer" />
        <button className="btn primary" onClick={() => setEditingCourse(EMPTY_COURSE)}>+ 과목 개설</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>과목코드</th><th>과목명</th><th>담당교수</th><th className="num">학점</th>
            <th>강의시간</th><th className="num">수강인원</th><th />
          </tr>
        </thead>
        <tbody>
          {filteredCourses.map((course) => {
            const period = periodLabel(parseTime(course.time))
            const isFull = course.enrolledCount >= course.capacity
            return (
              <tr key={course.id}>
                <td>{course.code}</td>
                <td><b>{course.name}</b></td>
                <td>{course.professor}</td>
                <td className="num">{course.credits}</td>
                <td>
                  {course.time}
                  {period && <span className="muted small"> ({period})</span>}
                </td>
                <td className="num">
                  <span className={isFull ? 'full' : ''}>{course.enrolledCount} / {course.capacity}</span>
                </td>
                <td className="actions">
                  <button className="btn small" onClick={() => setEditingCourse(course)}>수정</button>
                  <button className="btn small danger" onClick={() => removeCourse(course)}>삭제</button>
                </td>
              </tr>
            )
          })}
          {filteredCourses.length === 0 && <tr><td colSpan={7} className="empty">과목이 없습니다.</td></tr>}
        </tbody>
      </table>

      {editingCourse && (
        <CourseForm
          initial={editingCourse}
          courses={state.courses}
          enrolledCount={editingCourse.enrolledCount ?? 0}
          onClose={() => setEditingCourse(null)}
          onSave={saveCourse}
        />
      )}
    </section>
  )
}

/**
 * 과목 개설·수정 창.
 * 강의시간은 요일 + 시작 교시 + 연속 교시 수로 입력받아 "월 13:00-15:50" 형식으로 저장한다.
 */
function CourseForm({ initial, courses, enrolledCount, onClose, onSave }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const isEditMode = Boolean(form.id)

  // 기존 강의시간이 있으면 요일·시작 교시·연강 수로 나눠서 채워 둔다.
  const initialTime = parseTime(initial.time)
  const [days, setDays] = useState(initialTime ? initialTime.days : [])
  const [firstPeriod, setFirstPeriod] = useState(
    initialTime ? clamp(periodOf(initialTime.start), 1, LAST_PERIOD) : 1,
  )
  const [periodCount, setPeriodCount] = useState(
    initialTime
      ? clamp(Math.round((initialTime.end - initialTime.start + 10) / 60), 1, MAX_PERIOD_COUNT)
      : Number(initial.credits) || 3,
  )

  // 마지막 교시를 넘어가지 않도록 연강 수를 제한한다.
  const maxCount = Math.min(MAX_PERIOD_COUNT, LAST_PERIOD - firstPeriod + 1)
  const count = Math.min(periodCount, maxCount)
  const startTime = toHHMM(periodStart(firstPeriod))
  const endTime = toHHMM(periodEnd(firstPeriod, count))

  const updateField = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  /** 요일 버튼을 누르면 선택/해제. 요일 순서(월→토)는 항상 유지한다. */
  const toggleDay = (day) => {
    if (days.includes(day)) {
      setDays(days.filter((d) => d !== day))
    } else {
      setDays(DAYS.filter((d) => d === day || days.includes(d)))
    }
  }

  const validate = (code, capacity) => {
    if (!code || !form.name.trim() || !form.professor.trim()) return '과목코드, 과목명, 담당교수는 필수입니다.'
    if (courses.some((course) => course.code === code && course.id !== form.id)) return '이미 존재하는 과목코드입니다.'
    if (!(capacity > 0)) return '정원은 1명 이상이어야 합니다.'
    if (capacity < enrolledCount) return `현재 수강인원(${enrolledCount}명)보다 정원을 작게 할 수 없습니다.`
    if (days.length === 0) return '강의 요일을 하나 이상 선택하세요.'
    return ''
  }

  const submit = async (event) => {
    event.preventDefault()
    const code = form.code.trim().toUpperCase()
    const capacity = Number(form.capacity)
    const message = validate(code, capacity)
    if (message) {
      setError(message)
      return
    }
    const result = await onSave({
      ...form,
      code,
      name: form.name.trim(),
      professor: form.professor.trim(),
      credits: Number(form.credits),
      capacity,
      time: `${days.join('')} ${startTime}-${endTime}`,
    })
    if (!result.ok) setError(result.message)
  }

  return (
    <Modal title={isEditMode ? '과목 수정' : '과목 개설'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label>과목코드<input value={form.code} onChange={updateField('code')} placeholder="CSE101" /></label>
        <label>과목명<input value={form.name} onChange={updateField('name')} /></label>
        <label>담당교수<input value={form.professor} onChange={updateField('professor')} /></label>
        <label>학점
          <select value={form.credits} onChange={updateField('credits')}>
            {CREDIT_OPTIONS.map((n) => <option key={n} value={n}>{n}학점</option>)}
          </select>
        </label>
        <label>정원<input type="number" min="1" value={form.capacity} onChange={updateField('capacity')} /></label>

        <div className="form-wide">
          <span className="field-label">강의시간</span>
          <div className="time-picker">
            {DAYS.map((day) => (
              <button type="button" key={day} className={days.includes(day) ? 'day on' : 'day'} onClick={() => toggleDay(day)}>
                {day}
              </button>
            ))}
            <select value={firstPeriod} onChange={(event) => setFirstPeriod(Number(event.target.value))} aria-label="시작 교시">
              {range(LAST_PERIOD).map((period) => (
                <option key={period} value={period}>{period}교시 ({toHHMM(periodStart(period))})</option>
              ))}
            </select>
            <select value={count} onChange={(event) => setPeriodCount(Number(event.target.value))} aria-label="연속 교시 수">
              {range(maxCount).map((n) => (
                <option key={n} value={n}>{n}시간{n > 1 ? ' 연강' : ''}</option>
              ))}
            </select>
          </div>
          <p className="muted small">
            {startTime} ~ {endTime} · 한 교시는 수업 50분 + 쉬는 시간 10분
          </p>
        </div>

        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn primary">저장</button>
        </div>
      </form>
    </Modal>
  )
}
