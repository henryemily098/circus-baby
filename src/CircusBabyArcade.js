import { useCallback, useEffect, useRef, useState } from 'react';
import TouchControls from './TouchControls';
import isMobile from './isMobile';
import CircusBabyMinigames from './game/Minigames';
import banner from './assets/menu/banner.jpg';
import icon from './assets/menu/icon.png';

const MOBILE = isMobile();

const LANGUAGES = {
  en: {
    title: 'CIRCUS BABY MINIGAME',
    description: 'Feed cookies/cupcakes to every child. Make sure no one gets left behind. Grab the Ice Cream node at the absolute end.',
    startButton: 'START GAME',
    howTo: 'HOW TO PLAY',
    back: 'BACK',
    menu: 'MAIN MENU',
    win: 'LEVEL COMPLETE',
    touchControls: '◀ ▶ : MOVE | ▲ : JUMP | ● : THROW CUPCAKE',
    controls: '[A][D] / [←][→] : MOVE | [W] / [↑] / [SHIFT] : JUMP | [/] : THROW CUPCAKE',
    booting: 'INITIALIZING_CIRCUS_BABY_MATRIX...',
    syncText: 'Asset loader',
    gameover: 'SIMULATION TERMINATED',
    retryButton: 'RETRY SIMULATION',
  },
  id: {
    title: 'MINIGAME CIRCUS BABY',
    description: 'Berikan kue/cupcake ke setiap anak. Pastikan tidak ada anak yang terlewat. Ambil item Es Krim di akhir cerita.',
    startButton: 'MULAI MAIN',
    howTo: 'CARA MAIN',
    back: 'KEMBALI',
    menu: 'MENU UTAMA',
    win: 'LEVEL SELESAI',
    touchControls: '◀ ▶ : BERGERAK | ▲ : LOMPAT | ● : LEMPAR CUPCAKE',
    controls: '[A][D] / [←][→] : BERGERAK | [W] / [↑] / [SHIFT] : LOMPAT | [/] : LEMPAR CUPCAKE',
    booting: 'MENGINISIALISASI_MATRIKS_CIRCUS_BABY...',
    syncText: 'Pemuat aset',
    gameover: 'SIMULASI BERHENTI',
    retryButton: 'COBA LAGI',
  },
};

function readLang() {
  try {
    return localStorage.getItem('lang') === 'id' ? 'id' : 'en';
  } catch {
    return 'en';
  }
}

export default function CircusBabyArcade() {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('BOOTING');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [lang, setLang] = useState(readLang);
  const t = LANGUAGES[lang];

  useEffect(() => {
    const interval = setInterval(() => {
      setLoadingProgress((prev) => Math.min(prev + 10, 100));
    }, 120);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (gameState === 'BOOTING' && loadingProgress >= 100) setGameState('MENU');
  }, [gameState, loadingProgress]);

  // Escape untuk keluar dari mode simulasi fullscreen
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && gameState === 'PLAYING') setGameState('MENU');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  const handleGameOver = useCallback(() => setGameState('GAMEOVER'), []);
  const handleWin = useCallback(() => setGameState('WIN'), []);

  // Fokus ke tombol pertama tiap ganti layar; panah atas/bawah memindah pilihan
  const menuRef = useRef(null);
  useEffect(() => {
    menuRef.current?.querySelector('button')?.focus();
  }, [gameState]);

  const moveFocus = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = [...e.currentTarget.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    items[(i + step + items.length) % items.length].focus();
  };

  const toggleLanguage = () => {
    const next = lang === 'en' ? 'id' : 'en';
    setLang(next);
    try {
      localStorage.setItem('lang', next);
    } catch {
      // penyimpanan diblokir browser: bahasa tetap berganti untuk sesi ini
    }
  };

  if (gameState === 'PLAYING') {
    return (
      <div className="fullscreen">
        <div className="scanline-full" />
        <canvas ref={canvasRef} width={1920} height={1080} className="game-canvas" />
        <CircusBabyMinigames canvasRef={canvasRef} onGameOver={handleGameOver} onLevelComplete={handleWin} />
        {MOBILE ? (
          <TouchControls onExit={() => setGameState('MENU')} />
        ) : (
          <div className="esc-hint">PRESS [ESC] TO QUIT SIMULATION</div>
        )}
      </div>
    );
  }

  return (
    <div className="menu" style={{ backgroundImage: `url(${banner})` }}>
      <div className="scanline" />
      <div className="panel" ref={menuRef} onKeyDown={moveFocus}>
        <img src={icon} alt="" />
        <h1>{t.title}</h1>

        {gameState === 'BOOTING' && (
          <>
            <div className="boot-title">{t.booting}</div>
            <div className="boot-sync">{t.syncText}: {loadingProgress}%</div>
          </>
        )}

        {gameState === 'MENU' && (
          <>
            <p>{t.description}</p>
            <button onClick={() => setGameState('PLAYING')}>{t.startButton}</button>
            <button onClick={() => setGameState('HOWTO')}>{t.howTo}</button>
            <button onClick={toggleLanguage}>{lang === 'en' ? 'LANGUAGE: EN' : 'BAHASA: ID'}</button>
          </>
        )}

        {gameState === 'HOWTO' && (
          <>
            <p>{t.description}</p>
            <ul>{(MOBILE ? t.touchControls : t.controls).split(' | ').map((c) => <li key={c}>{c}</li>)}</ul>
            <button onClick={() => setGameState('MENU')}>{t.back}</button>
          </>
        )}

        {(gameState === 'GAMEOVER' || gameState === 'WIN') && (
          <>
            <h2 className={gameState === 'WIN' ? 'win' : 'gameover'}>
              {gameState === 'WIN' ? t.win : t.gameover}
            </h2>
            <button onClick={() => setGameState('PLAYING')}>{t.retryButton}</button>
            <button onClick={() => setGameState('MENU')}>{t.menu}</button>
          </>
        )}
      </div>
    </div>
  );
}
