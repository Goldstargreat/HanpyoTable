/**
 * '한표' 시연 영상 녹화: 차가을 학생 예시
 *   관리자 학생 등록 → 회원가입(문자 인증) → 로그인 → 수강 신청 → 시간표 → 내 성적
 *   → 관리자 성적 입력 → 학생이 성적·평점 확인
 *
 * 준비: 백엔드(8090)·프론트(3000) 실행, 백엔드는 개발 문자 모드(haksa.sms.provider=log)
 * 실행: node demo/record-demo.js   (환경변수 PW_DIR = playwright 가 설치된 폴더)
 * 결과: demo/hanpyo-demo.webm  (mp4 변환은 make-mp4 단계에서)
 *
 * 아래 값은 모두 시연용 가짜 정보입니다 (개발용 로컬 DB에만 저장).
 */
const path = require('path')
const fs = require('fs')
const req = (m) => require(path.join(process.env.PW_DIR, 'node_modules', m))
const { chromium } = req('playwright')

const APP = 'http://localhost:3000'
const OUTBOX = path.join(__dirname, '..', 'haksa-backend', 'build', 'dev-sms-outbox.txt')
const OUT_DIR = __dirname

const ADMIN = { username: process.env.HAKSA_ADMIN_USERNAME || 'admin', password: process.env.HAKSA_ADMIN_PASSWORD || 'admin1234' }
const GAEUL = {
  studentNo: '2501110312', name: '차가을', dept: '전기·전자·통신공학부', year: '1', email: 'gaeul@koreatech.ac.kr',
  username: 'gaeul', password: 'gaeul2025', birth: '060812', genderCode: '4', phone: '01020251214',
}
const COURSES = ['회로이론', '기초회로실험', '전자회로', '디지털논리회로', '전자기학', '신호및시스템', '선형대수', '대학글쓰기']
const GRADES = { 회로이론: 'A+', 기초회로실험: 'A0', 전자회로: 'B0', 디지털논리회로: 'A0', 전자기학: 'B+', 신호및시스템: 'A0', 선형대수: 'B+', 대학글쓰기: 'A+' }

// 같은 학부 2·3·4학년 예시 학생 (README의 개발 DB 시험 계정)
const SENIORS = [
  { year: 2, name: '윤서준', username: 'seojun', password: 'seojun2024' },
  { year: 3, name: '한지우', username: 'jiwoo', password: 'jiwoo2023' },
  { year: 4, name: '오민재', username: 'minjae', password: 'minjae2022' },
]

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

/** 화면 아래 자막 */
async function caption(page, text, ms = 1800) {
  await page.evaluate((t) => {
    let el = document.getElementById('__demo_caption')
    if (!el) {
      el = document.createElement('div')
      el.id = '__demo_caption'
      Object.assign(el.style, {
        position: 'fixed', left: '50%', bottom: '28px', transform: 'translateX(-50%)', zIndex: 99999,
        background: 'rgba(17,24,39,.88)', color: '#fff', padding: '12px 26px', borderRadius: '999px',
        font: '600 20px "Malgun Gothic", sans-serif', boxShadow: '0 8px 24px rgba(0,0,0,.25)', pointerEvents: 'none',
        transition: 'opacity .25s',
      })
      document.body.appendChild(el)
    }
    el.textContent = t
    el.style.opacity = t ? '1' : '0'
  }, text)
  await pause(ms)
}

/** 휴대폰 문자 도착 알림 (개발 문자함 파일에서 읽은 인증번호를 화면에 보여줌) */
async function smsToast(page, message) {
  await page.evaluate((m) => {
    const el = document.createElement('div')
    el.id = '__demo_sms'
    el.innerHTML = '<div style="font-size:13px;opacity:.7;margin-bottom:4px">📱 문자 메시지 · 지금</div>' + m.replace(/</g, '&lt;')
    Object.assign(el.style, {
      position: 'fixed', right: '24px', top: '24px', zIndex: 99999, width: '300px', background: '#fff', color: '#111827',
      padding: '14px 16px', borderRadius: '14px', font: '15px "Malgun Gothic", sans-serif', lineHeight: '1.45',
      boxShadow: '0 12px 32px rgba(0,0,0,.25)', borderLeft: '5px solid #2563eb',
    })
    document.body.appendChild(el)
  }, message)
}

async function hideSms(page) {
  await page.evaluate(() => document.getElementById('__demo_sms')?.remove())
}

async function type(locator, text, delay = 70) {
  await locator.click()
  await locator.pressSequentially(text, { delay })
}

