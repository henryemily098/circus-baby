/**
 * Animasi "menerkam" Circus Baby di cutscene eskrim. 16 frame, dimainkan
 * SEKALI SAJA dari frame index 0 s/d 15, TIDAK DI-LOOP. Begitu frame ke-16
 * (index 15) selesai ditampilkan selama frameDelayMs, animasi dianggap
 * selesai (isFinished() true) dan draw() otomatis tidak menggambar apa-apa
 * lagi (hilang total dari layar).
 *
 * Berbasis WAKTU (performance.now()), bukan "per tick render", supaya
 * total durasi 16 frame konsisten walau framerate browser berbeda-beda.
 */
export class CircusBabyAttack {
   frames = [];
   currentFrame = 0;
   lastFrameTime = 0;
   finished = false;
    frameDelayMs;

  constructor(spriteUrls, frameDelayMs) {
    spriteUrls.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frames.push(img);
    });
    this.frameDelayMs = frameDelayMs;
  }

  /** Panggil ini pas mulai stage attack di cutscene. */
   start() {
    this.currentFrame = 0;
    this.finished = false;
    this.lastFrameTime = performance.now();
  }

   isFinished() {
    return this.finished;
  }

   getCurrentFrameIndex() {
    return this.currentFrame;
  }

  /**
   * Dipanggil tiap tick update selama stage attack berlangsung. Majuin
   * frame berdasarkan waktu yang sudah lewat. Begitu currentFrame mencapai
   * frame terakhir (index length-1) DAN durasi frame terakhir itu juga
   * sudah lewat, baru finished di-set true (jadi frame ke-16 sempat
   * kelihatan dulu sebelum animasinya dianggap kelar & hilang).
   */
   update() {
    if (this.finished || this.frames.length === 0) return;

    const now = performance.now();
    if (now - this.lastFrameTime < this.frameDelayMs) return;

    if (this.currentFrame < this.frames.length - 1) {
      this.currentFrame += 1;
      this.lastFrameTime = now;
    } else {
      // Sudah di frame terakhir dan durasinya juga sudah habis -> selesai.
      this.finished = true;
    }
  }

   draw(
    ctx,
    x,
    y,
    width,
    height,
    facingRight
  ) {
    if (this.finished) return; // frame ke-16 selesai -> hilang total dari layar

    const img = this.frames[this.currentFrame];
    if (!img) return;

    ctx.save();
    if (img.complete && img.naturalWidth !== 0) {
      if (!facingRight) {
        ctx.scale(-1, 1);
        ctx.drawImage(img, -x - width, y, width, height);
      } else {
        ctx.drawImage(img, x, y, width, height);
      }
    } else {
      ctx.fillStyle = "#333333";
      ctx.fillRect(x, y, width, height);
    }
    ctx.restore();
  }
}
