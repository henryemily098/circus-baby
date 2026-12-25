 














/**
 * Sign di ujung map. Default UNFINISHED, berubah ke FINISHED (dan mengakhiri
 * permainan) begitu player menyentuhnya. Bisa ditaruh lebih dari satu di map
 * (misal ada beberapa jalur / ujung map) -- makanya butuh `id` unik.
 */
export class FinishSign {
    id;
   x;
   y;
   width;
   height;

   state = "UNFINISHED";
   triggered = false;

   animations = {
    UNFINISHED: [],
    FINISHED: [],
  };
   currentFrame = 0;
   lastFrameTime = 0;
    FRAME_DELAY;

  /**
   * @param frameDelay ms per pergantian frame animasi (UNFINISHED & FINISHED).
   *                    Kecilin buat animasi lebih cepat, gedein buat lebih lambat.
   *                    Default 200ms kalau tidak diisi.
   */
  constructor(spawn, spriteUrls, frameDelay = 200) {
    this.id = spawn.id;
    this.x = spawn.x;
    this.y = spawn.y;
    this.width = spawn.width;
    this.height = spawn.height;
    this.FRAME_DELAY = frameDelay;

    (Object.keys(spriteUrls) ).forEach((stateKey) => {
      spriteUrls[stateKey].forEach((url) => {
        const img = new Image();
        img.src = url;
        this.animations[stateKey].push(img);
      });
    });
    this.lastFrameTime = performance.now();
  }

   getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

   isFinished() {
    return this.state === "FINISHED";
  }

  /**
   * Cek jarak dengan player (bukan overlap kotak penuh -- biar nggak
   * kepicu cuma gara-gara ujung hitbox player yang gede nyenggol dikit,
   * sama kayak pola CAKE_PICKUP_RANGE). Return true SEKALI SAJA tepat pada
   * frame ketika sign ini baru saja berubah jadi FINISHED (buat dipakai
   * men-trigger "game selesai" cuma sekali, bukan tiap frame selama player
   * ada di dalam range).
   *
   * @param range jarak maksimal (titik tengah player ke titik tengah sign) supaya dianggap "nyentuh".
   */
   checkTouch(
    playerBounds,
    range
  ) {
    if (this.triggered) return false;

    const b = this.getBounds();
    const playerCenterX = playerBounds.x + playerBounds.width / 2;
    const playerCenterY = playerBounds.y + playerBounds.height / 2;
    const signCenterX = b.x + b.width / 2;
    const signCenterY = b.y + b.height / 2;
    const dx = playerCenterX - signCenterX;
    const dy = playerCenterY - signCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance > range) return false;

    this.triggered = true;
    this.state = "FINISHED";
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
    return true;
  }

   update() {
    const now = performance.now();
    const currentAnim = this.animations[this.state];
    if (currentAnim && currentAnim.length > 1 && now - this.lastFrameTime >= this.FRAME_DELAY) {
      this.currentFrame = (this.currentFrame + 1) % currentAnim.length;
      this.lastFrameTime = now;
    }
  }

   draw(ctx) {
    const currentAnim = this.animations[this.state];
    const img = currentAnim && currentAnim.length > 0 ? currentAnim[this.currentFrame] || currentAnim[0] : null;

    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    } else {
      ctx.fillStyle = this.state === "FINISHED" ? "#4caf50" : "#9e9e9e";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}
