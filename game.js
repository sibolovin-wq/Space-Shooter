// Space Blaster 5000 — Milestone 3
// Phaser 3 · vertical scrolling · 480×640
// Arrow keys / WASD / Mouse to move · Space / Left-click to shoot
// E / Right-click for BOMB · P to pause

const W          = 480;
const H          = 640;
const LS_KEY     = 'sb5000_hiscore';
const LEADERBOARD_KEY = 'sb5000_leaderboard';
const MAX_LEADERBOARD_ENTRIES = 10;
const BOSS_WAVE  = 5;    // Boss every Nth wave — change to 25 for production
const BOSS_MAX_HP = 50;  // First boss HP (scales +15 per boss encounter)

// ─────────────────────────────────────────────────────────────────────────────
//  WAVE PATTERNS — Dynamic difficulty scaling
// ─────────────────────────────────────────────────────────────────────────────
const WAVE_PATTERNS = [
  // Waves 1-2: Easy intro
  { scouts: 7, fighters: 0, heavies: 0, asteroids: 0, formation: 'line' },
  { scouts: 6, fighters: 2, heavies: 0, asteroids: 1, formation: 'line' },
  // Waves 3-4: Fighter intro, slight speed boost
  { scouts: 5, fighters: 3, heavies: 0, asteroids: 2, formation: 'line' },
  { scouts: 4, fighters: 5, heavies: 0, asteroids: 2, formation: 'v' },
  // Waves 5-7: Heavy intro, mixed formations
  { scouts: 3, fighters: 3, heavies: 2, asteroids: 3, formation: 'line' },
  { scouts: 2, fighters: 4, heavies: 3, asteroids: 3, formation: 'wave' },
  { scouts: 4, fighters: 2, heavies: 3, asteroids: 2, formation: 'line' },
  // Wave 8+: Expert patterns (loop these)
  { scouts: 1, fighters: 5, heavies: 4, asteroids: 4, formation: 'spread' },
  { scouts: 3, fighters: 3, heavies: 4, asteroids: 3, formation: 'v' },
  { scouts: 0, fighters: 6, heavies: 3, asteroids: 4, formation: 'columns' },
];

// ─────────────────────────────────────────────────────────────────────────────
//  SCREEN SHAKE PRESETS — Visual feedback for different events
// ─────────────────────────────────────────────────────────────────────────────
const SHAKE_PRESETS = {
  playerDamage:    { duration: 120, intensity: 0.004 },    // Medium
  bulletHitLight:  { duration: 80,  intensity: 0.002 },    // Light (scout)
  bulletHitMedium: { duration: 100, intensity: 0.003 },    // Medium (fighter)
  bulletHitHeavy:  { duration: 140, intensity: 0.005 },    // Heavy (heavy/boss)
  asteroidHit:     { duration: 90,  intensity: 0.002 },    // Light
  bombBlast:       { duration: 200, intensity: 0.008 },    // Strong
  bossDeath:       { duration: 300, intensity: 0.015 },    // Massive
};

// ─────────────────────────────────────────────────────────────────────────────
//  LEADERBOARD MANAGER
// ─────────────────────────────────────────────────────────────────────────────
class LeaderboardManager {
  static load() {
    return JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || [];
  }

  static save(entries) {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  }

  static addScore(name, score, wave) {
    const board = this.load();
    board.push({ name: name.toUpperCase(), score, wave, date: new Date().toLocaleDateString() });
    board.sort((a, b) => b.score - a.score);
    board.splice(MAX_LEADERBOARD_ENTRIES);
    this.save(board);
    return board.findIndex(e => e.name === name.toUpperCase() && e.score === score) + 1;
  }

  static getTop10() {
    return this.load().slice(0, 10);
  }

  static getRank(score) {
    const board = this.load();
    return board.findIndex(e => e.score > score) + 1 || board.length + 1;
  }

