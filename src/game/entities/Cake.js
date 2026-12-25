

 

/**
 * Berapa kue didapat sekaligus ketika player pick-up satu stack tipe ini.
 * "Triple at once" tetap dihitung 1 per lemparan (bukan 3), makanya angkanya 4,
 * bukan 4x3=12.
 */
export const CAKE_STOCK_AMOUNT = {
  single: 10,
  triple: 4,
  multiple: 3,
};

export const CAKE_PROJECTILE_SPEED = 14;
export const CAKE_PROJECTILE_SIZE = 140;

// Jarak maksimal (dari titik tengah player ke titik tengah stack kue) supaya
// player bisa pick-up. Diukur dalam pixel world-space. Kecilin angka ini
// kalau mau player harus lebih deket dulu baru bisa ambil.
export const CAKE_PICKUP_RANGE = 150;

// Jarak maksimal (dari titik tengah cake projectile ke titik tengah NPC) supaya
// NPC dianggap "kena" kue itu dan di-feed. Kecilin angka ini kalau mau kue
// harus lebih pas/deket dulu baru NPC ke-feed.
export const CAKE_FEED_RANGE = 100;

// Seberapa jauh titik SPAWN kue didorong ke depan dari ujung hitbox player
// (searah lempar). Default 0 = kue muncul persis di ujung player, yang bisa
// bikin kue "lewat" tanpa kena kalau NPC pas nempel banget di situ (titik
// spawn jadi kejauhan dari titik TENGAH NPC, keluar dari CAKE_FEED_RANGE).
// Naikin angka ini biar titik spawn lebih masuk ke arah NPC.
export const CAKE_THROW_SPAWN_OFFSET_X = -200;

// Sudut kemiringan lemparan "triple at once" (derajat), relatif ke arah datar.
// Tembakan atas = -TRIPLE_THROW_ANGLE_DEGREES, tembakan bawah = +TRIPLE_THROW_ANGLE_DEGREES.
// Ganti angka ini aja kalau mau kemiringannya beda (misal 30 buat lebih landai).
export const TRIPLE_THROW_ANGLE_DEGREES = 20;

const TRIPLE_THROW_ANGLE_RAD = (TRIPLE_THROW_ANGLE_DEGREES * Math.PI) / 180;
const SIN_TRIPLE_ANGLE = Math.sin(TRIPLE_THROW_ANGLE_RAD);
const COS_TRIPLE_ANGLE = Math.cos(TRIPLE_THROW_ANGLE_RAD);

















/**
 * Object kue fisik yang nongkrong di map, harus didatangi player dulu (jalan
 * ke atasnya) sebelum bisa dilempar. Begitu diambil, sisa kue yang SEDANG
 * dipegang player (tipe apapun itu) akan hilang total dan diganti penuh
 * dengan tipe kue yang baru diambil ini.
 */
export class CakePickup {
    id;
    cakeType;
   x;
   y;
   width;
   height;
   collected = false;

   frames = [];
   currentFrame = 0;
   lastFrameTime = 0;
    FRAME_DELAY = 250;

  constructor(spawn, spriteUrls) {
    this.id = spawn.id;
    this.cakeType = spawn.cakeType;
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

   update() {
    if (this.collected) return;
    const now = performance.now();
    if (this.frames.length > 1 && now - this.lastFrameTime >= this.FRAME_DELAY) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }
  }

   draw(ctx) {
    if (this.collected) return;
    const img = this.frames[this.currentFrame] || this.frames[0];
    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    } else {
      ctx.fillStyle = "#f06292";
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}

/**
 * Satu kue yang sedang terbang di udara setelah dilempar.
 * SEMUA tipe kue hilang begitu keluar dari area yang keliatan kamera (frame
 * yang lagi disorot) -- ini berlaku universal, bukan cuma buat "multiple".
 * - single / triple : "piercing" = false -> hilang begitu kena 1 NPC (mana
 *                      duluan: kena NPC, atau keluar frame kamera).
 * - multiple        : "piercing" = true  -> tembus banyak NPC sekaligus, langsung
 *                      men-set NPC yang kena ke HAPPY (lihat NPC.feed()), dan
 *                      TIDAK hilang pas nabrak NPC -- cuma hilang kalau sudah
 *                      keluar dari frame kamera.
 */
export class CakeProjectile {
   x;
   y;
   width = CAKE_PROJECTILE_SIZE;
   height = CAKE_PROJECTILE_SIZE;
   vx;
   vy;
    cakeType;
    piercing;
   alive = true;

