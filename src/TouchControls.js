// Tombol sentuh mengirim event keyboard yang sama dengan yang dibaca game
const send = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key }));

function TouchButton({ keyName, label, children }) {
  const press = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    send('keydown', keyName);
  };
  const release = () => send('keyup', keyName);

  return (
    <button
      className="touch-btn"
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export default function TouchControls({ onExit }) {
  return (
    <>
      <button className="touch-exit" onClick={onExit} aria-label="Menu">✕</button>
      <div className="touch-pad left">
        <TouchButton keyName="ArrowLeft" label="Kiri">◀</TouchButton>
        <TouchButton keyName="ArrowRight" label="Kanan">▶</TouchButton>
      </div>
      <div className="touch-pad right">
        <TouchButton keyName="/" label="Tembak">●</TouchButton>
        <TouchButton keyName="ArrowUp" label="Lompat">▲</TouchButton>
      </div>
    </>
  );
}
