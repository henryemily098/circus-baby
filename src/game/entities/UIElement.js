/**
 * Semua elemen UI di sini digambar dalam SCREEN SPACE (nempel di kamera),
 * BUKAN world space -- artinya jangan di-draw di dalam blok
 * ctx.translate(-cameraX, 0) yang dipakai buat player/NPC/dsb. Panggil
 * draw()-nya di luar blok itu, sama seperti teks SCORE / timer yang sudah
 * ada di Minigames.tsx.
 */






/**
 * Elemen UI berupa gambar PNG, bisa 1 frame (statis) atau banyak frame (animated).
 */
export class UIImageElement {
   x;
   y;
   width;
   height;
   visible = true;

   frames = [];
   currentFrame = 0;
   lastFrameTime = 0;
    frameDelay;

  constructor(x, y, width, height, spriteSet) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.frameDelay = spriteSet.frameDelay ?? 250;

    spriteSet.frames.forEach((url) => {
      const img = new Image();
      img.src = url;
      this.frames.push(img);
    });
    this.lastFrameTime = performance.now();
  }

   update() {
    if (!this.visible || this.frames.length <= 1) return;
    const now = performance.now();
    if (now - this.lastFrameTime >= this.frameDelay) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }
  }

  /** Ganti seluruh set frame (misalnya buat swap icon kue sesuai tipe yang sedang dipegang). */
   setFrames(urls) {
    this.frames = urls.map((url) => {
      const img = new Image();
      img.src = url;
      return img;
    });
    this.currentFrame = 0;
    this.lastFrameTime = performance.now();
  }

   draw(ctx) {
    if (!this.visible) return;
    const img = this.frames[this.currentFrame] || this.frames[0];
    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    }
  }
}







/**
 * Elemen UI berupa teks, nempel di kamera. `getText()` dipanggil tiap frame
 * supaya bisa dinamis (misal jumlah kue tersisa, waktu, dsb) tanpa harus
 * bikin instance baru terus.
 */
export class UITextElement {
   x;
   y;
   visible = true;
   getText;
   style;

  constructor(x, y, getText, style = {}) {
    this.x = x;
    this.y = y;
    this.getText = getText;
    this.style = {
      font: style.font ?? "bold 18px monospace",
      color: style.color ?? "#ffffff",
      align: style.align ?? "left",
    };
  }

   draw(ctx) {
    if (!this.visible) return;
    ctx.save();
    ctx.font = this.style.font;
    ctx.fillStyle = this.style.color;
    ctx.textAlign = this.style.align;
    ctx.fillText(this.getText(), this.x, this.y);
    ctx.restore();
  }
}

/**
 * Wadah simpel buat kelola semua elemen UI sekaligus (update + draw semuanya).
 */
export class UIManager {
   images = [];
   texts = [];

   addImage(el) {
    this.images.push(el);
    return el;
  }

   addText(el) {
    this.texts.push(el);
    return el;
  }

   update() {
    this.images.forEach((el) => el.update());
  }

  /** Panggil di LUAR ctx.translate(-cameraX, 0), sama seperti UI score/timer bawaan. */
   draw(ctx) {
    this.images.forEach((el) => el.draw(ctx));
    this.texts.forEach((el) => el.draw(ctx));
  }
}
