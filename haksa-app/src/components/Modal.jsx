/** 화면 가운데에 뜨는 창. 바깥(어두운 배경)을 누르면 닫힌다. */
export default function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      {/* 창 안쪽을 눌렀을 때는 닫히지 않도록 이벤트 전달을 막는다. */}
      <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn ghost" onClick={onClose} aria-label="닫기">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
