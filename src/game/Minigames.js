import { useEffect, useRef } from "react";
import { Background } from "./entities/Background";
import { Platforms } from "./entities/Platforms";
import { Player } from "./entities/Player";
import { NPC } from "./entities/NPC";
import { CakePickup, CakeProjectile, CAKE_STOCK_AMOUNT, CAKE_PROJECTILE_SPEED, CAKE_PROJECTILE_SIZE, CAKE_PICKUP_RANGE, CAKE_THROW_SPAWN_OFFSET_X, getTripleThrowVectors } from "./entities/Cake";

import { IceCream } from "./entities/IceCream";
import { Elizabeth } from "./entities/Elizabeth";
import { CircusBabyAttack } from "./entities/CircusBabyAttack";
import { FinishSign } from "./entities/FinishSign";
import { UIManager, UITextElement, UIImageElement } from "./entities/UIElement";
import {
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    AUDIO_BGM_URL,
    AUDIO_BGM_2_URL,
    AUDIO_CAKE_THROW_URL,
    AUDIO_CAKE_FEED_URL,
    AUDIO_CAKE_PICKUP_URL,
    AUDIO_DEATH_URL,
    AUDIO_JUMP_URL,
    AUDIO_LAND_URL,
    PLAYER_SPRITES,
    BACKGROUND_FRAMES,
    BACKGROUND_WORLD_WIDTH,
    BACKGROUND_NATIVE_HEIGHT,
    PLATFORM_FRAMES,
    PLATFORM_WORLD_WIDTH,
    PLATFORM_NATIVE_HEIGHT,
    WORLD_PLATFORM_COLLIDERS,
    WORLD_DECOR_OBJECTS,
    SCREEN_TRANSITION_PAN_SPEED,
    SCREEN_TRANSITION_PLAYER_SPEED_RATIO,
    NPC_SPRITES,
    NPC_SPAWNS,
    CAKE_SPRITES,
    CAKE_PICKUP_SPAWNS,
    ICE_CREAM_SPRITES,
    ICE_CREAM_SPAWN,
    ICE_CREAM_CUTSCENE_SCREEN_INDEX,
    ICE_CREAM_CUTSCENE_TRIGGER_X,
    ICE_CREAM_PICKUP_RANGE,
    FINISH_SIGN_SPRITES,
    FINISH_SIGN_SPAWNS,
    FINISH_SIGN_FRAME_DELAY_MS,
    FINISH_SIGN_TOUCH_RANGE,
    AUDIO_FINISH_URL,
    FINISH_HOLD_DURATION_MS,
    TIMER_TICK_MS_DEFAULT,
    TIMER_TICK_MS_AFTER_ICECREAM,
    UI_SPRITES,
    AUDIO_SCREAM_URL,
    SCREAM_AUDIO_DURATION_MS,
    CUTSCENE_POST_AUDIO_HOLD_MS,
    ICE_CREAM_DROP_SPEED,
    ICE_CREAM_DROP_DISTANCE,
    ICE_CREAM_DROP_WIDTH,
    ICE_CREAM_DROP_HEIGHT,
    ELIZABETH_SPRITES,
    ELIZABETH_WIDTH,
    ELIZABETH_HEIGHT,
    ELIZABETH_SPAWN_OFFSET_X,
    ELIZABETH_WALK_SPEED,
    ELIZABETH_FRAME_DELAY_MS,
    ELIZABETH_ATTACK_TRIGGER_OFFSET_X,
    CIRCUS_BABY_ATTACK_SPRITES,
    CIRCUS_BABY_ATTACK_FRAME_DELAY_MS,
    CIRCUS_BABY_ATTACK_PULL_FRAME_INDEX,
    CIRCUS_BABY_ATTACK_PULL_FRAME_INDEX_MAX,
} from "./assets";











