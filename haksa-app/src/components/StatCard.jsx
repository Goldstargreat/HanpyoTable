/** 숫자 하나를 크게 보여 주는 카드 (대시보드, 내 성적) */
export default function StatCard({ label, value, sub }) {
  return (
    <div className="card stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="muted">{sub}</div>
    </div>
  )
}
