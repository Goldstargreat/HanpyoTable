/** 수강·성적 계산 함수 */

import { GRADE_POINTS } from '../constants.js'

export function findCourse(courses, courseId) {
  return courses.find((course) => course.id === courseId)
}

/**
 * 수강 기록에 과목 정보를 붙여서 돌려준다.
 * 결과: [{ enrollment, course }] (과목이 지워져서 찾을 수 없는 기록은 뺀다)
 */
export function withCourses(enrollments, courses) {
  const rows = []
  for (const enrollment of enrollments) {
    const course = findCourse(courses, enrollment.courseId)
    if (course) rows.push({ enrollment, course })
  }
  return rows
}

/** [{ course }] 목록의 학점 합계 */
export function sumCredits(rows) {
  let total = 0
  for (const row of rows) {
    total += Number(row.course.credits)
  }
  return total
}

/** 성적이 입력된 과목만으로 평점(GPA)을 계산한다. 성적이 하나도 없으면 null */
export function calcGpa(enrollments, courses) {
  let totalCredits = 0
  let totalPoints = 0

  for (const { enrollment, course } of withCourses(enrollments, courses)) {
    if (!enrollment.grade) continue
    const credits = Number(course.credits)
    totalCredits += credits
    totalPoints += GRADE_POINTS[enrollment.grade] * credits
  }

  return totalCredits > 0 ? totalPoints / totalCredits : null
}
