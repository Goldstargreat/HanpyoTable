/**
 * '한표' 시연 영상 녹화: 차가을 학생 예시
 *   관리자 학생 등록 → 회원가입(문자 인증) → 로그인 → 수강 신청 → 시간표 → 내 성적
 *   → 관리자 성적 입력 → 학생이 성적·평점 확인
 *
 * 준비: 백엔드(8090)·프론트(3000) 실행, 백엔드는 개발 문자 모드(haksa.sms.provider=log)
 * 실행: node demo/record-demo.js   (환경변수 PW_DIR = playwright 가 설치된 폴더)
 * 결과: demo/hanpyo-demo.mp4 (화면 + 음성 내레이션)
 *   - 자막마다 Windows 한국어 음성(Microsoft Heami)으로 읽은 내레이션을 넣는다. (demo/narration.js)
 *   - mp4 를 만들려면 ffmpeg 가 필요하다: 환경변수 FFMPEG, 또는 PW_DIR 에 ffmpeg-static 설치
 *     없으면 소리 없는 demo/hanpyo-demo.webm 만 남긴다.
 *
 * 녹화 전에 prepareData() 가 API 로 데이터를 맞춘다.
 *  - 차가을 학생이 있으면 삭제 (영상에서 새로 등록하므로)
 *  - 2·3·4학년 선배 계정이 없으면 회원가입 절차(문자 인증 포함)로 만든다
 *
 * 아래 값은 모두 시연용 가짜 정보입니다 (개발용 로컬 DB에만 저장).
 */
const path = require('path')
const fs = require('fs')
const os = require('os')
const req = (m) => require(path.join(process.env.PW_DIR, 'node_modules', m))
const { chromium } = req('playwright')
const narration = require('./narration.js')

const APP = 'http://localhost:3000'
const OUTBOX = path.join(__dirname, '..', 'haksa-backend', 'build', 'dev-sms-outbox.txt')
const OUT_DIR = __dirname

const ADMIN = { username: process.env.HAKSA_ADMIN_USERNAME || 'admin', password: process.env.HAKSA_ADMIN_PASSWORD || 'admin1234' }
const GAEUL = {
  studentNo: '2501110312', name: '차가을', dept: '전기·전자·통신공학부', year: '1', email: 'gaeul@koreatech.ac.kr',
  username: 'gaeul', password: 'gaeul2025', birth: '060812', genderCode: '4', phone: '01020250312',
}
// 예시 데이터(DataInitializer)의 차가을 수강 내역과 같다: 9과목 25학점 (최대 학점)
const COURSES = ['회로이론', '기초회로실험', '전자회로', '디지털논리회로', '전자기학', 'C프로그래밍', '선형대수', 'Java프로그래밍', 'Python프로그래밍']
const GRADES = {
  회로이론: 'A+', 기초회로실험: 'A0', 전자회로: 'B0', 디지털논리회로: 'A0', 전자기학: 'B+',
  C프로그래밍: 'A0', 선형대수: 'B+', Java프로그래밍: 'A+', Python프로그래밍: 'A0',
  대학글쓰기: 'A+', // 승인 요청으로 들어간 과목
}
// 25학점을 채운 뒤 승인 요청을 보내는 과목과 사유
const APPROVAL_COURSE = '대학글쓰기'
const APPROVAL_REASON = '졸업 필수 교양이라 이번 학기에 꼭 들어야 합니다.'
const APPROVAL_COMMENT = '졸업 요건 확인 후 승인합니다.'

// 같은 학부 2·3·4학년 예시 학생 (README의 개발 DB 시험 계정)
// birth·genderCode·phone 은 계정이 없을 때 회원가입에 쓰는 시연용 가짜 값
const SENIORS = [
  { year: 2, name: '윤서준', studentNo: '2401110215', username: 'seojun', password: 'seojun2024', birth: '050412', genderCode: '3', phone: '01020240215' },
  { year: 3, name: '한지우', studentNo: '2301110128', username: 'jiwoo', password: 'jiwoo2023', birth: '040927', genderCode: '4', phone: '01020230128' },
  { year: 4, name: '오민재', studentNo: '2201110047', username: 'minjae', password: 'minjae2022', birth: '030118', genderCode: '3', phone: '01020220047' },
]

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// 자막이 나온 시각(녹화 시작 기준 초)과 음성 파일. 녹화가 끝나면 하나의 음성 트랙으로 합친다.
const narrationClips = []
let recordingStartedAt = 0

/**
 * 화면 아래 자막을 띄우고 내레이션으로 읽는다.
 * 최소 ms 동안 기다리고, 내레이션이 더 길면 다 읽을 때까지 기다린다.
 */
async function caption(page, text, ms = 1800) {
  const voice = narration.synthesize(text) // 처음 나오는 문장이면 여기서 음성을 만든다 (캐시)
  narrationClips.push({ file: voice.file, startSeconds: (Date.now() - recordingStartedAt) / 1000 })
  await showCaption(page, text)
  await pause(Math.max(ms, voice.seconds * 1000 + 400))
}

