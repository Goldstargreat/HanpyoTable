# 한표 — 한국기술교육대학교 학사관리

▶ **[시연 영상 보기 (4분 4초, 음성 내레이션)](demo/hanpyo-demo.mp4)** — 관리자 학생 등록부터 회원가입·문자 인증, 수강 신청·승인 요청, 성적 확인까지

| 폴더 | 내용 |
|---|---|
| `haksa-app` | React 19 (Create React App) 화면, 포트 3000 |
| `haksa-backend` | Spring Boot 4.2 + JPA + Oracle 11g XE, Gradle, 포트 8090 |

## 실행

```powershell
# 1) 백엔드 (haksa-backend 폴더)
$env:JAVA_HOME="$HOME\.jdks\openjdk-21.0.2"; .\gradlew.bat bootRun

# 2) 프론트 (haksa-app 폴더)
npm start
```

- IntelliJ: `haksa-backend` 폴더를 열면 Gradle 프로젝트로 불러옵니다 (Gradle JVM 은 JDK 21). 실행 구성 **한표 전체 실행** 을 고르고 ▶ 를 누르면 백엔드와 화면이 함께 켜집니다. 따로 켜려면 `haksa-backend (Spring Boot)`, `haksa-app (npm start)` 를 쓰세요. 화면을 처음 켤 때는 `haksa-app` 에서 `npm install` 을 먼저 하세요.
- 실행 jar 만들기: `.\gradlew.bat bootJar` → `build\libs\haksa-backend-0.0.1-SNAPSHOT.jar`
- 테스트: `.\gradlew.bat test`


## 코드 구조

### 화면 (`haksa-app/src`)

```
api.js              서버 API 호출 (fetch), 401 이면 로그인 화면으로
constants.js        학과·학적 상태·성적·최대 학점 같은 고정 값
store.jsx           로그인 사용자와 학생·과목·수강 목록을 앱 전체에 공유 (useStore)
App.jsx             로그인 여부에 따라 로그인 화면 / 사이드바 + 메뉴 화면
utils/
  format.js         전화번호·시각·평점 표시 형식
  validation.js     아이디·비밀번호·학번·생년월일 등 입력값 검사와 안내 문구
  lectureTime.js    강의시간 "월수 09:00-10:50" 해석, 교시 계산
  academic.js       수강 기록 + 과목 묶기, 학점 합계, 평점 계산
components/         여러 화면에서 함께 쓰는 조각
  Alert, Modal, StatCard, BarRow, TimetableGrid, StudentPhoto,
  BirthGenderInput, PhoneVerify, PasswordModal, ApprovalBadges, ApprovalRequestModal
pages/              메뉴별 화면
  Dashboard, Students, Courses, Enrollment, Approvals, Timetable, Grades, MyGrades
  Login.jsx + login/ (로그인, 회원가입, 아이디 찾기, 비밀번호 찾기 폼)
```

### 서버 (`haksa-backend/src/main/java/com/example/haksa`)

```
web/            REST 컨트롤러 (/api/auth, /api/students, /api/courses, /api/enrollments, /api/approval-requests, /api/admin)
web/dto/        요청·응답 레코드와 입력값 검사(@Valid) 규칙
service/        업무 규칙: 수강 신청 검사, 승인 요청, 회원가입·본인확인, 문자 인증, 로그인 잠금
domain/         JPA 엔티티 (Student, Course, Enrollment, ApprovalRequest, AppUser, PhoneVerification)와 강의시간(LectureTime)
repository/     Spring Data JPA 저장소
security/       세션 로그인 설정, 현재 사용자, 개인정보 형식 검사, 인증번호 해시
sms/            문자 발송 (개발용 로그 / NHN Cloud)
exception/      BusinessException → {"message": "..."} JSON 오류 응답
config/         예시 데이터·관리자 계정 생성(DataInitializer), CORS
```

요청 흐름: 화면 `api.js` → 컨트롤러(`web`) → 서비스(`service`)에서 규칙 검사 → 저장소(`repository`) → Oracle. 규칙에 어긋나면 서비스가 `BusinessException` 을 던지고, 그 메시지가 화면에 그대로 표시됩니다.

## 학생 사진

`haksa-app/public/photos` 폴더에 사진을 넣으면 사이드바(학생 로그인), 학생 목록, 학생 상세 창에 표시됩니다. 파일 이름은 아래 순서로 찾고, 없으면 이름 첫 글자를 동그라미로 보여 줍니다.

1. `학번.png` → 2. `학번.jpg` → 3. `이름.png` → 4. `이름.jpg` (예: `2501110312.png`, `차가을.png`)

개발 서버(`npm start`)는 한글 파일 이름을 찾지 못하고 백엔드로 넘겨 버리므로(CRA proxy 동작), **학번 파일 이름을 권장**합니다. 한글 이름 파일은 `npm run build` 결과물에서만 보입니다.

## 초기 계정 (개발용)

