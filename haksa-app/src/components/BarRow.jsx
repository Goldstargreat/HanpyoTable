/**
 * 가로 막대 그래프 한 줄.
 * percent: 막대 길이(0~100), valueText: 오른쪽에 쓸 값
 */
export default function BarRow({ label, percent, valueText, labelClass = '', fillClass = '' }) {
  return (
    <div className="bar-row">
      <span className={`bar-label ${labelClass}`.trim()}>{label}</span>
      <div className="bar-track">
        <div className={`bar-fill ${fillClass}`.trim()} style={{ width: `${percent}%` }} />
      </div>
      <span className="bar-val">{valueText}</span>
    </div>
  )
}