async function showCaption(page, text) {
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
async function waitSms(sinceLines, phone = GAEUL.phone) {
  for (let i = 0; i < 50; i++) {
    const lines = fs.existsSync(OUTBOX) ? fs.readFileSync(OUTBOX, 'utf8').trim().split(/\r?\n/).filter(Boolean) : []
    const fresh = lines.slice(sinceLines).filter((l) => l.includes(phone))
    if (fresh.length) return fresh[fresh.length - 1].split('\t')[2]
    await pause(200)
  }
  throw new Error('개발 문자함에서 인증번호를 찾지 못했습니다: ' + OUTBOX)
}

const lineCount = () => (fs.existsSync(OUTBOX) ? fs.readFileSync(OUTBOX, 'utf8').trim().split(/\r?\n/).filter(Boolean).length : 0)

// ===== 녹화 전 데이터 준비 (브라우저 없이 API 직접 호출) =====

/** 세션 쿠키를 유지하는 간단한 API 클라이언트 */
function apiClient() {
  let cookie = ''
  return async (method, url, body) => {
    const res = await fetch(APP + '/api' + url, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const setCookie = res.headers.get('set-cookie')
    if (setCookie) cookie = setCookie.split(';')[0]
    const text = await res.text()
    const data = text ? JSON.parse(text) : null
    return { status: res.status, data }
  }
}

/** 회원가입 절차(문자 인증 포함)로 학생 계정을 만든다. */
async function signupByApi(account) {
  const call = apiClient()
  const before = lineCount()
  const sent = await call('POST', '/auth/sms/send', { phone: account.phone, purpose: 'SIGNUP' })
  if (sent.status !== 200) throw new Error(account.username + ' 인증번호 발송 실패: ' + sent.data?.message)
  // 개발 모드에서는 응답에 인증번호(devCode)가 실려 온다. 없으면 개발 문자함 파일에서 읽는다.
  const code = sent.data.devCode ?? (await waitSms(before, account.phone)).match(/\[(\d{6})]/)[1]
  const verified = await call('POST', '/auth/sms/verify', { requestId: sent.data.requestId, code })
  const res = await call('POST', '/auth/signup', {
    username: account.username, password: account.password, name: account.name, studentNo: account.studentNo,
    birth: account.birth, genderCode: account.genderCode, phone: account.phone,
    verificationToken: verified.data.verificationToken, agreePrivacy: true,
  })
  if (res.status !== 201) throw new Error(account.username + ' 회원가입 실패: ' + res.data?.message)
  console.log('계정 생성:', account.username)
}

async function prepareData() {
  const admin = apiClient()
  const login = await admin('POST', '/auth/login', ADMIN)
  if (login.status !== 200) throw new Error('관리자 로그인 실패: ' + login.data?.message)

  // 차가을은 영상에서 새로 등록하므로, 이미 있으면 지운다. (수강 기록·계정도 함께 삭제됨)
  const students = (await admin('GET', '/students')).data
  const gaeul = students.find((s) => s.studentNo === GAEUL.studentNo)
  if (gaeul) {
    await admin('DELETE', '/students/' + gaeul.id)
    console.log('차가을 학생 삭제 (다시 등록 장면을 위해)')
  }

  // 선배 계정이 없으면 만든다. (데이터 초기화를 하면 학생 계정은 사라진다)
  for (const senior of SENIORS) {
    const check = await admin('GET', '/auth/check-username?username=' + senior.username)
    if (check.data.available) await signupByApi(senior)
  }
}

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

/** ffmpeg 위치: 환경변수 FFMPEG → PW_DIR 의 ffmpeg-static */
function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG
  try {
    return req('ffmpeg-static')
  } catch {
    return null
  }
}

/** 녹화한 webm 에 내레이션을 입혀 mp4 로 만든다. */
function makeMp4WithNarration() {
  const ffmpeg = findFfmpeg()
  const webm = path.join(OUT_DIR, 'hanpyo-demo.webm')
  if (!ffmpeg) {
    console.log('ffmpeg 가 없어 mp4 를 만들지 않았습니다. (소리 없는 webm 만 저장)')
    return
  }
  const audio = path.join(os.tmpdir(), 'hanpyo-narration-track.wav')
  narration.mixToWav(narrationClips, audio)
  const mp4 = path.join(OUT_DIR, 'hanpyo-demo.mp4')
  narration.muxToMp4(ffmpeg, webm, audio, mp4)
  fs.unlinkSync(webm)
  console.log('saved', mp4, '(내레이션 ' + narrationClips.length + '개)')
}

;(async () => {
  await prepareData()

  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }, locale: 'ko-KR',
    recordVideo: { dir: OUT_DIR, size: { width: 1280, height: 800 } },
  })
  const page = await context.newPage()
  recordingStartedAt = Date.now() // 페이지를 만들 때 영상 녹화가 시작된다.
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
    await page.getByRole('button', { name: '인증번호 받기' }).click()
    // 개발 모드에서는 화면의 "개발 모드" 상자에 인증번호가 표시된다.
    // (백엔드 실행 폴더에 따라 개발 문자함 파일 위치가 달라질 수 있어 화면에서 읽는다)
    const code = (await page.locator('.dev-code b').textContent()).trim()
    const sms = '[한표] 인증번호 [' + code + ']를 입력해 주세요. (3분 이내)'
    await pause(800)
    await smsToast(page, sms)
    await caption(page, '문자로 받은 6자리 인증번호 (3분 안에 입력, 5회 틀리면 무효)', 1800)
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
    await caption(page, '④ 수강 신청 — 전자 전공과 프로그래밍 과목 25학점 (최대 학점)', 1500)
    for (const name of COURSES) {
      const row = page.getByRole('row', { name: new RegExp('^' + name + '\\s*[A-Z]{3}\\d{3}') })
      await row.scrollIntoViewIfNeeded()
      await row.getByRole('button', { name: '신청' }).click()
      await row.getByRole('button', { name: '신청 취소' }).waitFor()
      await pause(700)
    }
    await caption(page, '오른쪽 시간표 미리보기에 바로 반영됩니다', 1800)

    // ===== 3-1. 승인 요청 (최대 학점 초과) =====
    await caption(page, '⑤ 최대 학점을 넘는 과목은 바로 신청할 수 없어 승인 요청을 보냅니다', 800)
    const approvalRow = page.getByRole('row', { name: new RegExp('^' + APPROVAL_COURSE + '\\s*[A-Z]{3}\\d{3}') })
    await approvalRow.scrollIntoViewIfNeeded()
    await approvalRow.getByRole('button', { name: '승인 요청' }).click()
    await type(page.locator('.modal textarea'), APPROVAL_REASON, 45)
    await caption(page, '사유를 적어 학사 담당자에게 보냅니다', 600)
    await page.getByRole('button', { name: '요청 보내기' }).click()
    await approvalRow.getByText('승인 대기').waitFor()
    await page.locator('h2', { hasText: '승인 요청 내역' }).scrollIntoViewIfNeeded()
    await caption(page, '승인 대기 — 결과는 승인 요청 내역에 표시됩니다', 2000)

    // ===== 4. 시간표 · 성적 =====
    await page.getByRole('button', { name: /내 시간표/ }).click()
    await caption(page, '⑥ 내 시간표 — 교시 단위 (1교시 09:00, 수업 50분 + 쉬는 시간 10분)', 3500)
    await page.getByRole('button', { name: /내 성적/ }).click()
    await caption(page, '⑦ 내 성적 — 아직 성적이 입력되지 않았습니다', 2500)
    await logout(page)

    // ===== 5. 관리자: 성적 입력 =====
    // ===== 5-1. 관리자: 승인 요청 처리 =====
    await caption(page, '⑧ 학사 담당자가 승인 요청을 확인합니다', 800)
    await login(page, ADMIN.username, ADMIN.password)
    await page.getByRole('button', { name: /승인 요청/ }).locator('.nav-badge').waitFor()
    await caption(page, '처리할 요청 수가 메뉴에 표시됩니다', 1500)
    await page.getByRole('button', { name: /승인 요청/ }).click()
    const requestRow = page.getByRole('row', { name: new RegExp(APPROVAL_COURSE) })
    await requestRow.waitFor()
    await caption(page, '학생 사유, 수강인원, 현재 신청 학점을 보고 판단합니다', 1800)
    await requestRow.getByRole('button', { name: '승인' }).click()
    await type(page.locator('.modal textarea'), APPROVAL_COMMENT, 45)
    await page.locator('.modal').getByRole('button', { name: '승인', exact: true }).click()
    await page.locator('.alert.ok').waitFor()
    await caption(page, '승인하면 바로 수강 신청이 됩니다 (거절하면 사유를 남길 수 있습니다)', 2000)

    // ===== 5-2. 관리자: 성적 입력 =====
    await caption(page, '⑨ 학기 말, 학사 담당자가 성적을 입력합니다', 1200)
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
    await caption(page, '⑩ 차가을 학생이 다시 로그인해 결과를 확인합니다', 800)
    await login(page, GAEUL.username, GAEUL.password)
    await page.getByRole('button', { name: /내 성적/ }).click()
    await caption(page, '과목별 성적과 평점(4.5 만점)이 자동으로 계산됩니다', 3500)
    await page.getByRole('button', { name: /수강 신청/ }).first().click()
    await page.locator('h2', { hasText: '승인 요청 내역' }).scrollIntoViewIfNeeded()
    await caption(page, '승인 요청 결과와 담당자 메모도 확인할 수 있습니다', 2500)
    await logout(page)

    // ===== 7. 같은 학부 2·3·4학년 =====
    await caption(page, '⑪ 같은 전기·전자·통신공학부 선배들 — 학년마다 듣는 전공이 달라집니다', 1500)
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
  makeMp4WithNarration()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
