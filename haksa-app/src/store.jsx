import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export const DEPARTMENTS = ['기계공학부', '메카트로닉스공학부', '전기·전자·통신공학부', '컴퓨터공학부', '디자인·건축공학부', '에너지신소재화학공학부', '산업경영학부', '고용서비스정책학과']
export const STATUSES = ['재학', '휴학', '졸업', '제적', '중퇴']
export const GRADES = ['A+', 'A0', 'B+', 'B0', 'C+', 'C0', 'D+', 'D0', 'F']
export const GRADE_POINTS = { 'A+': 4.5, A0: 4.0, 'B+': 3.5, B0: 3.0, 'C+': 2.5, C0: 2.0, 'D+': 1.5, D0: 1.0, F: 0 }
export const MAX_CREDITS = 25

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** 로그인이 풀렸을 때(401) 호출할 함수. StoreProvider 가 등록한다. */
let onUnauthorized = () => {}

/** 스프링 부트 API 호출. 개발 중에는 package.json 의 proxy 로 8090 포트에 전달되고, 세션 쿠키로 로그인 상태를 유지한다. */
export async function api(method, url, body) {
  const res = await fetch(`/api${url}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    if (res.status === 401 && url !== '/auth/login' && url !== '/auth/me') onUnauthorized()
    throw new ApiError(res.status, data?.message || `서버 오류가 발생했습니다. (${res.status})`)
  }
  // 201·204 처럼 본문이 없는 성공 응답도 있으므로 빈 본문은 null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

const toStudentBody = ({ studentNo, name, dept, year, status, email }) => ({ studentNo, name, dept, year: Number(year), status, email })
const toCourseBody = ({ code, name, professor, credits, capacity, time }) => ({ code, name, professor, credits: Number(credits), capacity: Number(capacity), time })

/** 화면의 액션을 REST 호출로 변환 */
function request(action) {
  switch (action.type) {
    case 'saveStudent': {
      const s = action.payload
      return s.id ? api('PUT', `/students/${s.id}`, toStudentBody(s)) : api('POST', '/students', toStudentBody(s))
    }
    case 'deleteStudent':
      return api('DELETE', `/students/${action.id}`)
    case 'saveCourse': {
      const c = action.payload
      return c.id ? api('PUT', `/courses/${c.id}`, toCourseBody(c)) : api('POST', '/courses', toCourseBody(c))
    }
    case 'deleteCourse':
      return api('DELETE', `/courses/${action.id}`)
    case 'enroll':
      return api('POST', '/enrollments', { studentId: action.studentId, courseId: action.courseId })
    case 'drop':
      return api('DELETE', `/enrollments/${action.id}`)
    case 'setGrade':
      return api('PATCH', `/enrollments/${action.id}/grade`, { grade: action.grade || null })
    case 'reset':
      return api('POST', '/admin/reset')
    default:
      throw new Error(`알 수 없는 작업: ${action.type}`)
  }
}

const EMPTY_STATE = { students: [], courses: [], enrollments: [] }
const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  /** 로그인 사용자 { username, role, name, studentId }. undefined = 확인 중, null = 로그인 안 됨 */
  const [me, setMe] = useState(undefined)
  const [state, setState] = useState(EMPTY_STATE)
  const [status, setStatus] = useState({ loading: true, error: null })

  const clearSession = useCallback(() => {
    setMe(null)
    setState(EMPTY_STATE)
  }, [])

  useEffect(() => {
    onUnauthorized = clearSession
  }, [clearSession])

  const reload = useCallback(async (user = me) => {
    if (!user) return
    setStatus((s) => ({ ...s, loading: s.loading, error: null }))
    try {
      const isAdmin = user.role === 'ADMIN'
      const [students, courses, enrollments] = await Promise.all([
        isAdmin ? api('GET', '/students') : Promise.resolve([]),
        api('GET', '/courses'),
        api('GET', '/enrollments'),
      ])
      setState({ students, courses, enrollments })
      setStatus({ loading: false, error: null })
    } catch (e) {
      setStatus({ loading: false, error: e.message })
    }
  }, [me])

  // 처음 열 때 세션이 살아 있는지 확인
  useEffect(() => {
    api('GET', '/auth/me')
      .then((user) => { setMe(user); reload(user) })
      .catch((e) => {
        if (e.status === 401) setMe(null)
        else { setMe(null); setStatus({ loading: false, error: e.message }) }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback(async (username, password) => {
    const user = await api('POST', '/auth/login', { username, password })
    setMe(user)
    setStatus({ loading: true, error: null })
    await reload(user)
    return user
  }, [reload])

  const logout = useCallback(async () => {
    await api('POST', '/auth/logout').catch(() => {})
    clearSession()
  }, [clearSession])

  /**
   * 서버에 반영한 뒤 전체 목록을 다시 불러온다.
   * 반환값: { ok, message }. silent 가 아니면 실패 시 알림창을 띄운다.
   */
  const dispatch = useCallback(async (action, { silent = false } = {}) => {
    try {
      await request(action)
      await reload()
      return { ok: true }
    } catch (e) {
      if (!silent && e.status !== 401) window.alert(e.message)
      return { ok: false, message: e.message }
    }
  }, [reload])

  return (
    <StoreContext.Provider value={{ me, isAdmin: me?.role === 'ADMIN', login, logout, state, dispatch, reload, status }}>
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)

/** 성적이 입력된 과목만으로 평점(GPA) 계산 */
export function calcGpa(enrollments, courses) {
  let credits = 0
  let points = 0
  for (const e of enrollments) {
    if (!e.grade) continue
    const c = courses.find((x) => x.id === e.courseId)
    if (!c) continue
    credits += Number(c.credits)
    points += GRADE_POINTS[e.grade] * Number(c.credits)
  }
  return credits ? points / credits : null
}

export const fmtGpa = (g) => (g == null ? '-' : g.toFixed(2))
