/** 앱 전체에서 쓰는 고정 값 모음 */

export const DEPARTMENTS = [
  '기계공학부',
  '메카트로닉스공학부',
  '전기·전자·통신공학부',
  '컴퓨터공학부',
  '디자인·건축공학부',
  '에너지신소재화학공학부',
  '산업경영학부',
  '고용서비스정책학과',
]

export const STATUSES = ['재학', '휴학', '졸업', '제적', '중퇴']

export const GRADES = ['A+', 'A0', 'B+', 'B0', 'C+', 'C0', 'D+', 'D0', 'F']

/** 성적 → 평점 (4.5 만점) */
export const GRADE_POINTS = {
  'A+': 4.5,
  A0: 4.0,
  'B+': 3.5,
  B0: 3.0,
  'C+': 2.5,
  C0: 2.0,
  'D+': 1.5,
  D0: 1.0,
  F: 0,
}

/** 한 학기 최대 신청 학점 */
export const MAX_CREDITS = 25

/** 승인 요청 상태 → 화면 표시 */
export const APPROVAL_STATUS_LABELS = {
  PENDING: '승인 대기',
  APPROVED: '승인',
  REJECTED: '거절',
}

/** 학년 선택지 */
export const YEARS = [1, 2, 3, 4]

/** 과목 학점 선택지 */
export const CREDIT_OPTIONS = [1, 2, 3, 4]
