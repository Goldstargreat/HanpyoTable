/** 입력값 검사 함수와 안내 문구 */

import { onlyDigits } from './format.js'

export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,50}$/
export const PASSWORD_MESSAGE = '비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력하세요.'

export const USERNAME_RULE = /^[a-z][a-z0-9_]{3,19}$/
export const USERNAME_MESSAGE = '아이디는 영문 소문자로 시작하는 4~20자(소문자·숫자·_)로 입력하세요.'

export const STUDENT_NO_MESSAGE = '학번은 숫자 10자리로 입력하세요.'
export const BIRTH_MESSAGE = '생년월일 또는 주민등록번호 뒷자리 첫 글자가 올바르지 않습니다.'
export const PHONE_NOT_VERIFIED_MESSAGE = '휴대폰 인증을 완료하세요.'

export function isValidStudentNo(studentNo) {
  return /^\d{10}$/.test(studentNo)
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function isValidPhone(phone) {
  return /^01[016789]\d{7,8}$/.test(onlyDigits(phone, 11))
}

/**
 * 생년월일 6자리 + 주민등록번호 뒷자리 첫 글자(1~8)가 실제로 있는 날짜인지 검사한다.
 * 뒷자리가 1, 2, 5, 6 이면 1900년대생, 3, 4, 7, 8 이면 2000년대생이다.
 */
export function isValidBirth(birth, genderCode) {
  if (!/^\d{6}$/.test(birth) || !/^[1-8]$/.test(genderCode)) return false

  const is1900s = ['1', '2', '5', '6'].includes(genderCode)
  const year = (is1900s ? 1900 : 2000) + Number(birth.slice(0, 2))
  const month = Number(birth.slice(2, 4))
  const day = Number(birth.slice(4, 6))

  // 2월 30일처럼 없는 날짜는 Date 가 다음 달로 넘겨 버리므로, 다시 비교해서 확인한다.
  const date = new Date(year, month - 1, day)
  const isRealDate = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  const isNotFuture = date <= new Date()
  return isRealDate && isNotFuture
}
