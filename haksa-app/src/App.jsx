import { useEffect, useState } from 'react'
import { StoreProvider, useStore } from './store.jsx'
import PasswordModal from './components/PasswordModal.jsx'
import StudentPhoto from './components/StudentPhoto.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Students from './pages/Students.jsx'
import Courses from './pages/Courses.jsx'
import Enrollment from './pages/Enrollment.jsx'
import Approvals from './pages/Approvals.jsx'
import Timetable from './pages/Timetable.jsx'
import Grades from './pages/Grades.jsx'
import MyGrades from './pages/MyGrades.jsx'

// 왼쪽 메뉴 목록. Page 는 메뉴를 눌렀을 때 보여 줄 화면 컴포넌트
const ADMIN_MENUS = [
  { key: 'dashboard', label: '대시보드', icon: '📊', Page: Dashboard },
  { key: 'students', label: '학생 관리', icon: '🎓', Page: Students },
  { key: 'courses', label: '과목 관리', icon: '📚', Page: Courses },
  { key: 'enroll', label: '수강 신청', icon: '📝', Page: Enrollment },
  { key: 'approvals', label: '승인 요청', icon: '✅', Page: Approvals },
  { key: 'timetable', label: '시간표', icon: '🗓️', Page: Timetable },
  { key: 'grades', label: '성적 관리', icon: '🏅', Page: Grades },
]

const STUDENT_MENUS = [
  { key: 'timetable', label: '내 시간표', icon: '🗓️', Page: Timetable },
  { key: 'enroll', label: '수강 신청', icon: '📝', Page: Enrollment },
  { key: 'mygrades', label: '내 성적', icon: '🏅', Page: MyGrades },
]

const RESET_CONFIRM_MESSAGE = '모든 데이터를 초기 예시 데이터로 되돌릴까요? (학생 계정도 다시 만들어집니다)'

/** 로그인한 뒤의 화면: 왼쪽 사이드바 + 오른쪽 본문 */
function MainLayout() {
  const { me, isAdmin, logout, dispatch, state } = useStore()
  const menus = isAdmin ? ADMIN_MENUS : STUDENT_MENUS
  const [pageKey, setPageKey] = useState(menus[0].key)
  const [isPasswordOpen, setIsPasswordOpen] = useState(false)

  // 다른 계정으로 다시 로그인하면 첫 메뉴로 돌아간다.
  useEffect(() => {
    const firstMenu = isAdmin ? ADMIN_MENUS[0] : STUDENT_MENUS[0]
    setPageKey(firstMenu.key)
  }, [me?.username, isAdmin])

  const currentMenu = menus.find((menu) => menu.key === pageKey) ?? menus[0]
  // 관리자 메뉴의 '승인 요청' 옆에 처리할 요청 수를 보여 준다.
  const pendingApprovalCount = state.approvalRequests.filter((request) => request.status === 'PENDING').length

  const resetData = () => {
    if (window.confirm(RESET_CONFIRM_MESSAGE)) dispatch({ type: 'reset' })
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="app-logo small-logo">한표</span>
          <small>한국기술교육대학교 학사관리</small>
        </div>

        <div className="userbox">
          {!isAdmin && <StudentPhoto studentNo={me.studentNo} name={me.name} size={56} />}
          <div className="user-name">{me.name}</div>
          <div className="user-meta">{isAdmin ? '관리자' : `학생 · ${me.username}`}</div>
          <div className="user-actions">
            <button className="link" onClick={() => setIsPasswordOpen(true)}>비밀번호 변경</button>
            <button className="link" onClick={logout}>로그아웃</button>
          </div>
        </div>

        <nav>
          {menus.map((menu) => (
            <button
              key={menu.key}
              className={menu.key === currentMenu.key ? 'nav active' : 'nav'}
              onClick={() => setPageKey(menu.key)}
            >
              <span>{menu.icon}</span> {menu.label}
              {menu.key === 'approvals' && pendingApprovalCount > 0 && (
                <span className="nav-badge">{pendingApprovalCount}</span>
              )}
            </button>
          ))}
        </nav>

        {isAdmin && (
          <button className="btn ghost small reset" onClick={resetData}>데이터 초기화</button>
        )}
      </aside>

      <main className="content">
        <h1>{currentMenu.label}</h1>
        <PageContent Page={currentMenu.Page} goTo={setPageKey} />
      </main>

      {isPasswordOpen && <PasswordModal onClose={() => setIsPasswordOpen(false)} />}
    </div>
  )
}

/** 데이터를 불러오는 중이면 안내, 실패했으면 오류, 성공했으면 화면을 보여 준다. */
function PageContent({ Page, goTo }) {
  const { status, reload } = useStore()

  if (status.loading) {
    return <p className="muted">데이터를 불러오는 중…</p>
  }

  if (status.error) {
    return (
      <div className="card">
        <div className="alert error">서버에 연결할 수 없습니다: {status.error}</div>
        <p className="muted">스프링 부트 백엔드(포트 8090)가 실행 중인지 확인하세요.</p>
        <button className="btn primary" onClick={() => reload()}>다시 시도</button>
      </div>
    )
  }

  return <Page goTo={goTo} />
}

/** 로그인 여부에 따라 로그인 화면 또는 메인 화면을 보여 준다. */
function LoginGate() {
  const { me } = useStore()

  // 아직 로그인 상태를 확인하는 중
  if (me === undefined) {
    return <div className="login-page"><p className="muted">확인 중…</p></div>
  }

  return me ? <MainLayout /> : <Login />
}

export default function App() {
  return (
    <StoreProvider>
      <LoginGate />
    </StoreProvider>
  )
}
