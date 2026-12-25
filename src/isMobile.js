// Deteksi perangkat dari browser, bukan dari ukuran layar
export default function isMobile() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  return (
    /Android|iPhone|iPad|iPod|Mobi/i.test(userAgent) ||
    // iPadOS mengaku sebagai Mac
    (platform === 'MacIntel' && maxTouchPoints > 1)
  );
}