| 구분 | 아이디 | 초기 비밀번호 | 비고 |
|---|---|---|---|
| 관리자 | `admin` | `admin1234` | `application.properties` 의 `haksa.admin.*` 또는 환경변수 `HAKSA_ADMIN_PASSWORD` 로 변경 |
| 학생 | 회원가입 때 정한 아이디 | 회원가입 때 정한 비밀번호 | 관리자가 먼저 학생(학번·이름)을 등록해야 가입 가능 |

- 예시 학생 10명은 학적과 수강·성적만 있고 계정은 없습니다. 회원가입으로 계정을 만드세요.
- 전기·전자·통신공학부 학년별 예시 학생 (학년에 맞는 전공 과목을 수강, 성적 입력 완료):

  | 학년 | 학번 | 이름 | 수강 | 개발 DB 시험 계정 |
  |---|---|---|---|---|
  | 1 | 2501110312 | 차가을 | 10과목 27학점 (1과목은 승인 요청으로 추가) | `gaeul` / `gaeul2025` (시연 영상 녹화 때 생성) |
  | 2 | 2401110215 | 윤서준 | 7과목 19학점 | `seojun` / `seojun2024` |
  | 3 | 2301110128 | 한지우 | 6과목 16학점 | `jiwoo` / `jiwoo2023` |
  | 4 | 2201110047 | 오민재 | 6과목 18학점 | `minjae` / `minjae2022` |

  학생 계정은 개발 DB에서 회원가입 절차로 만든 것이라, "데이터 초기화"를 하면 학적·수강만 다시 생기고 계정은 사라집니다. 녹화 스크립트를 실행하면 다시 만들어집니다.
- 관리자 계정은 처음 실행할 때 한 번만 만들어집니다. 이후 비밀번호를 바꾸면 그 값이 유지됩니다.
- Oracle 접속 계정: `haksa` / `haksa` (`haksa-backend/db/create_user.sql`, 환경변수 `ORACLE_USERNAME`, `ORACLE_PASSWORD` 로 변경 가능)

## 권한

| 기능 | 관리자 | 학생 |
|---|---|---|
| 대시보드, 학생·과목 관리, 성적 입력 | ✅ | ❌ |
| 시간표 | 모든 학생 | 본인 |
| 수강 신청·취소 | 모든 학생 대신 | 본인 (성적 입력된 과목은 취소 불가) |
| 승인 요청 (정원 마감·학점 초과) | 승인·거절 | 본인 요청·취소, 결과 확인 |
| 성적 조회 | 과목별 | 본인 (내 성적) |

## 수강 신청 규칙 (서버에서 검사)

재학생만 · 정원 · 최대 25학점 · 중복 신청 불가 · **같은 요일 시간이 겹치면 불가**

### 예외만 승인제

평소에는 신청하는 즉시 확정됩니다. **정원 마감** 또는 **최대 학점 초과**로 바로 신청할 수 없는 과목만, 학생이 사유를 적어 **승인 요청**을 보냅니다.

- 학생: 수강 신청 화면에서 해당 과목의 `승인 요청` 버튼 → 사유 입력. 처리 전에는 `승인 대기`로 표시되고 취소할 수 있습니다. 결과(승인·거절, 담당자 메모)는 같은 화면의 "승인 요청 내역"에 나옵니다.
- 관리자: `승인 요청` 메뉴(대기 건수 표시)에서 승인 또는 거절. 승인하면 정원·학점과 관계없이 바로 수강 신청이 만들어집니다.
- 관리자가 `수강 신청` 메뉴에서 학생 대신 신청할 때는 승인 권한이 있으므로 정원·학점 초과 과목도 확인 창 한 번 후 바로 신청됩니다.
- 재학생이 아님, 이미 신청한 과목, 시간 겹침은 승인을 받아도 들을 수 없으므로 요청 단계에서 거절합니다. 승인할 때도 이 규칙은 다시 검사합니다.

강의시간은 **교시 단위**입니다: 1교시 09:00 시작, 한 교시 = 수업 50분 + 쉬는 시간 10분 (1~13교시, 09:00~21:50). 저장 형식은 `월 13:00-15:50`(5~7교시 3시간 연강)이고, 과목 화면에서 요일 + 시작 교시 + 연강 시간 수로 입력합니다. 정시 시작·HH:50 종료가 아니면 저장되지 않습니다.

## 회원가입 · 아이디/비밀번호 찾기

주민등록번호 전체는 수집 근거가 없어 받지 않습니다. 본인확인 = **이름 + 생년월일 6자리 + 주민번호 뒷자리 첫 글자(성별) + 휴대폰 문자 인증**

