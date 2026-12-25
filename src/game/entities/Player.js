

 

// Jeda antar lemparan (ms), supaya nge-hold tombol lempar nggak nembak tiap frame.
const THROW_COOLDOWN_MS = 300;

export class Player {
   x = 130;
   y = 300;
   width = 280;
   height = 310;
   vx = 0;
   vy = 0;
   speed = 5; 
   jumpForce = -13;
   gravity = 0.3;
   grounded = false;
   facingRight = true; 
   canThrow = true;

  // Kue yang sedang dipegang player. null = tidak sedang pegang kue apapun.
  // Ambil kue baru (CakePickup) akan REPLACE total field ini, sisa kue lama hilang.
   heldCakeType = null;
   heldCakeCount = 0;

  // Object non-throwable (eskrim). Cuma bisa pegang 1, dan bukan "amunisi"
  // seperti kue -- cuma flag dibawa atau tidak.
   isHoldingIceCream = false;

   lastThrowTime = 0;

   state = "IDLE";
   isDead = false;
   isFinishedFrozen = false;
   isCutsceneFrozen = false;
   animations = {
    IDLE: [],
    WALK: [],
    JUMP: [],
    DEATH: []
  };
  
   currentFrame = 0;
   lastFrameTime = 0;
  
    DEFAULT_FRAME_DELAY = 250;
    DEATH_FRAME_DELAY = 100;

  constructor(spriteUrls) {
    (Object.keys(spriteUrls) ).forEach((stateKey) => {
      if (spriteUrls[stateKey]) {
        spriteUrls[stateKey].forEach((url) => {
          const img = new Image();
          img.src = url;
          this.animations[stateKey].push(img);
        });
      }
    });
    this.lastFrameTime = performance.now();
  }