   hitNpcIds = new Set();
   frames = [];
   currentFrame = 0;
   lastFrameTime = 0;
    FRAME_DELAY = 100;

  constructor(x, y, vx, vy, cakeType, spriteUrls) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.cakeType = cakeType;
    this.piercing = cakeType === "multiple";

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
   * @param cameraX     posisi kamera sekarang (world space), buat cek visibilitas.
   * @param screenWidth lebar layar, buat cek visibilitas "multiple" cake.
   */
   update(cameraX, screenWidth) {
    if (!this.alive) return;

    this.x += this.vx;
    this.y += this.vy;

    const now = performance.now();
    if (this.frames.length > 1 && now - this.lastFrameTime >= this.FRAME_DELAY) {
      this.currentFrame = (this.currentFrame + 1) % this.frames.length;
      this.lastFrameTime = now;
    }

    // Semua tipe kue (single/triple/multiple) hilang begitu keluar dari area
    // yang keliatan kamera -- bukan cuma "multiple". Buat single/triple ini
    // biasanya jarang kena (soalnya normalnya udah hilang duluan pas nabrak
    // NPC pertama), tapi kalau lemparannya meleset dan nggak kena siapa-siapa,
    // dia harus tetap lenyap pas keluar frame, bukan lanjut terbang ke frame
    // sebelah dan nyasar ngasih makan NPC di sana.
    const screenX = this.x - cameraX;
    if (screenX + this.width < 0 || screenX > screenWidth) {
      this.alive = false;
    }
  }

  /**
   * Cek & proses tabrakan dengan satu NPC.
   * Return true kalau projectile ini BERHASIL memberi makan NPC barusan
   * (dipakai caller buat, misalnya, mainin sound effect NPC nerima kue).
   */
   tryFeed(npc) {
    if (!this.alive) return false;
    if (npc.isHappy()) return false; // NPC yang sudah happy tidak perlu diberi lagi
    if (this.hitNpcIds.has(npc.id)) return false; // piercing cake: jangan feed NPC yang sama 2x

    const a = this.getBounds();
    const b = npc.getBounds();
    const projCenterX = a.x + a.width / 2;
    const projCenterY = a.y + a.height / 2;
    const npcCenterX = b.x + b.width / 2;
    const npcCenterY = b.y + b.height / 2;
    const dx = projCenterX - npcCenterX;
    const dy = projCenterY - npcCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > CAKE_FEED_RANGE) return false;

    npc.feed(this.cakeType);
    this.hitNpcIds.add(npc.id);

    if (!this.piercing) {
      this.alive = false; // single/triple: hilang begitu kena NPC pertama
    }

    return true;
  }

   draw(ctx) {
    if (!this.alive) return;
    const img = this.frames[this.currentFrame] || this.frames[0];
    ctx.save();
    if (img && img.complete && img.naturalWidth !== 0) {
      ctx.drawImage(img, this.x, this.y, this.width, this.height);
    } else {
      ctx.fillStyle = "#ffca28";
      ctx.beginPath();
      ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Helper murni buat menghitung vector arah lemparan kue "triple at once":
 * datar, TRIPLE_THROW_ANGLE_DEGREES ke atas, dan TRIPLE_THROW_ANGLE_DEGREES
 * ke bawah -- relatif ke arah hadap player (facingRight).
 */
export function getTripleThrowVectors(facingRight, speed) {
  const dir = facingRight ? 1 : -1;
  return [
    { vx: speed * dir, vy: 0 }, // datar
    { vx: speed * dir * COS_TRIPLE_ANGLE, vy: -speed * SIN_TRIPLE_ANGLE }, // ke atas
    { vx: speed * dir * COS_TRIPLE_ANGLE, vy: speed * SIN_TRIPLE_ANGLE }, // ke bawah
  ];
}