/** 발송 요청 이후 새로 들어온 문자 기다리기 */
async function waitSms(sinceLines) {
  for (let i = 0; i < 50; i++) {
    const lines = fs.existsSync(OUTBOX) ? fs.readFileSync(OUTBOX, 'utf8').trim().split(/\r?\n/).filter(Boolean) : []
    const fresh = lines.slice(sinceLines).filter((l) => l.includes(GAEUL.phone))
    if (fresh.length) return fresh[fresh.length - 1].split('\t')[2]
    await pause(200)
  }
  throw new Error('개발 문자함에서 인증번호를 찾지 못했습니다: ' + OUTBOX)
}

const lineCount = () => (fs.existsSync(OUTBOX) ? fs.readFileSync(OUTBOX, 'utf8').trim().split(/\r?\n/).filter(Boolean).length : 0)

async function login(page, username, password) {
  const form = page.locator('form')
  await type(form.locator('input').nth(0), username)
  await type(form.locator('input[type=password]'), password, 40)
  await page.getByRole('button', { name: '로그인', exact: true }).click()
}

async function logout(page) {
  await page.getByRole('button', { name: '로그아웃' }).click()
  await page.getByRole('button', { name: '회원가입' }).waitFor()
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }, locale: 'ko-KR',
    recordVideo: { dir: OUT_DIR, size: { width: 1280, height: 800 } },
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)

  let failed = null
  try {
    // ===== 0. 시작 =====
    await page.goto(APP)
    await page.getByRole('button', { name: '회원가입' }).waitFor()
    await caption(page, '한표 — 한국기술교육대학교 학사관리', 2500)

    // ===== 1. 관리자: 학생 등록 =====
    await caption(page, '① 학사 담당자가 신입생 차가을 학생을 등록합니다', 1500)
    await login(page, ADMIN.username, ADMIN.password)
    await page.getByRole('button', { name: /학생 관리/ }).click()
    await pause(1000)
    await page.getByRole('button', { name: '+ 학생 등록' }).click()
    const modal = page.locator('.modal')
    await type(modal.getByPlaceholder('2501110205'), GAEUL.studentNo)
    await type(modal.getByLabel('이름 *'), GAEUL.name)
    await modal.getByLabel('학과').selectOption(GAEUL.dept)
    await modal.getByLabel('학년').selectOption(GAEUL.year)
    await type(modal.getByPlaceholder('name@koreatech.ac.kr'), GAEUL.email, 40)
    await pause(600)
    await modal.getByRole('button', { name: '저장' }).click()
    await page.getByRole('cell', { name: GAEUL.name }).waitFor()
    await page.getByRole('row', { name: new RegExp(GAEUL.studentNo) }).scrollIntoViewIfNeeded()
    await caption(page, '학적 등록 완료 — 계정은 학생이 직접 만듭니다', 2200)
    await logout(page)

    // ===== 2. 회원가입 + 문자 인증 =====
    await caption(page, '② 차가을 학생이 회원가입을 합니다', 1500)
    await page.getByRole('button', { name: '회원가입' }).click()
    await type(page.getByPlaceholder('영문 소문자 시작 4~20자'), GAEUL.username)
    await page.getByRole('button', { name: '중복 확인' }).click()
    await pause(700)
    await type(page.getByPlaceholder('영문+숫자 8자 이상'), GAEUL.password, 40)
    await type(page.getByLabel('비밀번호 확인'), GAEUL.password, 40)
    await type(page.getByLabel('이름'), GAEUL.name)
    await type(page.getByPlaceholder('2501110205'), GAEUL.studentNo)
    await caption(page, '주민등록번호 전체 대신 생년월일과 뒷자리 첫 글자만 받습니다', 600)
    await type(page.getByPlaceholder('생년월일 6자리 (예: 050315)'), GAEUL.birth)
    await type(page.getByLabel('주민등록번호 뒷자리 첫 글자'), GAEUL.genderCode)
    await pause(1200)

    await caption(page, '휴대폰 문자 인증', 400)
    await type(page.getByPlaceholder('010-1234-5678'), GAEUL.phone)
    const before = lineCount()
    await page.getByRole('button', { name: '인증번호 받기' }).click()
    const sms = await waitSms(before)
    await pause(800)
    await smsToast(page, sms)
    await caption(page, '문자로 받은 6자리 인증번호 (3분 안에 입력, 5회 틀리면 무효)', 1800)
    const code = sms.match(/\[(\d{6})]/)[1]
    await type(page.getByPlaceholder('인증번호 6자리'), code, 120)
    await page.getByRole('button', { name: '확인', exact: true }).click()
    await page.getByText('✓ 휴대폰 인증 완료').waitFor()
    await hideSms(page)
    await pause(800)

    await page.locator('.consent').scrollIntoViewIfNeeded()
    await page.locator('.consent input[type=checkbox]').check()
    await caption(page, '개인정보 수집·이용 동의', 1200)
    await page.getByRole('button', { name: '가입하기' }).click()
    await page.getByRole('button', { name: '로그인', exact: true }).waitFor()
    await caption(page, '가입 완료!', 1500)

    // ===== 3. 로그인 → 수강 신청 =====
    await caption(page, '③ 가입한 아이디로 로그인', 800)
    await login(page, GAEUL.username, GAEUL.password)
    await page.getByRole('button', { name: /내 시간표/ }).waitFor()
    await caption(page, '아직 신청한 과목이 없습니다', 1800)

    await page.getByRole('button', { name: /수강 신청/ }).first().click()
    await pause(800)
    await caption(page, '④ 수강 신청 — 전자 전공 과목 위주로 21학점 (최대 학점)', 1500)
    for (const name of COURSES) {
      const row = page.getByRole('row', { name: new RegExp('^' + name + '\\s*[A-Z]{3}\\d{3}') })
      await row.scrollIntoViewIfNeeded()
      await row.getByRole('button', { name: '신청' }).click()
      await row.getByRole('button', { name: '신청 취소' }).waitFor()
      await pause(700)
    }
    await caption(page, '오른쪽 시간표 미리보기에 바로 반영됩니다', 1800)

    // ===== 4. 시간표 · 성적 =====
    await page.getByRole('button', { name: /내 시간표/ }).click()
    await caption(page, '⑤ 내 시간표 — 교시 단위 (1교시 09:00, 수업 50분 + 쉬는 시간 10분)', 3500)
    await page.getByRole('button', { name: /내 성적/ }).click()
    await caption(page, '⑥ 내 성적 — 아직 성적이 입력되지 않았습니다', 2500)
    await logout(page)

    // ===== 5. 관리자: 성적 입력 =====
    await caption(page, '⑦ 학기 말, 학사 담당자가 성적을 입력합니다', 1200)
    await login(page, ADMIN.username, ADMIN.password)
    await page.getByRole('button', { name: /성적 관리/ }).click()
    await pause(1000)
    const courseSelect = page.locator('.toolbar select')
    for (const [name, grade] of Object.entries(GRADES)) {
      const value = await courseSelect.locator('option', { hasText: new RegExp(' ' + name + ' \\(') }).getAttribute('value')
      await courseSelect.selectOption(value)
      await caption(page, name + ' — 차가을 ' + grade, 900)
      const row = page.getByRole('row', { name: new RegExp(GAEUL.name) })
      await row.locator('select').selectOption(grade)
      await row.locator('select', { hasText: grade }).waitFor()
      await pause(1300)
    }
    await caption(page, '입력한 성적은 바로 저장되고 성적 분포에 반영됩니다', 2000)
    await logout(page)

    // ===== 6. 학생: 성적 확인 =====
    await caption(page, '⑧ 차가을 학생이 다시 로그인해 성적을 확인합니다', 800)
    await login(page, GAEUL.username, GAEUL.password)
    await page.getByRole('button', { name: /내 성적/ }).click()
    await caption(page, '과목별 성적과 평점(4.5 만점)이 자동으로 계산됩니다', 3500)
    await logout(page)

    // ===== 7. 같은 학부 2·3·4학년 =====
    await caption(page, '⑨ 같은 전기·전자·통신공학부 선배들 — 학년마다 듣는 전공이 달라집니다', 1500)
    for (const s of SENIORS) {
      await login(page, s.username, s.password)
      await page.getByRole('button', { name: /내 시간표/ }).click()
      await caption(page, s.year + '학년 ' + s.name + ' — 시간표', 2800)
      await page.getByRole('button', { name: /내 성적/ }).click()
      await caption(page, s.year + '학년 ' + s.name + ' — 성적', 2300)
      await logout(page)
    }

    await caption(page, '한표 — 한국기술교육대학교 학사관리', 2500)
  } catch (e) {
    failed = e
    await page.screenshot({ path: path.join(OUT_DIR, 'error.png') }).catch(() => {})
  } finally {
    const video = page.video()
    await context.close() // 이때 영상 파일이 마무리됨
    if (video) {
      const target = path.join(OUT_DIR, 'hanpyo-demo.webm')
      fs.copyFileSync(await video.path(), target)
      fs.unlinkSync(await video.path())
      console.log('saved', target)
    }
    await browser.close()
  }
  if (failed) throw failed
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