- 회원가입: 아이디(영문 소문자 시작 4~20자), 비밀번호(영문+숫자 8자 이상), 이름, 학번, 생년월일·성별, 휴대폰 문자 인증, 개인정보 동의
- 아이디 찾기: 이름 + 생년월일·성별 + 휴대폰 문자 인증
- 비밀번호 찾기: 아이디 + 위 정보 + 문자 인증 → 새 비밀번호 (로그인 잠금도 풀림)
- 휴대폰번호 1개당 계정 1개

### 반복 시도 차단 (`application.properties` 의 `haksa.sms.*`, `haksa.login.*`)

| 항목 | 기본값 |
|---|---|
| 인증번호 유효시간 | 3분 |
| 같은 번호 재발송 대기 | 60초 |
| 번호당 하루 발송 | 5회 |
| IP당 1시간 발송 | 20회 |
| 인증번호 틀림 | 5회 → 그 인증번호 폐기, 새로 요청 |
| 인증 완료 후 가입·찾기 제한시간 | 10분, 토큰 1회용 |
| 로그인 연속 실패 | 5회 → 10분 잠금 |

- 인증번호는 원문 대신 HMAC 해시로 저장. 찾기 용도에서 가입 안 된 번호도 똑같이 응답해 가입 여부를 숨깁니다.

### 문자 발송 — NHN Cloud SMS

| 설정 | 설명 |
|---|---|
| `HAKSA_SMS_PROVIDER` | `log`(기본, 개발용: 실제 발송 없이 로그와 `haksa-backend/build/dev-sms-outbox.txt` 에 기록) / `nhn`(실제 발송) |
| `HAKSA_SMS_NHN_APP_KEY` | NHN Cloud 콘솔 > Notification > SMS > URL & Appkey |
| `HAKSA_SMS_NHN_SECRET_KEY` | 같은 화면의 Secret Key |
| `HAKSA_SMS_NHN_SEND_NO` | 발신번호 (콘솔에서 **사전 등록**한 번호만 가능) |
| `HAKSA_SMS_NHN_BASE_URL` | 기본 `https://sms.api.nhncloudservice.com` (콘솔에 표시된 도메인과 다르면 변경) |

- 개발 모드(`log`)에서는 인증번호가 화면에 노란 "개발 모드" 상자로 바로 표시됩니다. `nhn` 에서는 표시되지 않습니다.
- 인증용 발송 API(`/sms/v3.0/appKeys/{appKey}/sender/auth/sms`)를 사용합니다. 일반 문자보다 우선 발송되며 본문에 "인증"이 들어가야 합니다 (이미 들어 있음).
- `nhn` 으로 두고 키가 비어 있으면 서버가 시작되지 않습니다. 발송 실패 시 화면에 "문자 발송에 실패했습니다"(502)가 뜨고 서버 로그에 NHN 오류 코드가 남습니다.
- 인증번호 해시 키: 운영에서는 `HAKSA_PII_HASH_KEY` 로 새 키 사용.

## 시연 영상 (`demo/`)

- [`demo/hanpyo-demo.mp4`](demo/hanpyo-demo.mp4): 차가을(전기·전자·통신공학부 1학년) 예시, 약 4분 4초, 자막을 읽어 주는 음성 내레이션 포함 — 관리자 학생 등록 → 회원가입·문자 인증 → 로그인(사이드바 학생 사진) → 전자 전공·프로그래밍 9과목(25학점) 수강 신청 → 최대 학점을 넘는 대학글쓰기 승인 요청 → 교시 단위 시간표 → 관리자 승인(메뉴 대기 건수 표시) → 관리자 성적 입력 → 학생 성적·평점(3.93, 27학점)과 승인 결과 확인 → 같은 학부 2·3·4학년(윤서준·한지우·오민재) 시간표·성적
- 다시 녹화: 백엔드(개발 문자 모드)·프론트를 실행하고 `PW_DIR=<playwright 설치 폴더> node demo/record-demo.js` → `demo/hanpyo-demo.mp4` 생성
  - `PW_DIR` 폴더에 `playwright`, `ffmpeg-static` 을 설치해 두세요 (`npm install playwright ffmpeg-static`). ffmpeg 가 없으면 소리 없는 webm 만 남습니다.
  - 내레이션: 자막마다 Windows 한국어 음성(Microsoft Heami)으로 읽은 소리를 넣습니다 (`demo/narration.js`). 화면은 내레이션이 끝날 때까지 기다리므로 음성과 화면이 어긋나지 않습니다. 음성 파일은 임시 폴더에 캐시되어 두 번째 실행부터 빨라집니다.
  - 녹화 전에 스크립트가 API로 데이터를 맞춥니다: 차가을 학생이 있으면 삭제하고, 선배 계정(seojun·jiwoo·minjae)이 없으면 회원가입 절차로 만듭니다.
  - 인증번호는 화면의 "개발 모드" 상자에서 읽습니다. 시연용 계정 정보는 스크립트 안에 있습니다.
  - Playwright 는 설치된 Chrome 을 쓰고, 영상 녹화용 ffmpeg 는 `npx playwright install ffmpeg` 로 받습니다.