  static clear() {
    localStorage.removeItem(LEADERBOARD_KEY);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  PRELOAD SCENE
// ─────────────────────────────────────────────────────────────────────────────
class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload'); }

  preload() {
    this.add.rectangle(W / 2, H / 2 - 20, 300, 4, 0x333333);
    const bar = this.add.rectangle(W / 2 - 150, H / 2 - 20, 0, 4, 0x44aaff).setOrigin(0, 0.5);
    this.add.text(W / 2, H / 2 + 10, 'LOADING…', {
      fontSize: '14px', color: '#888888', fontFamily: 'monospace'
    }).setOrigin(0.5);

    this.load.on('progress', v => { bar.width = 300 * v; });
    this.load.on('loaderror', f => console.warn('Asset skipped:', f.key));

    // Backgrounds
    this.load.image('bg-back',   'assets/bg-back.png');
    this.load.image('bg-stars',  'assets/bg-stars.png');
    this.load.image('bg-planet', 'assets/bg-planet.png');

    // Player (3 frames)
    for (let i = 1; i <= 3; i++) this.load.image(`ship${i}`, `assets/player${i}.png`);

    // Laser
    this.load.image('laser', 'assets/laser.png');

    // Enemy A — scout (faces RIGHT → angle 90 = DOWN)
    for (let i = 1; i <= 5; i++) this.load.image(`scout${i}`, `assets/enemy${i}.png`);

    // Enemy B — fighter (faces UP → angle 180 = DOWN)
    for (let i = 0; i < 4; i++) this.load.image(`fightB${i}`, `assets/fightB${i}.png`);

    // Enemy C — heavy (faces DOWN → angle 0)
    for (let i = 0; i < 4; i++) this.load.image(`heavyC${i}`, `assets/heavyC${i}.png`);

    // Enemy bolt
    this.load.image('ebolt0', 'assets/ebolt0.png');
    this.load.image('ebolt1', 'assets/ebolt1.png');

    // Boss
    for (let i = 0; i < 5;  i++) this.load.image(`boss${i}`,    `assets/boss${i}.png`);
    for (let i = 0; i <= 10; i++) this.load.image(`bossray${i}`, `assets/bossray${i}.png`);
    for (let i = 0; i < 2;  i++) this.load.image(`bossbolt${i}`, `assets/bossbolt${i}.png`);

    // Asteroids
    this.load.image('asteroid-lg', 'assets/asteroid.png');
    this.load.image('asteroid-sm', 'assets/asteroid-small.png');

    // Power-ups
    for (let i = 1; i <= 4; i++) this.load.image(`powerup${i}`, `assets/powerup${i}.png`);

    // Explosions
    for (let i = 1; i <= 5; i++) this.load.image(`xsm${i}`,    `assets/xsm${i}.png`);
    for (let i = 1; i <= 4; i++) this.load.image(`xhit${i}`,   `assets/xhit${i}.png`);
    for (let i = 0; i < 7;  i++) this.load.image(`xdeath${i}`, `assets/xdeath${i}.png`);
    for (let i = 1; i <= 8; i++) this.load.image(`xlg${i}`,    `assets/xlg${i}.png`);

    // Audio
    this.load.audio('snd-shoot',   'assets/sfx/shot.wav');
    this.load.audio('snd-hit',     'assets/sfx/hit.wav');
    this.load.audio('snd-explode', 'assets/sfx/explosion.wav');
    this.load.audio('snd-death',   'assets/sfx/death.wav');
  }

  create() {
    // Ship
    this.anims.create({
      key: 'ship-idle',
      frames: [{ key: 'ship1' }, { key: 'ship2' }, { key: 'ship3' }],
      frameRate: 8, repeat: -1
    });
    // Enemies
    this.anims.create({
      key: 'scout-fly',
      frames: [{ key:'scout1'},{key:'scout2'},{key:'scout3'},{key:'scout4'},{key:'scout5'}],
      frameRate: 10, repeat: -1
    });
    this.anims.create({
      key: 'fight-fly',
      frames: [{ key:'fightB0'},{key:'fightB1'},{key:'fightB2'},{key:'fightB3'}],
      frameRate: 10, repeat: -1
    });
    this.anims.create({
      key: 'heavy-fly',
      frames: [{ key:'heavyC0'},{key:'heavyC1'},{key:'heavyC2'},{key:'heavyC3'}],
      frameRate: 8, repeat: -1
    });
    this.anims.create({
      key: 'ebolt',
      frames: [{ key: 'ebolt0' }, { key: 'ebolt1' }],
      frameRate: 8, repeat: -1
    });
    // Boss
    this.anims.create({
      key: 'boss-idle',
      frames: Array.from({ length: 5 },  (_, i) => ({ key: `boss${i}` })),
      frameRate: 8, repeat: -1
    });
    this.anims.create({
      key: 'boss-ray',
      frames: Array.from({ length: 11 }, (_, i) => ({ key: `bossray${i}` })),
      frameRate: 20, repeat: 0
    });
    this.anims.create({
      key: 'bossbolt',
      frames: [{ key: 'bossbolt0' }, { key: 'bossbolt1' }],
      frameRate: 8, repeat: -1
    });
    // Explosions
    this.anims.create({
      key: 'xsm',
      frames: [{ key:'xsm1'},{key:'xsm2'},{key:'xsm3'},{key:'xsm4'},{key:'xsm5'}],
      frameRate: 16, repeat: 0
    });
    this.anims.create({
      key: 'xhit',
      frames: [{ key:'xhit1'},{key:'xhit2'},{key:'xhit3'},{key:'xhit4'}],
      frameRate: 16, repeat: 0
    });
    this.anims.create({
      key: 'xdeath',
      frames: Array.from({ length: 7 }, (_, i) => ({ key: `xdeath${i}` })),
      frameRate: 14, repeat: 0
    });
    this.anims.create({
      key: 'xlg',
      frames: Array.from({ length: 8 }, (_, i) => ({ key: `xlg${i + 1}` })),
      frameRate: 14, repeat: 0
    });

    this.scene.start('Title');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  TITLE SCENE
// ─────────────────────────────────────────────────────────────────────────────
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.bgBack   = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-back');
    this.bgPlanet = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-planet');
    this.bgStars  = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-stars');

    const cx = W / 2;
    this.add.text(cx, 155, 'SPACE',   { fontSize:'64px', color:'#44aaff', fontFamily:'monospace', fontStyle:'bold' }).setOrigin(0.5);
    this.add.text(cx, 225, 'BLASTER', { fontSize:'64px', color:'#ffffff', fontFamily:'monospace', fontStyle:'bold' }).setOrigin(0.5);
    this.add.text(cx, 305, '5000',    { fontSize:'88px', color:'#ff4433', fontFamily:'monospace', fontStyle:'bold' }).setOrigin(0.5);

    this.add.image(cx, 415, 'ship1').setAngle(-90).setScale(1.4).setAlpha(0.7);

    // Show top leaderboard score (fallback to old high score)
    const board = LeaderboardManager.getTop10();
    const topScore = board.length > 0 ? board[0].score : (parseInt(localStorage.getItem(LS_KEY) || '0'));
    const topName = board.length > 0 ? board[0].name : 'N/A';
    this.add.text(cx, 483, `TOP: ${topName} — ${topScore}`, { fontSize:'16px', color:'#88ff88', fontFamily:'monospace' }).setOrigin(0.5);

    const prompt = this.add.text(cx, 553, 'PRESS ENTER OR SPACE TO PLAY', { fontSize:'15px', color:'#aaaaaa', fontFamily:'monospace' }).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.1, duration: 550, yoyo: true, repeat: -1 });

    // Leaderboard button
    const lbBtn = this.add.text(cx, 590, '[LEADERBOARD]', { fontSize:'14px', color:'#6699ff', fontFamily:'monospace' }).setOrigin(0.5);
    lbBtn.setInteractive({ useHandCursor: true });
    lbBtn.on('pointerdown', () => this.scene.start('Leaderboard'));
    lbBtn.on('pointerover', () => lbBtn.setColor('#88bbff'));
    lbBtn.on('pointerout', () => lbBtn.setColor('#6699ff'));

    this.add.text(cx, H - 24, 'WASD/ARROWS or MOUSE · SPACE/CLICK to shoot · E/RMB BOMB · P pause', {
      fontSize: '10px', color: '#555555', fontFamily: 'monospace'
    }).setOrigin(0.5);
    this.add.text(cx, H - 10, 'v0.3', { fontSize:'11px', color:'#333333', fontFamily:'monospace' }).setOrigin(0.5);

