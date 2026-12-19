import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, setUnauthorizedHandler } from './api.js'

/*
 * 앱 전체가 함께 쓰는 데이터(로그인 사용자, 학생·과목·수강 목록)를 관리한다.
 * 화면에서는 useStore() 로 꺼내 쓴다.
 */

const EMPTY_DATA = { students: [], courses: [], enrollments: [], approvalRequests: [] }

function toStudentBody(student) {
  return {
    studentNo: student.studentNo,
    name: student.name,
    dept: student.dept,
    year: Number(student.year),
    status: student.status,
    email: student.email,
  }
}

function toCourseBody(course) {
  return {
    code: course.code,
    name: course.name,
    professor: course.professor,
    credits: Number(course.credits),
    capacity: Number(course.capacity),
    time: course.time,
  }
}

/** 화면에서 요청한 작업(action)을 알맞은 REST API 호출로 바꾼다. */
function sendAction(action) {
  switch (action.type) {
    case 'saveStudent': {
      const student = action.payload
      if (student.id) return api('PUT', `/students/${student.id}`, toStudentBody(student))
      return api('POST', '/students', toStudentBody(student))
    }
    case 'deleteStudent':
      return api('DELETE', `/students/${action.id}`)

    case 'saveCourse': {
      const course = action.payload
      if (course.id) return api('PUT', `/courses/${course.id}`, toCourseBody(course))
      return api('POST', '/courses', toCourseBody(course))
    }
    case 'deleteCourse':
      return api('DELETE', `/courses/${action.id}`)

    case 'enroll':
      return api('POST', '/enrollments', { studentId: action.studentId, courseId: action.courseId })
    case 'drop':
      return api('DELETE', `/enrollments/${action.id}`)
    case 'setGrade':
      return api('PATCH', `/enrollments/${action.id}/grade`, { grade: action.grade || null })

    case 'requestApproval':
      return api('POST', '/approval-requests', {
        studentId: action.studentId,
        courseId: action.courseId,
        reason: action.reason,
      })
    case 'cancelApproval':
      return api('DELETE', `/approval-requests/${action.id}`)
    case 'approve':
      return api('PATCH', `/approval-requests/${action.id}/approve`, { comment: action.comment || null })
    case 'reject':
      return api('PATCH', `/approval-requests/${action.id}/reject`, { comment: action.comment || null })

    case 'reset':
      return api('POST', '/admin/reset')

    default:
      throw new Error(`알 수 없는 작업: ${action.type}`)
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  // 로그인 사용자 { username, role, name, studentId, studentNo }
  // undefined = 아직 확인 중, null = 로그인 안 됨
  const [me, setMe] = useState(undefined)
  const [data, setData] = useState(EMPTY_DATA)
  const [status, setStatus] = useState({ loading: true, error: null })

  const clearSession = useCallback(() => {
    setMe(null)
    setData(EMPTY_DATA)
  }, [])

  // 어떤 API 든 401(로그인 풀림)이 오면 로그인 화면으로 돌아가게 한다.
  useEffect(() => {
    setUnauthorizedHandler(clearSession)
  }, [clearSession])

  /** 서버에서 학생·과목·수강 목록과 승인 요청을 모두 다시 불러온다. */
  const reload = useCallback(async (user = me) => {
    if (!user) return
    setStatus((prev) => ({ loading: prev.loading, error: null }))
    try {
      // 학생 목록은 관리자만 볼 수 있다.
      const isAdmin = user.role === 'ADMIN'
      const [students, courses, enrollments, approvalRequests] = await Promise.all([
        isAdmin ? api('GET', '/students') : [],
        api('GET', '/courses'),
        api('GET', '/enrollments'),
        api('GET', '/approval-requests'),
      ])
      setData({ students, courses, enrollments, approvalRequests })
      setStatus({ loading: false, error: null })
    } catch (error) {
      setStatus({ loading: false, error: error.message })
    }
  }, [me])

  // 처음 열었을 때 세션(로그인 상태)이 살아 있는지 확인한다.
  useEffect(() => {
    api('GET', '/auth/me')
      .then((user) => {
        setMe(user)
        reload(user)
      })
      .catch((error) => {
        setMe(null)
        if (error.status !== 401) setStatus({ loading: false, error: error.message })
      })
    // 처음 한 번만 실행하면 되므로 의존성을 비워 둔다.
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
   * 작업을 서버에 반영한 뒤 전체 목록을 다시 불러온다.
   * 반환값: { ok, message }
   * silent 가 false 이면 실패했을 때 알림창을 띄운다.
   */
  const dispatch = useCallback(async (action, { silent = false } = {}) => {
    try {
      await sendAction(action)
      await reload()
      return { ok: true }
    } catch (error) {
      if (!silent && error.status !== 401) window.alert(error.message)
      return { ok: false, message: error.message }
    }
  }, [reload])

  const value = {
    me,
    isAdmin: me?.role === 'ADMIN',
    login,
    logout,
    state: data,
    dispatch,
    reload,
    status,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  return useContext(StoreContext)
}
