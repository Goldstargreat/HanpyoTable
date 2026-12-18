/**
 * 스프링 부트 백엔드 API 호출.
 * 개발 중에는 package.json 의 proxy 설정으로 8090 포트에 전달되고,
 * 로그인 상태는 세션 쿠키로 유지된다.
 */

/** 서버가 실패 응답을 보냈을 때 던지는 에러 (status 로 HTTP 상태 코드를 알 수 있다) */
export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// 로그인이 풀렸을 때(401) 호출할 함수. StoreProvider 가 등록한다.
let unauthorizedHandler = () => {}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

// 이 주소들은 401 이 와도 "로그인이 풀렸다"는 뜻이 아니므로 제외한다.
const AUTH_CHECK_URLS = ['/auth/login', '/auth/me']

export async function api(method, url, body) {
  const options = { method, credentials: 'same-origin' }
  if (body) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  const response = await fetch(`/api${url}`, options)

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    if (response.status === 401 && !AUTH_CHECK_URLS.includes(url)) {
      unauthorizedHandler()
    }
    const message = errorData?.message || `서버 오류가 발생했습니다. (${response.status})`
    throw new ApiError(response.status, message)
  }

  // 201, 204 처럼 본문이 없는 성공 응답도 있으므로 빈 본문은 null 로 돌려준다.
  const text = await response.text()
  return text ? JSON.parse(text) : null
}
