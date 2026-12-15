# 한표 — 한국기술교육대학교 학사관리

▶ **[시연 영상 보기 (1분 27초)](demo/hanpyo-demo.mp4)** (교시 단위 시간 적용 전 녹화) — 관리자 학생 등록부터 회원가입·문자 인증, 수강 신청, 성적 확인까지

| 폴더 | 내용 |
|---|---|
| `haksa-app` | React (CRA) 화면, 포트 3000 |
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


## 초기 계정 (개발용)

| 구분 | 아이디 | 초기 비밀번호 | 비고 |
|---|---|---|---|
| 관리자 | `admin` | `admin1234` | `application.properties` 의 `haksa.admin.*` 또는 환경변수 `HAKSA_ADMIN_PASSWORD` 로 변경 |
| 학생 | 회원가입 때 정한 아이디 | 회원가입 때 정한 비밀번호 | 관리자가 먼저 학생(학번·이름)을 등록해야 가입 가능 |

- 예시 학생 6명은 학적만 있고 계정은 없습니다. 회원가입으로 계정을 만드세요.
- 관리자 계정은 처음 실행할 때 한 번만 만들어집니다. 이후 비밀번호를 바꾸면 그 값이 유지됩니다.
- Oracle 접속 계정: `haksa` / `haksa` (`haksa-backend/db/create_user.sql`, 환경변수 `ORACLE_USERNAME`, `ORACLE_PASSWORD` 로 변경 가능)

## 권한

| 기능 | 관리자 | 학생 |
|---|---|---|
| 대시보드, 학생·과목 관리, 성적 입력 | ✅ | ❌ |
| 시간표 | 모든 학생 | 본인 |
| 수강 신청·취소 | 모든 학생 대신 | 본인 (성적 입력된 과목은 취소 불가) |
| 성적 조회 | 과목별 | 본인 (내 성적) |

## 수강 신청 규칙 (서버에서 검사)

재학생만 · 정원 · 최대 21학점 · 중복 신청 불가 · **같은 요일 시간이 겹치면 불가**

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

- [`demo/hanpyo-demo.mp4`](demo/hanpyo-demo.mp4): 차가을(전기·전자·통신공학부) 예시, 약 1분 27초 — 관리자 학생 등록 → 회원가입·문자 인증 → 로그인 → 전자 과목 수강 신청(시간 충돌 차단 포함) → 시간표 → 관리자 성적 입력 → 학생 성적·평점 확인
- 다시 녹화: 백엔드·프론트 실행 후, 차가을(학번 2501110312) 학생을 삭제하고 `PW_DIR=<playwright 설치 폴더> node demo/record-demo.js` → webm 생성 (mp4는 ffmpeg로 변환)
- 개발 모드 문자는 `haksa-backend/build/dev-sms-outbox.txt` 에도 남습니다 (녹화 스크립트가 여기서 인증번호를 읽음). 시연용 계정 정보는 스크립트 안에 있습니다.
