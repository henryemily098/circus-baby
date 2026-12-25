

/**
 * Platforms sekarang merepresentasikan SATU gambar panjang utuh
 * (PLATFORM_WORLD_WIDTH px), di-crop langsung per posisi kamera —
 * PERSIS seperti cara Background.ts bekerja. Bedanya cuma soal:
 * - Collision box (WorldRect) dikelola di sini, terpisah dari gambar.
 * - Kecepatan scroll 1:1 dengan kamera/player (TIDAK diperlambat
 *   seperti background/parallax).
 *
 * Kalau platform mau dianimasikan (misal rumput bergoyang), cukup kasih
 * beberapa varian gambar full-width lewat frameUrls; nanti di-cycle
 * otomatis pakai animIndex — sama seperti background.
 */
export class Platforms {
   frameImages = [];
   worldWidth;
   nativeHeight;
   colliders;

  constructor(
    frameUrls,
    worldWidth,
    nativeHeight,
    colliders
  ) {
    this.worldWidth = worldWidth;
    this.nativeHeight = nativeHeight;
    this.colliders = colliders;

    frameUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frameImages.push(img);
    });
  }

  /**
   * @param scrollX posisi kamera dalam world space, 1:1 dengan pergerakan
   *                player (bukan diperlambat seperti background/parallax).
   */
   draw(
    ctx,
    canvasWidth,
    canvasHeight,
    scrollX,
    animIndex
  ) {
    if (this.frameImages.length === 0) return;

    const safeAnim = Math.abs(animIndex) % this.frameImages.length;
    const activeImage = this.frameImages[safeAnim];

    if (!activeImage || !activeImage.complete || activeImage.naturalWidth === 0) {
      return;
    }

    const maxScroll = Math.max(0, this.worldWidth - canvasWidth);
    const sx = Math.min(Math.max(0, scrollX), maxScroll);
    // Jaga-jaga kalau lebar asli gambar sedikit meleset dari worldWidth yang di-declare.
    const availableWidth = Math.max(0, activeImage.naturalWidth - sx);
    const sw = Math.min(canvasWidth, availableWidth);

    if (sw > 0) {
      ctx.drawImage(
        activeImage,
        sx, 0, sw, this.nativeHeight,
        0, 0, sw, canvasHeight
      );
    }
  }

   getColliders() {
    return this.colliders;
  }

   getWorldWidth() {
    return this.worldWidth;
  }
}