export default function CircusBabyMinigames({
    canvasRef,
    onGameOver,
    onLevelComplete,
    onIceCreamCutscene,
}) {
    const gameStateRef = useRef({
        isRunning: false,
        isDead: false,
        timeLeft: 60,
        cameraX: 0,
        bgAnimIndex: 0,
        keys: { left: false, right: false },
        screenIndex: 0,
        isTransitioning: false,
        transitionTargetScreen: 0,
        transitionDirection: 1 ,
        isFinished: false,
        cutsceneTriggered: false,

        // --- Cutscene eskrim: Circus Baby memberi eskrim ke Elizabeth, lalu menerkamnya ---
        cutsceneStage: "NONE" 





,
        iceCreamDropX: 0,
        iceCreamDropStartY: 0,
        iceCreamDropY: 0,
        iceCreamLanded: false,
        lastProcessedAttackFrame: -1,
        screamStartTime: 0,
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        ctx.imageSmoothingEnabled = false;

        const bgm = new Audio(AUDIO_BGM_URL);
        bgm.loop = true;
        bgm.volume = 0.5;
        bgm.play().catch(() => console.log("Audio BGM menunggu interaksi user..."));

        const deathSound = new Audio(AUDIO_DEATH_URL);
        deathSound.volume = 0.6;

        const jumpSound = new Audio(AUDIO_JUMP_URL);
        jumpSound.volume = 0.5;

        const playJumpSound = () => {
            jumpSound.currentTime = 0; // Reset ke awal biar bisa dipanggil cepat saat spam loncat
            jumpSound.play().catch(() => console.log("Audio jump menunggu interaksi user..."));
        };

        const landSound = new Audio(AUDIO_LAND_URL); // <-- Inisialisasi audio land
        landSound.volume = 0.5;

        const playLandSound = () => {
            landSound.currentTime = 0;
            landSound.play().catch(() => console.log("Audio land menunggu interaksi user..."));
        };

        const cakeThrowSound = new Audio(AUDIO_CAKE_THROW_URL);
        cakeThrowSound.volume = 0.5;
        const playCakeThrowSound = () => {
            cakeThrowSound.currentTime = 0;
            cakeThrowSound.play().catch(() => console.log("Audio lempar kue menunggu interaksi user..."));
        };

        const cakeFeedSound = new Audio(AUDIO_CAKE_FEED_URL);
        cakeFeedSound.volume = 0.5;
        const playCakeFeedSound = () => {
            cakeFeedSound.currentTime = 0;
            cakeFeedSound.play().catch(() => console.log("Audio NPC nerima kue menunggu interaksi user..."));
        };

        const cakePickupSound = new Audio(AUDIO_CAKE_PICKUP_URL);
        cakePickupSound.volume = 0.5;
        const playCakePickupSound = () => {
            cakePickupSound.currentTime = 0;
            cakePickupSound.play().catch(() => console.log("Audio pickup kue menunggu interaksi user..."));
        };

        const background = new Background(BACKGROUND_FRAMES, BACKGROUND_WORLD_WIDTH, BACKGROUND_NATIVE_HEIGHT);
        const platforms = new Platforms(PLATFORM_FRAMES, PLATFORM_WORLD_WIDTH, PLATFORM_NATIVE_HEIGHT, WORLD_PLATFORM_COLLIDERS);
        const player = new Player(PLAYER_SPRITES);

        const npcs = NPC_SPAWNS.map((spawn) => new NPC(spawn, NPC_SPRITES));
        const cakePickups = CAKE_PICKUP_SPAWNS.map(
            (spawn) => new CakePickup(spawn, CAKE_SPRITES.PICKUP[spawn.cakeType])
        );
        let cakeProjectiles = [];
        const iceCream = new IceCream(ICE_CREAM_SPAWN, ICE_CREAM_SPRITES);

        // --- Cutscene eskrim ---
        // Elizabeth diinisialisasi di posisi (0,0) & disembunyikan dulu; posisi
        // & visibility sebenarnya baru di-set pas stage ICE_CREAM_DROP selesai
        // (lihat updateCutscene() di bawah).
        const elizabeth = new Elizabeth(
            { x: 0, y: 0, width: ELIZABETH_WIDTH, height: ELIZABETH_HEIGHT },
            ELIZABETH_SPRITES,
            ELIZABETH_FRAME_DELAY_MS
        );
        elizabeth.hide();

        const circusBabyAttack = new CircusBabyAttack(CIRCUS_BABY_ATTACK_SPRITES, CIRCUS_BABY_ATTACK_FRAME_DELAY_MS);

        const screamSound = new Audio(AUDIO_SCREAM_URL);
        screamSound.loop = false;
        screamSound.volume = 0.7;

        // Sprite eskrim yang "turun dari badan Circus Baby" -- reuse frame
        // pertama ICE_CREAM_SPRITES, bukan pakai instance class IceCream
        // (yang itu sudah "collected" begitu player mengambilnya).
        const droppedIceCreamImg = new Image();
        droppedIceCreamImg.src = UI_SPRITES.ICE_CREAM_ICON[0];

        const finishSigns = FINISH_SIGN_SPAWNS.map(
            (spawn) => new FinishSign(spawn, FINISH_SIGN_SPRITES, FINISH_SIGN_FRAME_DELAY_MS)
        );

        const ui = new UIManager();

        const controllerIcon = ui.addImage(
            new UIImageElement(
                30,
                30,
                206,
                138,
                {
                    frames: UI_SPRITES.CONTROLLER_ICON
                }
            )
        );
        controllerIcon.visible = true;

        // Icon kue kecil di kiri atas, di sebelah kiri teks jumlah kue.
        // Frame-nya diganti dinamis sesuai tipe kue yang lagi dipegang (lihat update() di bawah).
        const cakeIcon = ui.addImage(new UIImageElement(canvas.width - 150, 15, 100, 100, { frames: [] }));
        cakeIcon.visible = false;
        let lastCakeIconType = null;

        const heldCakeText = ui.addText(
            new UITextElement(
                canvas.width - 70,
                85,
                () => `${player.heldCakeCount}`,
                { font: "bold 50px monospace", color: "#ffffff" }
            )
        );

        // Icon eskrim di kanan atas, cuma kelihatan kalau player lagi bawa eskrim.
        const iceCreamIcon = ui.addImage(
            new UIImageElement(canvas.width - 150, 15, 100, 100, { frames: UI_SPRITES.ICE_CREAM_ICON })
        );
        iceCreamIcon.visible = false;

        const heldIceCreamText = ui.addText(
            new UITextElement(
                canvas.width - 70,
                85,
                () => "1",
                { font: "bold 50px monospace", color: "#ffffff" }
            )
        );
        heldIceCreamText.visible = false;

        const bgm2 = new Audio(AUDIO_BGM_2_URL);
        bgm2.loop = true;
        bgm2.volume = 0.5;

        // Audio Finish Sign: NO LOOP, diputar sekali gantiin BGM pas player nyentuh sign.
        const finishSound = new Audio(AUDIO_FINISH_URL);
        finishSound.loop = false;
        finishSound.volume = 0.6;

        const platformWorldWidth = platforms.getWorldWidth();
        const backgroundWorldWidth = background.getWorldWidth();

        const maxPlatformScroll = Math.max(0, platformWorldWidth - canvas.width);
        const maxBackgroundScroll = Math.max(0, backgroundWorldWidth - canvas.width);
        const parallaxRatio = maxPlatformScroll > 0 ? maxBackgroundScroll / maxPlatformScroll : 0;

        const screenWidth = canvas.width;
        const totalScreens = Math.max(1, Math.round(platformWorldWidth / screenWidth));

        const getScreenIndexForPlayer = () => {
            const centerX = player.x + player.width / 2;
            const raw = Math.floor(centerX / screenWidth);
            return Math.min(totalScreens - 1, Math.max(0, raw));
        };

        const state = gameStateRef.current;
        state.isRunning = true;
        state.isDead = false;
        state.timeLeft = 60;
        state.cameraX = 0;
        state.bgAnimIndex = 0;
        state.screenIndex = 0;
        state.isTransitioning = false;
        state.transitionTargetScreen = 0;

        const triggerDeath = () => {
            if (state.isDead) return;
            state.isDead = true;

            bgm.pause();
            bgm2.pause();
            bgm.currentTime = 0;
            bgm2.currentTime = 0;
            deathSound.play().catch(() => console.log("Audio death dimuat..."));

            player.triggerDeath();

            endTimeoutId = setTimeout(() => {
                state.isRunning = false;
                onGameOver();
            }, 2000);
        };

        const triggerFinish = () => {
            if (state.isFinished || state.isDead) return;
            state.isFinished = true;

            // INI PERBAIKAN UTAMA: sebelumnya player nggak pernah di-freeze
            // secara eksplisit, jadi gravitasi & gerak masih jalan padahal
            // collision pass sudah nggak diproses lagi -> keliatan "jatuh
            // tembus platform". Sekarang posisi player dibekukan total di
            // Player.triggerFinish(), animasi tetap WALK (jalan di tempat).
            player.triggerFinish();

            bgm.pause();
            bgm2.pause();

            finishSound.currentTime = 0;
            finishSound.play().catch(() => console.log("Audio finish menunggu interaksi user..."));

            endTimeoutId = setTimeout(() => {
                state.isRunning = false;
                if (onLevelComplete) {
                    onLevelComplete();
                } else {
                    onGameOver();
                }
            }, FINISH_HOLD_DURATION_MS);
        };

        // ----------------------------------------------------------------
        // CUTSCENE ESKRIM: Circus Baby ngasih eskrim ke Elizabeth, lalu
        // menerkamnya. Di-trigger sekali begitu player (bawa eskrim) balik
        // ke koordinat spawn (lihat pemanggilan startIceCreamCutscene() di
        // dalam update() paling bawah).
        // ----------------------------------------------------------------
        const startIceCreamCutscene = () => {
            if (state.cutsceneTriggered) return;
            state.cutsceneTriggered = true;
            state.cutsceneStage = "ICE_CREAM_DROP";

            // Player diam total di posisi sekarang (idle, gak bisa digerakkan).
            player.triggerCutsceneFreeze();
            // Circus Baby menghadap ke arah Elizabeth datang. Balik jadi false
            // di sini kalau di world Anda Elizabeth malah muncul dari kiri.
            player.facingRight = false;

            // Titik mulai eskrim "turun dari badan" Circus Baby.
            state.iceCreamDropX = player.x - 15;
            state.iceCreamDropStartY = player.y + 35;
            state.iceCreamDropY = state.iceCreamDropStartY;
            state.iceCreamLanded = false;

            // Timer otomatis freeze -- dicek lewat state.cutsceneStage di
            // dalam startTimerInterval() (lihat interval-nya di bawah).
            onIceCreamCutscene?.();
        };

        const updateCutscene = () => {
            // Player tetap dipanggil update()-nya supaya animasi IDLE-nya jalan
            // (posisi x/y sendiri sudah di-freeze total di dalam Player).
            player.update({ left: false, right: false });

            const now = performance.now();

            if (state.cutsceneStage === "ICE_CREAM_DROP") {
                if (!state.iceCreamLanded) {
                    state.iceCreamDropY += ICE_CREAM_DROP_SPEED;
                    const targetY = state.iceCreamDropStartY + ICE_CREAM_DROP_DISTANCE;
                    if (state.iceCreamDropY >= targetY) {
                        state.iceCreamDropY = targetY;
                        state.iceCreamLanded = true;
                        playLandSound();
                    }
                } else {
                    // Eskrim sudah landed -> munculin Elizabeth, mulai dia jalan mendekat.
                    elizabeth.show();
                    elizabeth.setX(player.x + ELIZABETH_SPAWN_OFFSET_X);
                    elizabeth.y = player.y + player.height - ELIZABETH_HEIGHT;
                    state.cutsceneStage = "ELIZABETH_WALK";
                }
                return;
            }

            if (state.cutsceneStage === "ELIZABETH_WALK") {
                elizabeth.updateWalkAnimation();
                const targetX = player.x + ELIZABETH_ATTACK_TRIGGER_OFFSET_X;
                const arrived = elizabeth.walkTowards(targetX, ELIZABETH_WALK_SPEED);
                if (arrived) {
                    // Elizabeth sudah nyampe -> mulai animasi menerkam. Background
                    // full hitam & suara teriakan mulai DI SAAT YANG SAMA.
                    state.cutsceneStage = "ATTACK";
                    state.lastProcessedAttackFrame = -1;
                    circusBabyAttack.start();
                    player.visible = false; // digantikan sprite CircusBabyAttack

                    state.screamStartTime = now;
                    bgm2.pause();
                    screamSound.currentTime = 0;
                    screamSound.play().catch(() => console.log("Audio scream menunggu interaksi user..."));
                }
                return;
            }

            if (state.cutsceneStage === "ATTACK") {
                circusBabyAttack.update();
                const frameIdx = circusBabyAttack.getCurrentFrameIndex();

                // Tepat di frame ke-10 (index 9) dst: Elizabeth progresif "ketarik
                // masuk & dimakan" -- nempel ke posisi Circus Baby & tinggi
                // sprite-nya berkurang 10-15px tiap frame baru.
                if (
                    frameIdx >= CIRCUS_BABY_ATTACK_PULL_FRAME_INDEX &&
                    frameIdx !== state.lastProcessedAttackFrame
                ) {
                    state.lastProcessedAttackFrame = frameIdx;
                    elizabeth.setX(player.x);
                }

                if(frameIdx >= CIRCUS_BABY_ATTACK_PULL_FRAME_INDEX_MAX) {
                    elizabeth.hide();
                }

                if (circusBabyAttack.isFinished()) {
                    // Frame ke-16 selesai, TIDAK di-loop -> Circus Baby, Elizabeth,
                    // & eskrim yang tadi turun semua hilang total dari layar.
                    // Layar full gelap sampai audio teriakan (+ hold tambahan) kelar.
                    player.visible = false;
                    state.iceCreamLanded = false; // dipakai draw() utk stop gambar eskrim
                    state.cutsceneStage = "BLACKOUT";
                }
                return;
            }

            if (state.cutsceneStage === "BLACKOUT") {
                const totalHoldMs = SCREAM_AUDIO_DURATION_MS + CUTSCENE_POST_AUDIO_HOLD_MS;
                if (now - state.screamStartTime >= totalHoldMs) {
                    state.cutsceneStage = "DONE";
                    state.isRunning = false;
                    onGameOver();
                }
            }
        };

        const handleKeyDown = (e) => {
            if (state.isDead || state.isTransitioning || state.isFinished) return;
            if (state.cutsceneStage !== "NONE") return; // input diabaikan total selama cutscene eskrim
            if (e.key.toLowerCase() === "a" || e.key === "ArrowLeft") state.keys.left = true;
            if (e.key.toLowerCase() === "d" || e.key === "ArrowRight") state.keys.right = true;
            if (e.key.toLowerCase()=== "w" || e.key === "ArrowUp" || e.key === "Shift") {
                if (player.grounded) {
                    player.vy = player.jumpForce;
                    player.grounded = false;
                    playJumpSound();
                }
            }
            if (e.key === "/" || e.key === "?") {
                e.preventDefault();
                const thrownType = player.consumeThrow();
                if (!thrownType) return;

                playCakeThrowSound();

                const originY = player.y + player.height / 2 - 20;
                const originX = player.facingRight
                    ? player.x + player.width + CAKE_THROW_SPAWN_OFFSET_X
                    : player.x - CAKE_PROJECTILE_SIZE - CAKE_THROW_SPAWN_OFFSET_X;

                if (thrownType === "triple") {
                    getTripleThrowVectors(player.facingRight, CAKE_PROJECTILE_SPEED).forEach((vec) => {
                        cakeProjectiles.push(
                            new CakeProjectile(originX, originY, vec.vx, vec.vy, "triple", CAKE_SPRITES.PROJECTILE.triple)
                        );
                    });
                } else {
                    const dir = player.facingRight ? 1 : -1;
                    cakeProjectiles.push(
                        new CakeProjectile(
                            originX,
                            originY,
                            CAKE_PROJECTILE_SPEED * dir,
                            0,
                            thrownType,
                            CAKE_SPRITES.PROJECTILE[thrownType]
                        )
                    );
                }
            }
        };

        const handleKeyUp = (e) => {
            if (e.key.toLowerCase() === "a" || e.key === "ArrowLeft") state.keys.left = false;
            if (e.key.toLowerCase() === "d" || e.key === "ArrowRight") state.keys.right = false;
        };

        // Tombol dianggap dilepas kalau jendela kehilangan fokus
        const releaseKeys = () => {
            state.keys.left = false;
            state.keys.right = false;
        };
        let endTimeoutId; // dibatalkan kalau pemain keluar sebelum layar akhir muncul

        window.addEventListener("blur", releaseKeys);
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);

        let timerIntervalId;
        const startTimerInterval = (tickMs) => {
            clearInterval(timerIntervalId);
            timerIntervalId = setInterval(() => {
                if (!state.isRunning || state.isDead || state.isFinished) return;
                if (state.cutsceneStage !== "NONE") return; // timer freeze selama cutscene eskrim
                state.timeLeft -= 1;
                if (state.timeLeft <= 0) {
                    triggerDeath();
                }
            }, tickMs);
        };
        startTimerInterval(TIMER_TICK_MS_DEFAULT);

        const bgAnimationInterval = setInterval(() => {
            if (!state.isRunning) return;
            state.bgAnimIndex += 1;
        }, 500);

        let animationId;

        const update = () => {
            if (state.isDead || state.isFinished) {
                player.update(state.keys);
                // Animasi Finish Sign (state FINISHED, 4 frame) harus tetap jalan
                // walau player sudah freeze/mati -- baris ini letaknya di bawah
                // (sesudah early-return ini) di jalur normal, jadi kalau nggak
                // dipanggil di sini juga, frame-nya kebekukan begitu isFinished true.
                finishSigns.forEach((sign) => sign.update());
                return;
            }

            if (state.cutsceneStage !== "NONE") {
                updateCutscene();
                return;
            }

            const effectiveKeys = state.isTransitioning
                ? {
                    left: state.transitionDirection === -1,
                    right: state.transitionDirection === 1,
                }
                : state.keys;
                
            if (state.isTransitioning) {
                const originalSpeed = player.speed;
                player.speed = SCREEN_TRANSITION_PAN_SPEED * SCREEN_TRANSITION_PLAYER_SPEED_RATIO;
                player.update(effectiveKeys);
                player.speed = originalSpeed;
            } else {
                player.update(effectiveKeys);
            }

            if (player.y > canvas.height - 150) {
                triggerDeath();
                return;
            }

            if (player.x < 0) {
                player.x = 0;
            }
            if (player.x + player.width > platformWorldWidth) {
                player.x = platformWorldWidth - player.width;
            }

            const wasGrounded = player.grounded;
            player.grounded = false;
            const prevX = player.x - player.vx;
            const prevY = player.y - player.vy;

            WORLD_PLATFORM_COLLIDERS.forEach((plat) => {
                const horizontalOverlap =
                    player.x < plat.x + plat.width && player.x + player.width > plat.x;
                if (!horizontalOverlap) return;

                if (plat.type === "floating") {
                    // FLOATING: cuma bisa dipijak dari ATAS (one-way platform).
                    if (
                        player.vy >= 0 &&
                        prevY + player.height <= plat.y &&
                        player.y + player.height >= plat.y
                    ) {
                        player.grounded = true;
                        player.vy = 0;
                        player.y = plat.y - player.height;
                    }
                    return;
                }

                // MAINLAND: bisa didarati dari atas, ATAU kejedot dari bawah.
                if (
                    player.vy >= 0 &&
                    prevY + player.height <= plat.y &&
                    player.y + player.height >= plat.y
                ) {
                    player.grounded = true;
                    player.vy = 0;
                    player.y = plat.y - player.height;
                } else if (
                    player.vy < 0 &&
                    prevY >= plat.y + plat.height &&
                    player.y <= plat.y + plat.height
                ) {
                    player.vy = 0;
                    player.y = plat.y + plat.height;
                }
            });

            // PASS 2: horizontal (X) — cuma buat MAINLAND (floating tetap
            // tembus dari samping/bawah). Posisi Y di titik ini udah final
            // buat frame ini, jadi verticalOverlap di bawah akurat, gak ada
            // lagi false-positive dari sisa gravitasi.
            WORLD_PLATFORM_COLLIDERS.forEach((plat) => {
                if (plat.type !== "mainland") return;

                const verticalOverlap =
                    player.y + player.height > plat.y && player.y < plat.y + plat.height;
                if (!verticalOverlap) return;

                if (
                    player.vx > 0 &&
                    prevX + player.width <= plat.x &&
                    player.x + player.width > plat.x
                ) {
                    // Datang dari kiri, nabrak sisi kiri platform.
                    player.x = plat.x - player.width;
                } else if (
                    player.vx < 0 &&
                    prevX >= plat.x + plat.width &&
                    player.x < plat.x + plat.width
                ) {
                    // Datang dari kanan, nabrak sisi kanan platform.
                    player.x = plat.x + plat.width;
                }
            });

            // ----------------------------------------------------------------
            // NPC: update arah hadap & animasi tiap NPC.
            // ----------------------------------------------------------------
            const playerCenterX = player.x + player.width / 2;
            const playerCenterY = player.y + player.height / 2;
            npcs.forEach((npc) => npc.update(playerCenterX));
            const allNpcsHappy = npcs.length > 0 && npcs.every((npc) => npc.isHappy());

            // UI: icon + teks kue CUMA kelihatan selama masih ada sisa kue di tangan.
            // Begitu habis (count 0), hilang total dari layar (bukan nampilin "x0").
            const hasCakeInHand = !!player.heldCakeType && player.heldCakeCount > 0;
            if (player.heldCakeType !== lastCakeIconType) {
                lastCakeIconType = player.heldCakeType;
                cakeIcon.setFrames(player.heldCakeType ? UI_SPRITES.CAKE_ICON[player.heldCakeType] : []);
            }
            cakeIcon.visible = hasCakeInHand;
            heldCakeText.visible = hasCakeInHand;
            // UI: icon eskrim cuma kelihatan kalau lagi dibawa.
            iceCreamIcon.visible = player.isHoldingIceCream;
            heldIceCreamText.visible = player.isHoldingIceCream;

            ui.update();

            // ----------------------------------------------------------------
            // KUE: pickup di map -> pegang penuh (replace kue lama).
            // ----------------------------------------------------------------
            const playerBounds = { x: player.x, y: player.y, width: player.width, height: player.height };
            cakePickups.forEach((pickup) => {
                pickup.update();
                if (pickup.collected) return;
                const b = pickup.getBounds();
                const pickupCenterX = b.x + b.width / 2;
                const pickupCenterY = b.y + b.height / 2;
                const dx = playerCenterX - pickupCenterX;
                const dy = playerCenterY - pickupCenterY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance <= CAKE_PICKUP_RANGE) {
                    player.holdCake(pickup.cakeType, CAKE_STOCK_AMOUNT[pickup.cakeType]);
                    pickup.collected = true;
                    playCakePickupSound();
                }
            });

            // ----------------------------------------------------------------
            // KUE: update semua projectile yang lagi terbang, cek kena NPC mana aja.
            // ----------------------------------------------------------------
            cakeProjectiles.forEach((proj) => {
                proj.update(state.cameraX, screenWidth);
                npcs.forEach((npc) => {
                    if (proj.tryFeed(npc)) {
                        playCakeFeedSound();
                    }
                });
            });
            cakeProjectiles = cakeProjectiles.filter((proj) => proj.alive);

            // ----------------------------------------------------------------
            // ESKRIM: cuma unlock (kelihatan & bisa diambil) kalau SEMUA NPC happy.
            // ----------------------------------------------------------------
            iceCream.update(allNpcsHappy);
            if (iceCream.checkPickup(playerBounds, ICE_CREAM_PICKUP_RANGE)) {
                player.isHoldingIceCream = true;

                // Ganti lagu & kecepatan timer begitu eskrim diambil.
                bgm.pause();
                bgm2.currentTime = 0;
                bgm2.play().catch(() => console.log("Audio BGM 2 menunggu interaksi user..."));
                startTimerInterval(TIMER_TICK_MS_AFTER_ICECREAM);
            }

            // ----------------------------------------------------------------
            // ESKRIM: trigger cutscene kalau dibawa ke frame/screen tertentu
            // pada koordinat X tertentu. Cutscene-nya sendiri nanti dibuat
            // terpisah -- ini cuma hook callback-nya.
            // ----------------------------------------------------------------
            if (
                player.isHoldingIceCream &&
                !state.cutsceneTriggered &&
                state.screenIndex === ICE_CREAM_CUTSCENE_SCREEN_INDEX &&
                player.x <= ICE_CREAM_CUTSCENE_TRIGGER_X
            ) {
                startIceCreamCutscene();
            }

            // ----------------------------------------------------------------
            // FINISH SIGN: sentuh salah satu sign -> ganti ke finished & akhiri game (menang).
            // ----------------------------------------------------------------
            finishSigns.forEach((sign) => sign.update());
            const touchedFinishSign = finishSigns.some((sign) => sign.checkTouch(playerBounds, FINISH_SIGN_TOUCH_RANGE));
            if (touchedFinishSign) {
                triggerFinish();
                return;
            }

            if (!state.isTransitioning) {
                const desiredScreen = getScreenIndexForPlayer();
                if (desiredScreen !== state.screenIndex) {
                    state.isTransitioning = true;
                    state.transitionDirection = desiredScreen > state.screenIndex ? 1 : -1;
                    state.transitionTargetScreen = desiredScreen;
                }
            }

            if (state.isTransitioning) {
                const targetX = state.transitionTargetScreen * screenWidth;
                const step = SCREEN_TRANSITION_PAN_SPEED;

                if (state.cameraX < targetX) {
                    state.cameraX = Math.min(state.cameraX + step, targetX);
                } else if (state.cameraX > targetX) {
                    state.cameraX = Math.max(state.cameraX - step, targetX);
                }

                if (state.cameraX === targetX) {
                    state.isTransitioning = false;
                    state.screenIndex = state.transitionTargetScreen;
                }
            }

            if (!wasGrounded && player.grounded) {
                playLandSound();
            }
        };

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Jumpscare: begitu masuk stage ATTACK, background full hitam
            // (di saat yang sama animasi menerkam mulai & suara teriakan
            // dibunyikan). Tetap hitam total sampai stage BLACKOUT kelar.
            const isBlackoutPhase =
                state.cutsceneStage === "ATTACK" || state.cutsceneStage === "BLACKOUT";

            if (!isBlackoutPhase) {
                const bgScrollX = state.cameraX * parallaxRatio;
                background.draw(ctx, canvas.width, canvas.height, bgScrollX, state.bgAnimIndex);
                background.drawDecorObjects(ctx, WORLD_DECOR_OBJECTS, state.cameraX, state.bgAnimIndex, canvas.width);

                platforms.draw(ctx, canvas.width, canvas.height, state.cameraX, state.bgAnimIndex);

                const DEBUG_MODE = false;
                if (DEBUG_MODE) {
                    ctx.fillStyle = "rgba(255, 0, 0, 0.4)";
                    WORLD_PLATFORM_COLLIDERS.forEach((p) => {
                        ctx.fillRect(p.x - state.cameraX, p.y, p.width, p.height);
                    });
                }
            } else {
                ctx.fillStyle = "#000000";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            ctx.save();
            ctx.translate(-state.cameraX, 0);

            // Semua object world-space digambar di dalam translate yang sama
            // supaya posisinya konsisten relatif terhadap kamera.
            cakePickups.forEach((pickup) => pickup.draw(ctx));
            npcs.forEach((npc) => npc.draw(ctx));
            iceCream.draw(ctx);
            finishSigns.forEach((sign) => sign.draw(ctx));
            cakeProjectiles.forEach((proj) => proj.draw(ctx));

            // Eskrim yang "turun dari badan Circus Baby" -- kelihatan dari mulai
            // turun sampai persis Circus Baby & Elizabeth hilang di stage BLACKOUT.
            const showDroppedIceCream =
                state.cutsceneStage === "ICE_CREAM_DROP" ||
                state.cutsceneStage === "ELIZABETH_WALK" ||
                state.cutsceneStage === "ATTACK";
            if (showDroppedIceCream && droppedIceCreamImg.complete && droppedIceCreamImg.naturalWidth !== 0) {
                ctx.drawImage(
                    droppedIceCreamImg,
                    state.iceCreamDropX,
                    state.iceCreamDropY,
                    ICE_CREAM_DROP_WIDTH,
                    ICE_CREAM_DROP_HEIGHT
                );
            }

            elizabeth.draw(ctx);
            player.draw(ctx);

            if (state.cutsceneStage === "ATTACK") {
                circusBabyAttack.draw(ctx, player.x, player.y, player.width, player.height, true);
            }

            ctx.restore();

            if (!isBlackoutPhase) {
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 28px monospace";
                ctx.fillText(state.timeLeft.toString().padStart(2, "0"), canvas.width - 60, canvas.height - 15);
                ui.draw(ctx);
            }
        };

        const loop = () => {
            if (!state.isRunning) return;
            update();
            draw();
            animationId = requestAnimationFrame(loop);
        };

        animationId = requestAnimationFrame(loop);

        return () => {
            state.isRunning = false;
            cancelAnimationFrame(animationId);
            clearTimeout(endTimeoutId);
            window.removeEventListener("blur", releaseKeys);
            clearInterval(timerIntervalId);
            clearInterval(bgAnimationInterval);
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("keyup", handleKeyUp);
            bgm.pause();
            bgm.currentTime = 0;
            bgm2.pause();
            bgm2.currentTime = 0;
            deathSound.pause();
            finishSound.pause();
            screamSound.pause();
        };
    }, [canvasRef, onGameOver, onLevelComplete, onIceCreamCutscene]);

    return null;
}