    this.input.keyboard.on('keydown-ENTER', () => this.scene.start('Game'));
    this.input.keyboard.on('keydown-SPACE', () => this.scene.start('Game'));
    this.input.on('pointerdown', () => this.scene.start('Game'));
  }

  update() {
    this.bgBack.tilePositionY   -= 0.4;
    this.bgPlanet.tilePositionY -= 0.12;
    this.bgStars.tilePositionY  -= 1.4;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  GAME SCENE
// ─────────────────────────────────────────────────────────────────────────────
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    // ── Core state ─────────────────────────────────────────────────────────
    this.lives         = 3;
    this.score         = 0;
    this.over          = false;
    this.gamePaused    = false;
    this.invincible    = false;
    this.invincibilityTimer = 0;  // ms remaining (new: stronger invincibility logic)
    this.shootCd       = 0;
    this.BASE_RATE     = 220;
    this.SHOOT_RATE    = this.BASE_RATE;
    this.waveCount     = 0;
    this.waveSpeed     = 130;   // start faster than before
    this.combo         = 0;
    this.comboTimer    = null;

    // ── Power-up state ─────────────────────────────────────────────────────
    this.activePowerup  = null;
    this.powerupTimer   = null;
    this.powerupEndTime = 0;
    this.shield         = false;
    this.shieldGfx      = null;

    // ── Bomb state ─────────────────────────────────────────────────────────
    this.bombs     = 3;
    this.MAX_BOMBS = 3;

    // ── Boss state ─────────────────────────────────────────────────────────
    this.bossActive     = false;
    this.bossEncounters = 0;
    this.boss           = null;
    this.bossBarBg      = null;
    this.bossBarFg      = null;
    this.bossBarLbl     = null;

    // ── Mouse state ────────────────────────────────────────────────────────
    this.mouseLastMove = 0;   // timestamp of last pointer move

    // ── Backgrounds ────────────────────────────────────────────────────────
    this.bgBack   = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-back');
    this.bgPlanet = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-planet');
    this.bgStars  = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-stars');

    // ── Physics groups ─────────────────────────────────────────────────────
    this.bullets   = this.physics.add.group();
    this.enemies   = this.physics.add.group();
    this.asteroids = this.physics.add.group();
    this.eBolts    = this.physics.add.group();
    this.powerups  = this.physics.add.group();
    this.bossGroup = this.physics.add.group({ classType: Phaser.Physics.Arcade.Sprite });

    // ── Player ─────────────────────────────────────────────────────────────
    this.player = this.physics.add.sprite(W / 2, H - 80, 'ship1')
      .setCollideWorldBounds(true)
      .setAngle(-90)
      .play('ship-idle');

    // ── Input — keyboard ───────────────────────────────────────────────────
    this.keys = this.input.keyboard.addKeys({
      up:    Phaser.Input.Keyboard.KeyCodes.UP,
      down:  Phaser.Input.Keyboard.KeyCodes.DOWN,
      left:  Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      e:     Phaser.Input.Keyboard.KeyCodes.E,
      p:     Phaser.Input.Keyboard.KeyCodes.P,
    });

    // ── Input — mouse ──────────────────────────────────────────────────────
    // Disable browser right-click menu inside canvas
    this.input.mouse?.disableContextMenu();

    // Track mouse movement to switch between mouse/keyboard control
    this.input.on('pointermove', () => { this.mouseLastMove = this.time.now; });
    this.input.on('pointerdown', (ptr) => {
      this.mouseLastMove = this.time.now;   // touch/click also activates mouse mode
      if (this.over || this.gamePaused) return;
      if (ptr.rightButtonDown()) this.useBomb();
    });

    // P key — pause/unpause
    this.input.keyboard.on('keydown-P', () => this.togglePause());

    // ── Audio ──────────────────────────────────────────────────────────────
    const addSound = (key, opts) => {
      if (!this.cache.audio.exists(key)) return null;
      try { return this.sound.add(key, opts); } catch { return null; }
    };
    this.sfx = {
      shoot:   addSound('snd-shoot',   { volume: 0.25 }),
      hit:     addSound('snd-hit',     { volume: 0.45 }),
      explode: addSound('snd-explode', { volume: 0.55 }),
      death:   addSound('snd-death',   { volume: 0.55 }),
    };

    // ── Collisions ─────────────────────────────────────────────────────────
    this.physics.add.overlap(this.bullets,   this.enemies,   this.bulletHitEnemy,    null, this);
    this.physics.add.overlap(this.bullets,   this.asteroids, this.bulletHitAsteroid, null, this);
    this.physics.add.overlap(this.bullets,   this.bossGroup, this.bulletHitBoss,     null, this);
    this.physics.add.overlap(this.player,    this.enemies,   this.playerHit,         null, this);
    this.physics.add.overlap(this.player,    this.asteroids, this.playerHit,         null, this);
    this.physics.add.overlap(this.player,    this.eBolts,    this.boltHitPlayer,     null, this);
    this.physics.add.overlap(this.player,    this.powerups,  this.collectPowerup,    null, this);

    // ── Timers ─────────────────────────────────────────────────────────────
    this.waveTimerEvent = this.time.addEvent({
      delay: 2500, callback: this.spawnWave, callbackScope: this, loop: true
    });
    this.time.addEvent({ delay: 3500, callback: this.spawnAsteroid, callbackScope: this, loop: true });

    // ── UI ─────────────────────────────────────────────────────────────────
    this.lifeIcons = [];
    this.txtScore  = this.add.text(W - 12, 10, 'SCORE: 0', {
      fontSize: '18px', color: '#ffffff', fontFamily: 'monospace'
    }).setOrigin(1, 0).setDepth(10);

    this.txtWave = this.add.text(W / 2, 10, '', {
      fontSize: '14px', color: '#6699ff', fontFamily: 'monospace'
    }).setOrigin(0.5, 0).setDepth(10);

    this.txtPowerup = this.add.text(W / 2, H - 26, '', {
      fontSize: '15px', color: '#ffcc00', fontFamily: 'monospace'
    }).setOrigin(0.5, 1).setDepth(10);

    this.txtBombs = this.add.text(12, H - 10, '', {
      fontSize: '14px', color: '#ff9900', fontFamily: 'monospace'
    }).setOrigin(0, 1).setDepth(10);
    this.updateBombText();

    // Pause overlay (hidden by default)
    this.pauseOverlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7)
      .setDepth(50).setVisible(false);
    this.pauseText = this.add.text(W / 2, H / 2, 'PAUSED\n\nP  to resume', {
      fontSize: '36px', color: '#ffffff', fontFamily: 'monospace',
      fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5).setDepth(51).setVisible(false);

    this.updateLivesIcons();

    // Kick off first wave immediately
    this.spawnWave();
    this.spawnAsteroid();
  }

  // ── Pause / resume ────────────────────────────────────────────────────────
  togglePause() {
    if (this.over) return;
    this.gamePaused = !this.gamePaused;
    this.pauseOverlay.setVisible(this.gamePaused);
    this.pauseText.setVisible(this.gamePaused);
    if (this.gamePaused) {
      this.physics.pause();
      this.time.paused = true;
    } else {
      this.physics.resume();
      this.time.paused = false;
    }
  }

  // ── Main loop ─────────────────────────────────────────────────────────────
  update(_time, delta) {
    if (this.over || this.gamePaused) return;

    // Decrement invincibility timer
    if (this.invincibilityTimer > 0) this.invincibilityTimer -= delta;

    // Scroll BG
    this.bgBack.tilePositionY   -= 0.35 * (delta / 16);
    this.bgPlanet.tilePositionY -= 0.12 * (delta / 16);
    this.bgStars.tilePositionY  -= 1.4  * (delta / 16);

    // ── Movement: mouse takes priority when recently moved ─────────────────
    const ptr         = this.input.activePointer;
    const mouseActive = (this.time.now - this.mouseLastMove) < 1200;
    const spd         = 290;
    const k           = this.keys;

    if (mouseActive) {
      // Spring toward cursor position
      const tx   = Phaser.Math.Clamp(ptr.worldX, 22, W - 22);
      const ty   = Phaser.Math.Clamp(ptr.worldY, 60, H - 22);
      const dx   = tx - this.player.x;
      const dy   = ty - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const ms = Math.min(dist * 8, 480);
        this.player.setVelocity((dx / dist) * ms, (dy / dist) * ms);
      } else {
        this.player.setVelocity(0, 0);
      }
    } else {
      // Keyboard
      let vx = 0, vy = 0;
      if      (k.left.isDown  || k.a.isDown)  vx = -spd;
      else if (k.right.isDown || k.d.isDown)  vx =  spd;
      if      (k.up.isDown    || k.w.isDown)  vy = -spd;
      else if (k.down.isDown  || k.s.isDown)  vy =  spd;
      this.player.setVelocity(vx, vy);
    }

    // ── Shoot — space key or left mouse button ─────────────────────────────
    this.shootCd -= delta;
    const shootPressed = k.space.isDown || ptr.leftButtonDown();
    if (shootPressed && this.shootCd <= 0) {
      this.shootCd = this.SHOOT_RATE;
      this.fire();
    }

    // ── Bomb — E key ───────────────────────────────────────────────────────
    if (Phaser.Input.Keyboard.JustDown(k.e)) this.useBomb();

    // ── Fighter sine-wave ──────────────────────────────────────────────────
    this.enemies.getChildren().forEach(e => {
      if (!e.active || e.type !== 'fighter' || !e.body) return;
      const t    = (this.time.now - e.spawnTime) / 1000;
      const newX = Phaser.Math.Clamp(e.baseX + Math.sin(t * 2.2) * 72, 24, W - 24);
      e.body.x   = newX - e.body.halfWidth;
    });

    // ── Boss sine-wave ─────────────────────────────────────────────────────
    if (this.boss && this.boss.active) {
      if (this.boss.y < 118) {
        this.boss.body.velocity.y = 90;
        this.boss.body.velocity.x = 0;
      } else {
        this.boss.body.velocity.y = 0;
        this.boss.body.velocity.x = 0;
        const t = (this.time.now - this.boss.spawnTime) / 1000;
        this.boss.body.x = (W / 2 + Math.sin(t * 0.72) * 130) - this.boss.body.halfWidth;
      }
      this.updateBossBar();
    }

    // ── Shield follows player ──────────────────────────────────────────────
    if (this.shieldGfx) this.shieldGfx.setPosition(this.player.x, this.player.y);

    // ── Power-up countdown ─────────────────────────────────────────────────
    if (this.activePowerup && this.powerupEndTime) {
      const secs  = Math.ceil((this.powerupEndTime - this.time.now) / 1000);
      const label = this.activePowerup === 'spread' ? '★ SPREAD' : '⚡ RAPID';
      this.txtPowerup.setText(`${label}  ${secs}s`);
    }

    // ── Cull off-screen objects ────────────────────────────────────────────
    this.bullets.getChildren().forEach(b => { if (b.active && b.y < -20) b.destroy(); });
    this.enemies.getChildren().forEach(e => {
      if (e.active && e.y > H + 70) { if (e.fireTimer) e.fireTimer.remove(); e.destroy(); }
    });
    this.asteroids.getChildren().forEach(a => { if (a.active && a.y > H + 80) a.destroy(); });
    this.eBolts.getChildren().forEach(b => { if (b.active && b.y > H + 40) b.destroy(); });
    this.powerups.getChildren().forEach(p => { if (p.active && p.y > H + 60) p.destroy(); });
  }

  // ── Fire ─────────────────────────────────────────────────────────────────
  // Laser sprite faces LEFT; setAngle(90) rotates it UP.
  fire() {
    if (this.activePowerup === 'spread') {
      for (const deg of [-18, 0, 18]) {
        const rad = Phaser.Math.DegToRad(deg - 90);
        const b   = this.bullets.create(this.player.x, this.player.y - 30, 'laser');
        b.setVelocity(Math.cos(rad) * 540, Math.sin(rad) * 540);
        b.setAngle(deg + 90);
      }
    } else {
      const b = this.bullets.create(this.player.x, this.player.y - 30, 'laser');
      b.setVelocityY(-540);
      b.setAngle(90);
    }
    this.sfx.shoot?.play();
  }

  // ── BOMB — E key / right-click ────────────────────────────────────────────
  useBomb() {
    if (this.bombs <= 0 || this.over) return;
    this.bombs--;
    this.updateBombText();

    this.cameras.main.flash(280, 255, 180, 0, true);
    this.shake('bombBlast');
    this.sfx.explode?.play();

    // Destroy all enemies
    this.enemies.getChildren().filter(e => e.active).forEach(e => {
      if (e.fireTimer) e.fireTimer.remove();
      this.boom(e.x, e.y, 'xdeath');
      this.addScore(30);
      e.destroy();
    });

    // Clear all bolts
    this.eBolts.getChildren().filter(b => b.active).forEach(b => b.destroy());

    // Destroy asteroids
    this.asteroids.getChildren().filter(a => a.active).forEach(a => {
      this.boom(a.x, a.y, 'xsm');
      this.addScore(20);
      a.destroy();
    });

    // Deal 15 % HP to boss if active
    if (this.boss && this.boss.active) {
      const dmg = Math.max(3, Math.ceil(this.boss.maxHp * 0.15));
      this.boss.hp -= dmg;
      this.updateBossBar();
      if (this.boss.hp <= 0) {
        this.killBoss(this.boss);
      } else {
        this.tweens.add({
          targets: this.boss, alpha: 0.15, duration: 100,
          yoyo: true, repeat: 3, onComplete: () => { if (this.boss?.active) this.boss.setAlpha(1); }
        });
      }
    }
  }

  updateBombText() {
    const dots = '●'.repeat(this.bombs) + '○'.repeat(this.MAX_BOMBS - this.bombs);
    this.txtBombs.setText(`BOMB [E]  ${dots}`);
  }

  // ── Screen shake helper ────────────────────────────────────────────────────
  shake(preset) {
    const cfg = SHAKE_PRESETS[preset];
    if (cfg) this.cameras.main.shake(cfg.duration, cfg.intensity);
  }

  // ── Wave logic ────────────────────────────────────────────────────────────
  spawnWave() {
    if (this.over || this.bossActive) return;
    this.waveCount++;

    // Smooth speed scaling instead of steps
    this.waveSpeed = 130 + (this.waveCount - 1) * 8;
    this.waveSpeed = Math.min(this.waveSpeed, 380);

    // Boss wave?
    if (this.waveCount % BOSS_WAVE === 0) {
      this.txtWave.setText('⚠  BOSS INCOMING  ⚠');
      this.waveTimerEvent.paused = true;
      this.time.delayedCall(2200, () => this.summonBoss());
      return;
    }

    this.txtWave.setText(`WAVE ${this.waveCount}`);

    // Use pattern table for dynamic wave variety
    const patternIndex = Math.min(this.waveCount - 1, WAVE_PATTERNS.length - 1);
    const pattern = WAVE_PATTERNS[patternIndex];

    // Stagger spawn times for formation
    if (pattern.scouts > 0) {
      this.time.delayedCall(0, () => this.spawnScouts(pattern.scouts, pattern.formation));
    }
    if (pattern.fighters > 0) {
      this.time.delayedCall(400, () => this.spawnFighters(pattern.fighters, pattern.formation));
    }
    if (pattern.heavies > 0) {
      this.time.delayedCall(800, () => this.spawnHeavies(pattern.heavies, pattern.formation));
    }
  }

  // ── Scout enemies ─────────────────────────────────────────────────────────
  spawnScouts(count, formation = 'line') {
    if (this.over) return;
    for (let i = 0; i < count; i++) {
      let x, y;
      if (formation === 'line') {
        // Evenly spaced horizontal line
        const spacing = W / (count + 1);
        x = spacing * (i + 1);
        y = -30 - (i % 2) * 18;
      } else if (formation === 'wave') {
        // Sine-wave pattern (spreads across screen width)
        x = (W / count) * i + 30 + Math.sin(i * 0.7) * 40;
        y = -30 - i * 12;
      } else { // 'spread'
        // Random X positions
        x = Phaser.Math.Between(30, W - 30);
        y = -30 - i * 15;
      }
      const e = this.enemies.create(x, y, 'scout1');
      e.play('scout-fly');
      e.setAngle(90);
      e.setVelocityY(this.waveSpeed);
      e.type = 'scout';
      e.hp   = this.waveCount > 8 ? 2 : 1;
      e.lastHitTime = 0;  // New: hit cooldown
    }
  }

  // ── Fighter enemies — Multiple formations ──────────────────────────────────
  spawnFighters(count, formation = 'v') {
    if (this.over) return;
    const cx     = W / 2;
    for (let i = 0; i < count; i++) {
      let x, y, baseX;
      if (formation === 'v') {
        // V-formation (classic)
        const offset = i - Math.floor(count / 2);
        x = Phaser.Math.Clamp(cx + offset * 55, 30, W - 30);
        y = -40 - Math.abs(offset) * 26;
        baseX = x;
      } else if (formation === 'columns') {
        // Vertical columns
        x = (W / count) * i + 30;
        y = -40 - i * 8;
        baseX = x;
      } else { // 'diagonal'
        // Diagonal sweep
        x = 30 + (W - 60) * (i / Math.max(count - 1, 1));
        y = -40 - i * 20;
        baseX = x;
      }
      const e = this.enemies.create(x, y, 'fightB0');
      e.play('fight-fly');
      e.setAngle(180);
      e.setVelocityY(this.waveSpeed * 1.15);
      e.type      = 'fighter';
      e.hp        = this.waveCount > 10 ? 2 : 1;
      e.baseX     = baseX;
      e.spawnTime = this.time.now;
      e.lastHitTime = 0;  // New: hit cooldown
    }
  }

  // ── Heavy enemies — slow, high HP, rapid aimed fire ───────────────────────
  spawnHeavies(count, formation = 'line') {
    if (this.over) return;
    for (let i = 0; i < count; i++) {
      let x, y;
      if (formation === 'line') {
        const spacing = W / (count + 1);
        x = spacing * (i + 1);
        y = -55;
      } else if (formation === 'columns') {
        x = (W / count) * i + 30;
        y = -55 - i * 10;
      } else { // 'v' or other
        const offset = i - Math.floor(count / 2);
        x = Phaser.Math.Clamp((W / 2) + offset * 70, 30, W - 30);
        y = -55 - Math.abs(offset) * 15;
      }
      const e = this.enemies.create(x, y, 'heavyC0');
      e.play('heavy-fly');
      e.setAngle(0);
      e.setVelocityY(this.waveSpeed * 0.5);
      e.type = 'heavy';
      e.hp   = 5 + Math.floor(this.waveCount / 5);
      e.lastHitTime = 0;  // New: hit cooldown
      // Fire rate tightens with waves: starts 1400ms, tightens to 700ms
      const fireDelay = Math.max(700, 1400 - this.waveCount * 25);
      e.fireTimer = this.time.addEvent({
        delay:         fireDelay + Math.random() * 400,
        callback:      () => this.enemyFire(e),
        callbackScope: this,
        loop:          true,
      });
    }
  }

  // ── Heavy fires aimed bolt ────────────────────────────────────────────────
  enemyFire(enemy) {
    if (!enemy.active || this.over) return;
    const bolt  = this.eBolts.create(enemy.x, enemy.y + 20, 'ebolt0');
    bolt.play('ebolt');
    const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
    const spd   = 190 + this.waveSpeed * 0.45;
    bolt.setVelocity(Math.cos(angle) * spd, Math.sin(angle) * spd);
  }

  // ── Asteroid ──────────────────────────────────────────────────────────────
  spawnAsteroid() {
    if (this.over) return;
    const big = Math.random() > 0.4;
    const a   = this.asteroids.create(
      Phaser.Math.Between(40, W - 40), -55,
      big ? 'asteroid-lg' : 'asteroid-sm'
    );
    a.setVelocityY(Phaser.Math.Between(80, 180));
    a.setAngularVelocity(Phaser.Math.Between(-70, 70));
    a.hp = big ? 4 : 1;
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  BOSS
  // ─────────────────────────────────────────────────────────────────────────

  summonBoss() {
    if (this.over) return;
    this.bossActive = true;

    // Clear screen for a clean entrance
    this.enemies.clear(true, true);
    this.eBolts.clear(true, true);

    // Calculate HP for this encounter
    const hp = BOSS_MAX_HP + this.bossEncounters * 15;

    this.showBossBar();

    this.boss = this.bossGroup.create(W / 2, -100, 'boss0');
    this.boss.play('boss-idle');
    this.boss.setDepth(3).setScale(1.5).setAngle(180);
    this.boss.hp           = hp;
    this.boss.maxHp        = hp;
    this.boss.phase        = 1;
    this.boss.phase2Done   = false;
    this.boss.spawnTime    = this.time.now;

    // Start firing once it enters screen
    this.boss.fireTimer = this.time.addEvent({
      delay: 1800, callback: this.bossFire, callbackScope: this, loop: true
    });

    this.showPickupText('⚠  BOSS  ⚠', '#ff4400');
  }

  bossFire() {
    if (!this.boss || !this.boss.active || this.over) return;
    const angles = this.boss.phase === 1 ? [-22, 0, 22] : [-32, -16, 0, 16, 32];
    for (const deg of angles) {
      const rad  = Phaser.Math.DegToRad(deg + 90);
      const bolt = this.eBolts.create(this.boss.x, this.boss.y + 32, 'bossbolt0');
      bolt.play('bossbolt');
      bolt.setVelocity(Math.cos(rad) * 240, Math.sin(rad) * 240);
    }
    // Phase 2: bonus aimed shot at player
    if (this.boss.phase === 2) {
      const angle = Phaser.Math.Angle.Between(
        this.boss.x, this.boss.y, this.player.x, this.player.y
      );
      const aimed = this.eBolts.create(this.boss.x, this.boss.y + 32, 'bossbolt0');
      aimed.play('bossbolt');
      aimed.setVelocity(Math.cos(angle) * 310, Math.sin(angle) * 310);
    }
  }

  bulletHitBoss(bullet, bossSprite) {
    if (!bullet.active || !bossSprite.active) return;
    bullet.destroy();
    bossSprite.hp--;
    this.sfx.hit?.play();
    this.shake('bulletHitHeavy');

    this.tweens.add({
      targets: bossSprite, alpha: 0.25, duration: 55,
      yoyo: true, onComplete: () => { if (bossSprite.active) bossSprite.setAlpha(1); }
    });

    this.updateBossBar();

    // Phase 2 at 50 % HP
    if (!bossSprite.phase2Done && bossSprite.hp <= Math.floor(bossSprite.maxHp / 2)) {
      bossSprite.phase     = 2;
      bossSprite.phase2Done = true;
      this.enterBossPhase2(bossSprite);
    }

    if (bossSprite.hp <= 0) this.killBoss(bossSprite);
  }

  enterBossPhase2(bossSprite) {
    this.cameras.main.flash(280, 255, 100, 0);
    this.showPickupText('⚠  PHASE 2  ⚠', '#ff6600');

    const ray = this.add.sprite(bossSprite.x, bossSprite.y, 'bossray0')
      .setDepth(6).setScale(1.4).play('boss-ray');
    ray.once('animationcomplete', () => ray.destroy());

    // Speed up fire timer
    if (bossSprite.fireTimer) bossSprite.fireTimer.remove();
    bossSprite.fireTimer = this.time.addEvent({
      delay: 1000, callback: this.bossFire, callbackScope: this, loop: true
    });
  }

  killBoss(bossSprite) {
    if (!bossSprite || !bossSprite.active) return;
    if (bossSprite.fireTimer) bossSprite.fireTimer.remove();
    bossSprite.body.enable = false;
    this.bossActive = false;
    this.bossEncounters++;
    this.boss = null;

    const bx = bossSprite.x, by = bossSprite.y;
    this.cameras.main.flash(350, 255, 220, 100, true);

    // Cascade explosions
    let blasts = 0;
    this.time.addEvent({
      delay: 180, repeat: 7,
      callback: () => {
        this.boom(
          bx + Phaser.Math.Between(-65, 65),
          by + Phaser.Math.Between(-55, 55),
          'xlg'
        );
        this.shake('bossDeath');
        this.sfx.explode?.play();
        if (++blasts >= 8) {
          bossSprite.destroy();
          this.hideBossBar();
          this.addScore(2500 + this.bossEncounters * 500);
          this.scorePopup(W / 2, H / 3, 2500, 3);
          this.showPickupText('BOSS DESTROYED', '#ffcc00');

          // Drop 3 guaranteed power-ups
          const dropTypes = [1, 2, 3];
          const TINTS = [0, 0x00ff88, 0xffff00, 0x00aaff, 0xff4466];
          dropTypes.forEach((type, i) => {
            this.time.delayedCall(i * 200, () => {
              const pu = this.powerups.create(bx + (i - 1) * 45, by, `powerup${type}`);
              pu.setVelocityY(65);
              pu.setScale(1.5);
              pu.setTint(TINTS[type]);
              pu.puType = type;
            });
          });

          // Bonus bomb refill (up to max)
          if (this.bombs < this.MAX_BOMBS) {
            this.bombs = Math.min(this.bombs + 1, this.MAX_BOMBS);
            this.updateBombText();
          }

          // Resume waves
          this.waveTimerEvent.paused = false;
        }
      }
    });
  }

  showBossBar() {
    const BX = 20, BY = 32, BW = W - 40, BH = 11;
    this.bossBarBg  = this.add.rectangle(BX + BW / 2, BY, BW, BH, 0x440000).setDepth(11).setOrigin(0.5);
    this.bossBarFg  = this.add.rectangle(BX, BY, BW, BH, 0xff2200).setDepth(12).setOrigin(0, 0.5);
    this.bossBarLbl = this.add.text(W / 2, BY - 14, 'B O S S', {
      fontSize: '11px', color: '#ff6644', fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(12);
  }

  updateBossBar() {
    if (!this.bossBarFg || !this.boss) return;
    const pct = Math.max(0, this.boss.hp / this.boss.maxHp);
    this.bossBarFg.width = (W - 40) * pct;
    const g = Math.floor(pct * 100);
    this.bossBarFg.setFillStyle(Phaser.Display.Color.GetColor(255, g, 0));
  }

  hideBossBar() {
    [this.bossBarBg, this.bossBarFg, this.bossBarLbl].forEach(o => { if (o) o.destroy(); });
    this.bossBarBg = this.bossBarFg = this.bossBarLbl = null;
  }

  // ─────────────────────────────────────────────────────────────────────────

  // ── Power-ups ─────────────────────────────────────────────────────────────
  // type 1=spread (green), 2=rapid (yellow), 3=shield (blue), 4=+life (pink)
  maybeDrop(x, y) {
    if (Math.random() > 0.22) return;
    const type  = Phaser.Math.Between(1, 4);
    const TINTS = [0, 0x00ff88, 0xffff00, 0x00aaff, 0xff4466];
    const pu    = this.powerups.create(x, y, `powerup${type}`);
    pu.setVelocityY(70);
    pu.setScale(1.5);
    pu.setTint(TINTS[type]);
    pu.puType = type;
  }

  collectPowerup(_player, pu) {
    if (!pu.active) return;
    const type = pu.puType;
    pu.destroy();

    if (type === 1) {
      this.setPowerup('spread', 8000);
      this.showPickupText('★ SPREAD SHOT', '#44ffaa');
    } else if (type === 2) {
      this.setPowerup('rapid', 8000);
      this.SHOOT_RATE = 80;
      this.showPickupText('⚡ RAPID FIRE', '#ffff44');
    } else if (type === 3) {
      this.activateShield();
      this.showPickupText('🛡 SHIELD', '#44aaff');
    } else {
      if (this.lives < 5) { this.lives++; this.updateLivesIcons(); }
      this.showPickupText('♥ EXTRA LIFE', '#ff6666');
    }
  }

  setPowerup(name, duration) {
    if (this.activePowerup === 'rapid') this.SHOOT_RATE = this.BASE_RATE;
    if (this.powerupTimer) this.powerupTimer.remove();
    this.activePowerup  = name;
    this.powerupEndTime = this.time.now + duration;
    this.powerupTimer   = this.time.delayedCall(duration, () => {
      if (this.activePowerup === 'rapid') this.SHOOT_RATE = this.BASE_RATE;
      this.activePowerup = null;
      this.powerupTimer  = null;
      this.txtPowerup.setText('');
    });
  }

  activateShield() {
    this.shield = true;
    if (this.shieldGfx) this.shieldGfx.destroy();
    this.shieldGfx = this.add.circle(this.player.x, this.player.y, 30, 0x44aaff, 0.3)
      .setDepth(4).setStrokeStyle(2, 0x88ccff, 0.8);
    this.tweens.add({
      targets: this.shieldGfx, scaleX: 1.15, scaleY: 1.15,
      duration: 600, yoyo: true, repeat: -1
    });
  }

  showPickupText(msg, color) {
    const txt = this.add.text(W / 2, H / 2, msg, {
      fontSize: '22px', color, fontFamily: 'monospace', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({
      targets: txt, y: txt.y - 55, alpha: 0,
      duration: 1200, ease: 'Power2',
      onComplete: () => txt.destroy()
    });
  }

  // ── Collision handlers ────────────────────────────────────────────────────
  bulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;
    // Hit cooldown: prevent same bullet hitting same enemy twice
    if (Date.now() - (enemy.lastHitTime || 0) < 50) return;
    enemy.lastHitTime = Date.now();

    bullet.destroy();
    enemy.hp--;
    if (enemy.hp > 0) {
      this.boom(enemy.x, enemy.y, 'xhit');
      this.sfx.hit?.play();
      // Screen shake based on enemy type
      const shakeKey = enemy.type === 'scout' ? 'bulletHitLight' : 'bulletHitMedium';
      this.shake(shakeKey);
      this.tweens.add({ targets: enemy, alpha: 0.25, duration: 55, yoyo: true,
        onComplete: () => enemy?.setAlpha(1) });
      return;
    }
    this.killEnemy(enemy);
  }

  bulletHitAsteroid(bullet, asteroid) {
    if (!bullet.active || !asteroid.active) return;
    bullet.destroy();
    this.boom(asteroid.x, asteroid.y, 'xhit');
    this.sfx.hit?.play();
    this.shake('asteroidHit');
    if (--asteroid.hp <= 0) {
      this.boom(asteroid.x, asteroid.y, 'xsm');
      asteroid.destroy();
      this.addScore(50);
    }
  }

  playerHit(_player, other) {
    if ((this.invincible && this.invincibilityTimer > 0) || !other.active) return;
    if (other.fireTimer) other.fireTimer.remove();
    this.boom(other.x, other.y, 'xsm');
    other.destroy();
    this.takeDamage();
  }

  boltHitPlayer(_player, bolt) {
    if ((this.invincible && this.invincibilityTimer > 0) || !bolt.active) return;
    bolt.destroy();
    this.takeDamage();
  }

  killEnemy(enemy) {
    if (enemy.fireTimer) enemy.fireTimer.remove();
    const { x, y, type } = enemy;
    this.boom(x, y, type === 'heavy' ? 'xlg' : 'xdeath');
    this.sfx.explode?.play();
    enemy.destroy();

    this.combo++;
    if (this.comboTimer) this.comboTimer.remove();
    this.comboTimer = this.time.delayedCall(1500, () => { this.combo = 0; this.comboTimer = null; });

    const base   = { scout: 100, fighter: 150, heavy: 300 }[type] ?? 100;
    const mult   = Math.min(this.combo, 3);
    const earned = base * mult;
    this.addScore(earned);
    this.scorePopup(x, y, earned, mult);
    this.maybeDrop(x, y);
  }

  takeDamage() {
    if (this.shield) {
      this.shield = false;
      if (this.shieldGfx) { this.shieldGfx.destroy(); this.shieldGfx = null; }
      this.shake('playerDamage');
      return;
    }
    this.lives--;
    this.updateLivesIcons();
    this.shake('playerDamage');
    this.sfx.explode?.play();

    if (this.lives <= 0) {
      this.boom(this.player.x, this.player.y, 'xlg');
      this.player.setVisible(false);
      this.sfx.death?.play();
      this.over = true;
      this.time.delayedCall(1400, () => this.showGameOver(), [], this);
      return;
    }

    this.invincible = true;
    this.invincibilityTimer = 800;  // 800ms invincibility
    this.tweens.add({
      targets: this.player, alpha: 0.15, duration: 80,
      yoyo: true, repeat: 9,
      onComplete: () => { this.player.setAlpha(1); this.invincible = false; }
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  addScore(n) {
    this.score += n;
    this.txtScore.setText(`SCORE: ${this.score}`);
  }

  updateLivesIcons() {
    this.lifeIcons.forEach(ic => ic.destroy());
    this.lifeIcons = [];
    for (let i = 0; i < this.lives; i++) {
      this.lifeIcons.push(
        this.add.image(16 + i * 24, 18, 'ship1')
          .setScale(0.45).setAngle(-90).setDepth(10)
      );
    }
  }

  scorePopup(x, y, earned, mult) {
    const color  = mult >= 3 ? '#ff8800' : mult === 2 ? '#ffee00' : '#ffffff';
    const prefix = mult > 1 ? `×${mult} ` : '';
    const txt    = this.add.text(x, y - 20, `${prefix}+${earned}`, {
      fontSize: mult > 1 ? '17px' : '14px', color,
      fontFamily: 'monospace', fontStyle: mult > 1 ? 'bold' : 'normal'
    }).setOrigin(0.5).setDepth(15);
    this.tweens.add({ targets: txt, y: txt.y - 40, alpha: 0, duration: 800,
      ease: 'Power1', onComplete: () => txt.destroy() });
  }

  boom(x, y, animKey) {
    const first = { xsm:'xsm1', xhit:'xhit1', xlg:'xlg1', xdeath:'xdeath0' }[animKey] || 'xsm1';
    const s     = this.add.sprite(x, y, first).setDepth(5).play(animKey);
    s.once('animationcomplete', () => s.destroy());
  }

  showGameOver() {
    // Check if score is in top 10 or if leaderboard is empty
    const board = LeaderboardManager.getTop10();
    const rank = LeaderboardManager.getRank(this.score);
    const isTopScore = rank <= MAX_LEADERBOARD_ENTRIES;

    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setDepth(20);
    this.add.text(W / 2, H / 2 - 110, 'GAME OVER', {
      fontSize: '52px', color: '#ff3333', fontFamily: 'monospace', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(21);
    this.add.text(W / 2, H / 2 - 45, `SCORE: ${this.score}`, {
      fontSize: '28px', color: '#ffffff', fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(21);

    this.add.text(W / 2, H / 2 + 5, `WAVES: ${this.waveCount}   BOSSES: ${this.bossEncounters}`, {
      fontSize: '14px', color: '#aaaaaa', fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(21);

    if (isTopScore) {
      // Name entry for top scores
      this.add.text(W / 2, H / 2 + 40, 'ENTER YOUR NAME:', {
        fontSize: '14px', color: '#ffff88', fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(21);

      const inputField = this.add.text(W / 2, H / 2 + 65, '___', {
        fontSize: '16px', color: '#88ff88', fontFamily: 'monospace', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(21);

      let playerName = '';
      const maxChars = 8;

      this.input.keyboard.on('keydown', (event) => {
        const key = event.key.toUpperCase();
        if (/^[A-Z0-9]$/.test(key) && playerName.length < maxChars) {
          playerName += key;
          inputField.setText(playerName || '___');
        } else if (event.key === 'Backspace' && playerName.length > 0) {
          playerName = playerName.slice(0, -1);
          inputField.setText(playerName || '___');
        } else if (event.key === 'Enter' && playerName.length > 0) {
          this.submitScore(playerName);
        }
      });

      this.add.text(W / 2, H / 2 + 105, 'ENTER to submit  ·  ESC to skip', {
        fontSize: '12px', color: '#666666', fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(21);

      this.input.keyboard.once('keydown-ESC', () => this.goToTitle());
    } else {
      // Not a top score
      this.add.text(W / 2, H / 2 + 40, `RANK: ${rank} / ${board.length || '?'}`, {
        fontSize: '16px', color: '#ff9999', fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(21);

      this.add.text(W / 2, H / 2 + 80, 'ENTER → PLAY AGAIN  ·  ESC → TITLE', {
        fontSize: '14px', color: '#666666', fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(21);

      this.input.keyboard.once('keydown-ENTER', () => this.scene.restart());
      this.input.keyboard.once('keydown-ESC',   () => this.goToTitle());
    }
  }

  submitScore(playerName) {
    const rank = LeaderboardManager.addScore(playerName, this.score, this.waveCount);

    // Show rank confirmation
    this.add.text(W / 2, H / 2 + 100, `YOU RANKED #${rank}!`, {
      fontSize: '18px', color: '#ffcc00', fontFamily: 'monospace', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(22);

    this.add.text(W / 2, H / 2 + 130, 'ENTER → PLAY AGAIN  ·  ESC → VIEW LEADERBOARD', {
      fontSize: '12px', color: '#666666', fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(22);

    this.input.keyboard.once('keydown-ENTER', () => this.scene.restart());
    this.input.keyboard.once('keydown-ESC',   () => this.scene.start('Leaderboard'));
  }

  goToTitle() {
    this.scene.start('Title');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  LEADERBOARD SCENE
// ─────────────────────────────────────────────────────────────────────────────
class LeaderboardScene extends Phaser.Scene {
  constructor() { super('Leaderboard'); }

  create() {
    const cx = W / 2;

    this.bgBack   = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-back');
    this.bgPlanet = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-planet');
    this.bgStars  = this.add.tileSprite(W / 2, H / 2, W, H, 'bg-stars');

    this.add.text(cx, 30, 'LEADERBOARD', {
      fontSize: '44px', color: '#44aaff', fontFamily: 'monospace', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10);

    const board = LeaderboardManager.getTop10();
    let y = 90;

    if (board.length === 0) {
      this.add.text(cx, H / 2, 'NO SCORES YET\nBE THE FIRST!', {
        fontSize: '20px', color: '#aaaaaa', fontFamily: 'monospace', align: 'center'
      }).setOrigin(0.5).setDepth(10);
    } else {
      board.forEach((entry, i) => {
        const rank = i + 1;
        const rankText = this.add.text(20, y, `${rank}.`, {
          fontSize: '16px', color: '#ff6600', fontFamily: 'monospace', fontStyle: 'bold'
        }).setOrigin(0, 0).setDepth(10);

        const nameText = this.add.text(55, y, entry.name, {
          fontSize: '16px', color: '#88ff88', fontFamily: 'monospace'
        }).setOrigin(0, 0).setDepth(10);

        const scoreText = this.add.text(W - 100, y, `${entry.score}`, {
          fontSize: '16px', color: '#ffff88', fontFamily: 'monospace'
        }).setOrigin(1, 0).setDepth(10);

        const waveText = this.add.text(W - 20, y, `W${entry.wave}`, {
          fontSize: '12px', color: '#6699ff', fontFamily: 'monospace'
        }).setOrigin(1, 0).setDepth(10);

        y += 36;
      });
    }

    const backBtn = this.add.text(cx, H - 50, '< BACK TO TITLE', {
      fontSize: '16px', color: '#6699ff', fontFamily: 'monospace'
    }).setOrigin(0.5).setDepth(10);
    backBtn.setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => this.scene.start('Title'));
    backBtn.on('pointerover', () => backBtn.setColor('#88bbff'));
    backBtn.on('pointerout', () => backBtn.setColor('#6699ff'));

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Title'));
    this.input.on('pointerdown', () => this.scene.start('Title'));
  }

  update() {
    this.bgBack.tilePositionY   -= 0.35;
    this.bgPlanet.tilePositionY -= 0.12;
    this.bgStars.tilePositionY  -= 1.4;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  BOOT
// ─────────────────────────────────────────────────────────────────────────────
new Phaser.Game({
  type:            Phaser.AUTO,
  width:           W,
  height:          H,
  backgroundColor: '#04040f',
  scale: {
    mode:       Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade:  { gravity: { y: 0 }, debug: false },
  },
  scene: [PreloadScene, TitleScene, GameScene, LeaderboardScene],
});
