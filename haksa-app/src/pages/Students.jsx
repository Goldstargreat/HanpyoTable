import { useState } from 'react'
import Modal from '../components/Modal.jsx'
import StudentPhoto from '../components/StudentPhoto.jsx'
import { DEPARTMENTS, STATUSES, YEARS } from '../constants.js'
import { useStore } from '../store.jsx'
import { calcGpa, sumCredits, withCourses } from '../utils/academic.js'
import { formatGpa, onlyDigits } from '../utils/format.js'
import { STUDENT_NO_MESSAGE, isValidEmail, isValidStudentNo } from '../utils/validation.js'

const EMPTY_STUDENT = { studentNo: '', name: '', dept: DEPARTMENTS[0], year: 1, status: '재학', email: '' }

/** 관리자: 학생 목록 / 등록 / 수정 / 삭제 */
export default function Students() {
  const { state, dispatch } = useStore()
  const { students, courses, enrollments } = state
  const [keyword, setKeyword] = useState('')
  const [deptFilter, setDeptFilter] = useState('') // '' 이면 전체 학과
  const [editingStudent, setEditingStudent] = useState(null) // 등록·수정 창에 띄울 학생
  const [detailStudent, setDetailStudent] = useState(null) // 상세 창에 띄울 학생

  const filteredStudents = students
    .filter((student) => {
      const matchesDept = !deptFilter || student.dept === deptFilter
      const matchesKeyword = student.name.includes(keyword) || student.studentNo.includes(keyword)
      return matchesDept && matchesKeyword
    })
    .sort((a, b) => a.studentNo.localeCompare(b.studentNo))

  const removeStudent = (student) => {
    if (window.confirm(`${student.name} 학생을 삭제할까요? 수강 기록도 함께 삭제됩니다.`)) {
      dispatch({ type: 'deleteStudent', id: student.id })
    }
  }

  const saveStudent = async (student) => {
    const result = await dispatch({ type: 'saveStudent', payload: student }, { silent: true })
    if (result.ok) setEditingStudent(null)
    return result
  }

  return (
    <section className="card">
      <div className="toolbar">
        <input placeholder="이름 또는 학번 검색" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <select value={deptFilter} onChange={(event) => setDeptFilter(event.target.value)}>
          <option value="">전체 학과</option>
          {DEPARTMENTS.map((dept) => <option key={dept}>{dept}</option>)}
        </select>
        <div className="spacer" />
        <button className="btn primary" onClick={() => setEditingStudent(EMPTY_STUDENT)}>+ 학생 등록</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>학번</th><th>이름</th><th>학과</th><th>학년</th><th>상태</th>
            <th className="num">수강</th><th className="num">평점</th><th />
          </tr>
        </thead>
        <tbody>
          {filteredStudents.map((student) => {
            const myEnrollments = enrollments.filter((enrollment) => enrollment.studentId === student.id)
            return (
              <tr key={student.id} className="clickable" onClick={() => setDetailStudent(student)}>
                <td>{student.studentNo}</td>
                <td>
                  <span className="name-with-photo">
                    <StudentPhoto studentNo={student.studentNo} name={student.name} size={28} />
                    <b>{student.name}</b>
                  </span>
                </td>
                <td>{student.dept}</td>
                <td>{student.year}학년</td>
                <td><span className={`badge st-${student.status}`}>{student.status}</span></td>
                <td className="num">{myEnrollments.length}</td>
                <td className="num">{formatGpa(calcGpa(myEnrollments, courses))}</td>
                {/* 버튼을 눌렀을 때 줄 클릭(상세 보기)까지 실행되지 않게 막는다. */}
                <td className="actions" onClick={(event) => event.stopPropagation()}>
                  <button className="btn small" onClick={() => setEditingStudent(student)}>수정</button>
                  <button className="btn small danger" onClick={() => removeStudent(student)}>삭제</button>
                </td>
              </tr>
            )
          })}
          {filteredStudents.length === 0 && (
            <tr><td colSpan={8} className="empty">검색 결과가 없습니다.</td></tr>
          )}
        </tbody>
      </table>

      {editingStudent && (
        <StudentForm
          initial={editingStudent}
          students={students}
          onClose={() => setEditingStudent(null)}
          onSave={saveStudent}
        />
      )}
      {detailStudent && <StudentDetail student={detailStudent} onClose={() => setDetailStudent(null)} />}
    </section>
  )
}

