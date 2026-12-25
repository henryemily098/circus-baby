

/**
 * Background sekarang merepresentasikan SATU panorama panjang (world space),
 * bukan lagi gambar statis per-room. Untuk animasi (misal matahari
 * berkedip), cukup sediakan beberapa varian full-width lewat frameUrls,
 * nanti di-cycle otomatis pakai animIndex — sama seperti konsep frame
 * lama, cuma sekarang tiap "frame" adalah panorama penuh, bukan per-room.
 */
export class Background {
   frameImages = [];
   worldWidth;
   nativeHeight;
   imageCache = {};

  constructor(frameUrls, worldWidth, nativeHeight) {
    this.worldWidth = worldWidth;
    this.nativeHeight = nativeHeight;

    frameUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frameImages.push(img);
      this.imageCache[url] = img;
    });
  }

  /**
   * @param scrollX posisi geser background dalam world space (0..worldWidth-canvasWidth).
   *                Ini BUKAN posisi player, tapi hasil pemetaan proporsional dari
   *                posisi kamera platform (lihat Minigames.tsx untuk rumusnya).
   */
   draw(
    ctx,
    canvasWidth,
    canvasHeight,
    scrollX,
    animIndex
  ) {
    if (this.frameImages.length === 0) {
      ctx.fillStyle = "#111111";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      return;
    }

    const safeAnim = Math.abs(animIndex) % this.frameImages.length;
    const activeImage = this.frameImages[safeAnim];

    if (!activeImage || !activeImage.complete || activeImage.naturalWidth === 0) {
      ctx.fillStyle = "#111111";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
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

    // Kalau di ujung kanan gambar tidak cukup lebar buat nutup seluruh canvas
    // (misal worldWidth yang di-declare beda dikit sama file asli), tutup sisanya
    // biar tidak transparan/bocor.
    if (sw < canvasWidth) {
      ctx.fillStyle = "#111111";
      ctx.fillRect(sw, 0, canvasWidth - sw, canvasHeight);
    }
  }

   drawDecorObjects(
    ctx,
    decorObjects,
    scrollX,
    animIndex,
    canvasWidth
  ) {
    decorObjects.forEach((obj) => {
      if (!obj.frames || obj.frames.length === 0) return;

      const screenX = obj.x - scrollX;
      if (screenX + obj.width < 0 || screenX > canvasWidth) return; // di luar layar, skip

      const frameIndex = Math.abs(animIndex) % obj.frames.length;
      const url = obj.frames[frameIndex];

      let img = this.imageCache[url];
      if (!img) {
        img = new Image();
        img.src = url;
        this.imageCache[url] = img;
      }

      if (img.complete && img.naturalWidth !== 0) {
        ctx.drawImage(img, screenX, obj.y, obj.width, obj.height);
      }
    });
  }

   getWorldWidth() {
    return this.worldWidth;
  }
}
