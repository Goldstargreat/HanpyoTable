/**
 * 안내 / 오류 메시지 상자. text 가 비어 있으면 아무것도 그리지 않는다.
 * type: 'ok' | 'error'
 */
export default function Alert({ type = 'error', text }) {
  if (!text) return null
  return <div className={`alert ${type}`}>{text}</div>
}