/** 학생 등록·수정 창 */
function StudentForm({ initial, students, onClose, onSave }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const isEditMode = Boolean(form.id)

  const setField = (field, value) => setForm({ ...form, [field]: value })
  const updateField = (field) => (event) => setField(field, event.target.value)

  const validate = (email) => {
    if (!isValidStudentNo(form.studentNo)) return STUDENT_NO_MESSAGE
    if (!form.name.trim()) return '이름을 입력하세요.'
    if (!email) return '이메일을 입력하세요.'
    if (!isValidEmail(email)) return '이메일 형식이 올바르지 않습니다.'
    const isDuplicate = students.some((student) => student.studentNo === form.studentNo && student.id !== form.id)
    if (isDuplicate) return '이미 존재하는 학번입니다.'
    return ''
  }

  const submit = async (event) => {
    event.preventDefault()
    const email = (form.email ?? '').trim()
    const message = validate(email)
    if (message) {
      setError(message)
      return
    }
    const result = await onSave({ ...form, name: form.name.trim(), email, year: Number(form.year) })
    if (!result.ok) setError(result.message)
  }

  return (
    <Modal title={isEditMode ? '학생 정보 수정' : '학생 등록'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <label>학번 *
          <input
            value={form.studentNo}
            inputMode="numeric"
            placeholder="2501110205"
            onChange={(event) => setField('studentNo', onlyDigits(event.target.value, 10))}
          />
        </label>
        <label>이름 *
          <input value={form.name} onChange={updateField('name')} />
        </label>
        <label>학과
          <select value={form.dept} onChange={updateField('dept')}>
            {DEPARTMENTS.map((dept) => <option key={dept}>{dept}</option>)}
          </select>
        </label>
        <label>학년
          <select value={form.year} onChange={updateField('year')}>
            {YEARS.map((year) => <option key={year} value={year}>{year}학년</option>)}
          </select>
        </label>
        <label>학적 상태
          <select value={form.status} onChange={updateField('status')}>
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label>이메일 *
          <input type="email" value={form.email ?? ''} onChange={updateField('email')} placeholder="name@koreatech.ac.kr" />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>취소</button>
          <button className="btn primary">저장</button>
        </div>
      </form>
    </Modal>
  )
}

/** 학생 상세 창: 사진, 기본 정보, 수강 과목과 성적 */
function StudentDetail({ student, onClose }) {
  const { state } = useStore()
  const myEnrollments = state.enrollments.filter((enrollment) => enrollment.studentId === student.id)
  const rows = withCourses(myEnrollments, state.courses)

  return (
    <Modal title={`${student.name} (${student.studentNo})`} onClose={onClose}>
      <div className="detail-profile">
        <StudentPhoto studentNo={student.studentNo} name={student.name} size={88} />
        <p className="muted">
          {student.dept} · {student.year}학년 · {student.status} · {student.email || '이메일 없음'}
        </p>
      </div>
      <div className="detail-stats">
        <div><span>수강 과목</span><b>{rows.length}</b></div>
        <div><span>신청 학점</span><b>{sumCredits(rows)}</b></div>
        <div><span>평점</span><b>{formatGpa(calcGpa(myEnrollments, state.courses))}</b></div>
      </div>
      <table>
        <thead>
          <tr><th>과목코드</th><th>과목명</th><th className="num">학점</th><th>성적</th></tr>
        </thead>
        <tbody>
          {rows.map(({ enrollment, course }) => (
            <tr key={enrollment.id}>
              <td>{course.code}</td>
              <td>{course.name}</td>
              <td className="num">{course.credits}</td>
              <td>{enrollment.grade ?? <span className="muted">미입력</span>}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="empty">수강 내역이 없습니다.</td></tr>}
        </tbody>
      </table>
    </Modal>
  )
}
