import { onlyDigits } from '../utils/format.js'

/**
 * 생년월일 6자리 - 주민등록번호 뒷자리 첫 글자 입력칸.
 * 화면 모양: [050315] - [3] ●●●●●●
 * 값이 바뀌면 onChange(birth, genderCode) 를 호출한다.
 */
export default function BirthGenderInput({ birth, genderCode, onChange }) {
  const changeBirth = (event) => {
    onChange(onlyDigits(event.target.value, 6), genderCode)
  }

  const changeGenderCode = (event) => {
    // 1~8 만 허용하고, 가장 마지막에 입력한 한 글자만 남긴다.
    const lastDigit = event.target.value.replace(/[^1-8]/g, '').slice(-1)
    onChange(birth, lastDigit)
  }

  return (
    <label>생년월일 / 성별
      <div className="rrn">
        <input
          value={birth}
          inputMode="numeric"
          placeholder="생년월일 6자리 (예: 050315)"
          autoComplete="off"
          onChange={changeBirth}
        />
        <span>-</span>
        <input
          className="gender"
          value={genderCode}
          inputMode="numeric"
          placeholder="●"
          aria-label="주민등록번호 뒷자리 첫 글자"
          autoComplete="off"
          onChange={changeGenderCode}
        />
        <span className="dots">●●●●●●</span>
      </div>
      <span className="hint">주민등록번호 뒷자리는 첫 글자만 입력합니다.</span>
    </label>
  )
}
