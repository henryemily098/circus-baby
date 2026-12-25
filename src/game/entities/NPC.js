

/**
 * State animasi NPC.
 * - CASUAL   : default, selalu menghadap ke arah player berada (kiri/kanan).
 * - RECEIVING: transient, dipicu SEKALI setiap kue (single/triple) nyampe.
 *              Setelah animasi ini selesai diputar, NPC balik ke CASUAL
 *              (kalau belum genap 2 kue) atau lanjut ke HAPPY (kalau sudah genap 2).
 * - HAPPY    : final state, NPC sudah kenyang & bahagia. Permanen, tidak balik lagi.
 */
 















/**
 * Berapa kue (single/triple) dibutuhkan biar NPC ini nyampe HAPPY.
 * Kue tipe "multiple" bypass angka ini sepenuhnya (langsung HAPPY, lihat method feed()).
 */
const CAKES_REQUIRED_FOR_HAPPY = 2;

export class NPC {
    id;
   x;
   y;
   width;
   height;

   state = "CASUAL";
   fedCount = 0;
   facingRight = true;

   animations = {
    CASUAL: [],
    RECEIVING: [],
    HAPPY: [],
  };

   currentFrame = 0;
   lastFrameTime = 0;

  // Delay ganti-frame per state. RECEIVING sengaja lebih cepat karena cuma
  // animasi transisi singkat (nerima kue), bukan idle loop yang lama.
    CASUAL_FRAME_DELAY = 250;
    RECEIVING_FRAME_DELAY = 90;
    HAPPY_FRAME_DELAY = 250;

  constructor(spawn, spriteUrls) {
    this.id = spawn.id;
    this.x = spawn.x;
    this.y = spawn.y;
    this.width = spawn.width;
    this.height = spawn.height;

    (Object.keys(spriteUrls) ).forEach((stateKey) => {
      spriteUrls[stateKey].forEach((url) => {
        const img = new Image();
        img.src = url;
        this.animations[stateKey].push(img);
      });
    });

    this.lastFrameTime = performance.now();
  }

   isHappy() {
    return this.state === "HAPPY";
  }

   getState() {
    return this.state;
  }

   getFedCount() {
    return this.fedCount;
  }

   getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  /**
   * Dipanggil ketika sebuah cake projectile mengenai NPC ini.
   * @param byType tipe kue yang mengenai ("single" | "triple" | "multiple")
   */
   feed(byType) {
    if (this.state === "HAPPY") return; // sudah happy, kue tambahan tidak ngefek

    if (byType === "multiple") {
      // Kue "multiple" LANGSUNG ke happy state, tanpa trigger desain nerima kue,
      // dan tidak peduli sudah berapa kali NPC ini kena kue sebelumnya.
      this.fedCount = CAKES_REQUIRED_FOR_HAPPY;
      this.setState("HAPPY");
      return;
    }

    // single & triple: normal flow lewat state RECEIVING dulu.
    this.fedCount += 1;
    this.setState("RECEIVING");
  }

   setState(next) {
    if (this.state === next) return;
    this.state = next;
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
  }

  /**
   * @param playerX posisi X world player, dipakai buat nentuin arah hadap NPC
   *                saat CASUAL (selalu ngehadap ke player).
   */
   update(playerX) {
    // NPC yang sudah HAPPY tetap boleh update arah hadap kalau mau,
    // tapi biasanya sprite HAPPY tidak butuh directional facing.
    if (this.state === "CASUAL") {
      const npcCenter = this.x + this.width / 2;
      this.facingRight = playerX >= npcCenter;
    }

    const now = performance.now();
    const currentAnim = this.animations[this.state];
    if (!currentAnim || currentAnim.length === 0) return;

    if (this.state === "RECEIVING") {
      const delay = this.RECEIVING_FRAME_DELAY;
      if (now - this.lastFrameTime >= delay) {
        if (this.currentFrame < currentAnim.length - 1) {
          this.currentFrame += 1;
          this.lastFrameTime = now;
        } else {
          // Animasi RECEIVING selesai diputar penuh sekali -> tentukan next state.
          if (this.fedCount >= CAKES_REQUIRED_FOR_HAPPY) {
            this.setState("HAPPY");
          } else {
            this.setState("CASUAL");
          }
        }
      }
      return;
    }

    const delay = this.state === "HAPPY" ? this.HAPPY_FRAME_DELAY : this.CASUAL_FRAME_DELAY;
    if (currentAnim.length > 1 && now - this.lastFrameTime >= delay) {
      this.currentFrame = (this.currentFrame + 1) % currentAnim.length;
      this.lastFrameTime = now;
    }
  }

  /**
   * Dipanggil di dalam blok ctx.translate(-cameraX, 0) yang sama dengan Player,
   * supaya posisinya konsisten di world space.
   */
   draw(ctx) {
    const currentAnim = this.animations[this.state];
    const activeImage =
      currentAnim && currentAnim.length > 0 ? currentAnim[this.currentFrame] || currentAnim[0] : null;

    ctx.save();

    if (activeImage && activeImage.complete && activeImage.naturalWidth !== 0) {
      if (!this.facingRight) {
        ctx.scale(-1, 1);
        ctx.drawImage(activeImage, -this.x - this.width, this.y, this.width, this.height);
      } else {
        ctx.drawImage(activeImage, this.x, this.y, this.width, this.height);
      }
    } else {
      // Fallback placeholder kalau sprite belum di-load / belum diisi.
      ctx.fillStyle = this.state === "HAPPY" ? "#4caf50" : "#ffb300";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    ctx.restore();
  }
}