   triggerDeath() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = "DEATH";
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
    this.vx = 0;
    this.vy = 0;
  }

  /**
   * Dipanggil begitu player nyentuh Finish Sign. Player FREEZE total di posisi
   * dia berada sekarang (x & y tidak berubah lagi, gravitasi diabaikan, input
   * diabaikan) -- tapi animasinya tetap muter WALK terus-terusan, jadi keliatan
   * kayak "jalan di tempat".
   */
   triggerFinish() {
    if (this.isFinishedFrozen || this.isDead) return;
    this.isFinishedFrozen = true;
    this.state = "WALK";
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
    this.vx = 0;
    this.vy = 0;
  }

  /**
   * Dipanggil begitu cutscene eskrim ke-trigger (player nyampe balik di
   * koordinat spawn sambil bawa eskrim). Player FREEZE TOTAL di posisi
   * sekarang (x & y tidak berubah, gravitasi & input diabaikan), dan diam
   * di frame IDLE (BUKAN loop WALK seperti triggerFinish()) -- sesuai
   * spek: "diam / posisi idle, gak bisa digerakkin".
   */
   triggerCutsceneFreeze() {
    if (this.isCutsceneFrozen || this.isDead || this.isFinishedFrozen) return;
    this.isCutsceneFrozen = true;
    this.state = "IDLE";
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
    this.vx = 0;
    this.vy = 0;
  }

   update(keys) {
    if (this.isCutsceneFrozen) {
      // Sama seperti isFinishedFrozen: x & y sengaja tidak disentuh.
      // Animasi IDLE tetap muter pelan (nafas dsb), tapi tidak "jalan di tempat".
      const idleAnim = this.animations["IDLE"];
      const now = performance.now();
      if (idleAnim && idleAnim.length > 1 && now - this.lastFrameTime >= this.DEFAULT_FRAME_DELAY) {
        this.currentFrame = (this.currentFrame + 1) % idleAnim.length;
        this.lastFrameTime = now;
      }
      return;
    }

    if (this.isDead) {
      const deathAnim = this.animations["DEATH"];
      const now = performance.now();

      // Perbaikan: Jalankan pergantian frame DEATH berdasarkan DEATH_FRAME_DELAY
      if (deathAnim && deathAnim.length > 1 && now - this.lastFrameTime >= this.DEATH_FRAME_DELAY) {
        if (this.currentFrame < deathAnim.length - 1) {
          this.currentFrame += 1; // Lanjut ke frame kematian berikutnya
          this.lastFrameTime = now;
        }
        // Jika sudah di frame terakhir, diam di frame terakhir (tidak di-reset)
      }
      return; 
    }

    if (this.isFinishedFrozen) {
      // Posisi (x & y) SENGAJA tidak disentuh sama sekali di sini -- itu
      // intinya "freeze". Cuma animasi WALK yang terus di-loop biar keliatan
      // kayak lagi jalan di tempat.
      const walkAnim = this.animations["WALK"];
      const now = performance.now();
      if (walkAnim && walkAnim.length > 1 && now - this.lastFrameTime >= this.DEFAULT_FRAME_DELAY) {
        this.currentFrame = (this.currentFrame + 1) % walkAnim.length;
        this.lastFrameTime = now;
      }
      return;
    }

    this.vx = 0;
    if (keys.left) {
      this.vx = -this.speed;
      this.facingRight = false;
    }
    if (keys.right) {
      this.vx = this.speed;
      this.facingRight = true;
    }

    this.x += this.vx;
    this.vy += this.gravity;
    this.y += this.vy;

    let nextState = "IDLE";
    if (!this.grounded) {
      nextState = "JUMP";
    } else if (this.vx !== 0) {
      nextState = "WALK";
    } else {
      nextState = "IDLE";
    }

    if (this.state !== nextState) {
      this.state = nextState;
      this.currentFrame = 0;
      this.lastFrameTime = performance.now();
    }

    const currentAnim = this.animations[this.state];
    const now = performance.now();

    if (currentAnim && currentAnim.length > 1 && now - this.lastFrameTime >= this.DEFAULT_FRAME_DELAY) {
      this.currentFrame = (this.currentFrame + 1) % currentAnim.length;
      this.lastFrameTime = now;
    }
  }

  /**
   * Dipanggil ketika player menabrak/berjalan ke atas sebuah CakePickup.
   * Kue yang sedang dipegang (tipe apapun & berapapun sisanya) HILANG TOTAL,
   * diganti penuh dengan tipe & jumlah kue yang baru diambil ini.
   */
   holdCake(type, amount) {
    this.heldCakeType = type;
    this.heldCakeCount = amount;
  }

  /** Cek apakah player sedang boleh melempar (ada stok + sudah lewat cooldown). */
   canThrowNow() {
    if (!this.heldCakeType || this.heldCakeCount <= 0) return false;
    return performance.now() - this.lastThrowTime >= THROW_COOLDOWN_MS;
  }

  /**
   * Konsumsi 1 kue dari stok yang sedang dipegang (dipanggil sekali per
   * lemparan, TERMASUK untuk "triple at once" yang menembakkan 3 kue
   * sekaligus namun cuma mengurangi stok sebanyak 1).
   * Return tipe kue yang baru saja dilempar, atau null kalau tidak bisa lempar.
   */
   consumeThrow() {
    if (!this.canThrowNow() || !this.heldCakeType) return null;
    const type = this.heldCakeType;
    this.heldCakeCount -= 1;
    this.lastThrowTime = performance.now();
    return type;
  }

   resetPosition(newX, newY) {
    this.x = newX;
    if (newY !== undefined) this.y = newY;
    this.vy = 0;
  }

  // Kalau false, draw() tidak menggambar apa-apa. Dipakai cutscene eskrim
  // buat menyembunyikan sprite normal Player saat digantikan sprite
  // "menerkam" (CircusBabyAttack), lalu disembunyikan total setelah selesai.
   visible = true;

   draw(ctx) {
    if (!this.visible) return;
    const currentAnim = this.animations[this.state];
    const activeImage = currentAnim && currentAnim.length > 0 ? (currentAnim[this.currentFrame] || currentAnim[0]) : null;

    ctx.save();
    
    if (activeImage && activeImage.complete && activeImage.naturalWidth !== 0) {
      if (!this.facingRight) {
        ctx.scale(-1, 1);
        ctx.drawImage(activeImage, -this.x - this.width, this.y, this.width, this.height);
      } else {
        ctx.drawImage(activeImage, this.x, this.y, this.width, this.height);
      }
    } else {
      ctx.fillStyle = this.isDead ? "#555555" : "#e53935";
      ctx.fillRect(this.x + 10, this.y + 35, this.width - 20, this.height - 35);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(this.x + 20, this.y + 5, this.width - 40, 35);
    }
    
    ctx.restore();
  }
}
