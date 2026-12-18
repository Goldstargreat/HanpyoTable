import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './store.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Students from './pages/Students.jsx'
import Courses from './pages/Courses.jsx'
import Enrollment from './pages/Enrollment.jsx'
import Timetable from './pages/Timetable.jsx'
import Grades from './pages/Grades.jsx'
import MyGrades from './pages/MyGrades.jsx'
import PasswordModal from './components/PasswordModal.jsx'
import StudentPhoto from './components/StudentPhoto.jsx'

const ADMIN_MENUS = [
  { key: 'dashboard', label: '대시보드', icon: '📊', Comp: Dashboard },
  { key: 'students', label: '학생 관리', icon: '🎓', Comp: Students },
  { key: 'courses', label: '과목 관리', icon: '📚', Comp: Courses },
  { key: 'enroll', label: '수강 신청', icon: '📝', Comp: Enrollment },
  { key: 'timetable', label: '시간표', icon: '🗓️', Comp: Timetable },
  { key: 'grades', label: '성적 관리', icon: '🏅', Comp: Grades },
]

const STUDENT_MENUS = [
  { key: 'timetable', label: '내 시간표', icon: '🗓️', Comp: Timetable },
  { key: 'enroll', label: '수강 신청', icon: '📝', Comp: Enrollment },
  { key: 'mygrades', label: '내 성적', icon: '🏅', Comp: MyGrades },
]

function Shell() {
  const { me, isAdmin, logout, dispatch, status, reload } = useStore()
  const menus = isAdmin ? ADMIN_MENUS : STUDENT_MENUS
  const [page, setPage] = useState(menus[0].key)
  const [pwOpen, setPwOpen] = useState(false)

  // 다른 권한으로 다시 로그인하면 첫 메뉴로
  useEffect(() => { setPage(menus[0].key) }, [me?.username]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = menus.find((m) => m.key === page) ?? menus[0]
  const { Comp, label } = current

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand"><span className="app-logo small-logo">한표</span><small>한국기술교육대학교 학사관리</small></div>
        <div className="userbox">
          {!isAdmin && <StudentPhoto studentNo={me.username} name={me.name} size={56} />}
          <div className="user-name">{me.name}</div>
          <div className="user-meta">{isAdmin ? '관리자' : `학생 · ${me.username}`}</div>
          <div className="user-actions">
            <button className="link" onClick={() => setPwOpen(true)}>비밀번호 변경</button>
            <button className="link" onClick={logout}>로그아웃</button>
          </div>
        </div>
        <nav>
          {menus.map((m) => (
            <button key={m.key} className={current.key === m.key ? 'nav active' : 'nav'} onClick={() => setPage(m.key)}>
              <span>{m.icon}</span> {m.label}
            </button>
          ))}
        </nav>
        {isAdmin && (
          <button
            className="btn ghost small reset"
            onClick={() => window.confirm('모든 데이터를 초기 예시 데이터로 되돌릴까요? (학생 계정도 다시 만들어집니다)') && dispatch({ type: 'reset' })}
          >
            데이터 초기화
          </button>
        )}
      </aside>
      <main className="content">
        <h1>{label}</h1>
        {status.loading ? (
          <p className="muted">데이터를 불러오는 중…</p>
        ) : status.error ? (
          <div className="card">
            <div className="alert error">서버에 연결할 수 없습니다: {status.error}</div>
            <p className="muted">스프링 부트 백엔드(포트 8090)가 실행 중인지 확인하세요.</p>
            <button className="btn primary" onClick={() => reload()}>다시 시도</button>
          </div>
        ) : (
          <Comp goTo={setPage} />
        )}
      </main>
      {pwOpen && <PasswordModal onClose={() => setPwOpen(false)} />}
    </div>
  )
}

function Gate() {
  const { me } = useStore()
  if (me === undefined) return <div className="login-page"><p className="muted">확인 중…</p></div>
  return me ? <Shell /> : <Login />
}

export default function App() {
  return (
    <StoreProvider>
      <Gate />
    </StoreProvider>
  )
}
