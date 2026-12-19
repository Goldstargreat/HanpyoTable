# haksa-app — 한표 화면 (React)

Create React App(react-scripts 5) 으로 만든 React 19 화면입니다. 전체 설명은 [저장소 README](../README.md) 를 보세요.

## 실행

```powershell
npm install   # 처음 한 번
npm start     # http://localhost:3000
```

- `/api` 요청은 `package.json` 의 `proxy` 설정으로 백엔드(`http://localhost:8090`)에 전달됩니다. 백엔드를 먼저 켜 두세요.
- 배포용 빌드: `npm run build` → `build/` 폴더

## 폴더

| 경로 | 내용 |
|---|---|
| `src/api.js` | 서버 API 호출 |
| `src/store.jsx` | 로그인 사용자와 학생·과목·수강 목록 공유 (`useStore`) |
| `src/constants.js` | 학과, 학적 상태, 성적, 최대 학점 |
| `src/utils/` | 표시 형식, 입력값 검사, 강의시간·교시, 학점·평점 계산 |
| `src/components/` | 여러 화면에서 함께 쓰는 컴포넌트 |
| `src/pages/` | 메뉴별 화면, `login/` 은 로그인·회원가입·찾기 폼 |
| `public/photos/` | 학생 사진 (`학번.png` 또는 `이름.png`) |
