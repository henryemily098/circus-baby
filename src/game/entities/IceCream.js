






/**
 * Object eskrim. Cuma ada SATU di seluruh map, dan cuma muncul (visible +
 * bisa diambil) kalau SELURUH NPC sudah ada di state HAPPY.
 *
 * Efek ketika diambil player:
 * - Lagu BGM ganti ke lagu lain.
 * - Kecepatan timer berubah (tiap "tick" pengurangan waktu jadi lebih lambat/cepat).
 * - Kalau dibawa ke layar/frame index 0 (frame 1) pada koordinat X tertentu,
 *   trigger sebuah cutscene (implementasi cutscene-nya menyusul, ini cuma
 *   nyediakan hook callback-nya).
 */
export class IceCream {
   x;
   y;
   width;
   height;

  /** Baru true kalau semua NPC sudah happy -> baru digambar & bisa ditabrak. */
   unlocked = false;
   collected = false;

   frames = [];
   currentFrame = 0;
   lastFrameTime = 0;
    FRAME_DELAY = 250;

  constructor(spawn, spriteUrls) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.width = spawn.width;
    this.height = spawn.height;

    spriteUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frames.push(img);
    });
    this.lastFrameTime = performance.now();
  }

   getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  /**
   * Cek jarak dengan player (bukan overlap kotak penuh -- sama pola kayak
   * CAKE_PICKUP_RANGE / FinishSign.checkTouch). Return true SEKALI SAJA
   * tepat pada frame ketika eskrim ini baru saja diambil.
   *
   * @param range jarak maksimal (titik tengah player ke titik tengah eskrim) supaya bisa diambil.
   */
   checkPickup(
    playerBounds,
    range
  ) {
    if (!this.unlocked || this.collected) return false;

    const b = this.getBounds();
    const playerCenterX = playerBounds.x + playerBounds.width / 2;
    const playerCenterY = playerBounds.y + playerBounds.height / 2;
    const iceCreamCenterX = b.x + b.width / 2;
    const iceCreamCenterY = b.y + b.height / 2;
    const dx = playerCenterX - iceCreamCenterX;
    const dy = playerCenterY - iceCreamCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > range) return false;

    this.collected = true;
    return true;
  }

   update(allNpcsHappy) {
    if (!this.unlocked && allNpcsHappy) {
      this.unlocked = true;
    }
    if (!this.unlocked || this.collected) return;

    const now = performance.now();
    if (this.frames.length > 1 && now - this.lastFrameTime >= this.FRAME_DELAY) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }
  }

   draw(ctx) {
    if (!this.unlocked || this.collected) return;
    const img = this.frames[this.currentFrame] || this.frames[0];
    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    } else {
      ctx.fillStyle = "#e1f5fe";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}
