# Retro Space Shooter — Game Specification

## Overview

A vertical-scrolling retro space shooter built with **Phaser 3** (JavaScript), playable in any web browser.
The player pilots a spaceship from the bottom of the screen, shooting upward at descending enemies and asteroids.
Three milestones, each producing a fully playable build.

All art assets come from the Legacy Collection at:
`C:\Users\sibo2\Downloads\Legacy Collection\Legacy Collection\Assets\`

---

## Requirements

### Gameplay
- Vertical scrolling: player at bottom, enemies descend from the top
- Player moves in all four directions within screen bounds
- Player fires a continuous laser when holding the shoot key (Space or auto-fire option)
- Three enemy types with distinct movement patterns
- Asteroids as environmental hazards
- Boss fight at the end of every full wave cycle
- Player has 3 lives; losing all lives ends the run
- Score increases per enemy kill; bonus for boss kill
- Increasing difficulty: enemies move faster and shoot more frequently over time

### Controls
- Arrow keys or WASD to move
- Space to shoot
- Enter to start / restart

### Technical
- Phaser 3, plain HTML + JavaScript (no bundler required)
- Target resolution: 480×640 (portrait, 3:4 aspect)
- Parallax scrolling background (3 layers)
- All assets loaded from a local `assets/` folder
- Runs entirely offline — no server required, open `index.html` in a browser

### Audio
- Sound effects for shooting, hit, and explosion
- All audio from the SpaceShooter pack WAV files

---

## Assets

Assets will be copied from the Legacy Collection into `assets/` subdirectories.

### Player Ship
| Asset | Source |
|---|---|
| Player ship spritesheet (3 frames) | `Packs\SpaceShooter\Space Shooter files\player\sprites\player1.png` → `player3.png` |

### Bullets / Lasers
| Asset | Source |
|---|---|
| Player laser (2 frames) | `Packs\SpaceShooter\Space Shooter files\shoot\shoot1.png`, `shoot2.png` |
| Enemy projectile (2 frames) | `Misc\EnemyProjectile\Sprites\frame1.png`, `frame2.png` |

### Enemies
| Asset | Source |
|---|---|
| Enemy type A — scout (5 frames) | `Packs\SpaceShooter\Space Shooter files\enemy\sprites\enemy1.png` → `enemy5.png` |
| Enemy type B — fighter (4–5 frames) | `Characters\top-down-shooter-enemies\sprites\enemy-02\` |
| Enemy type C — heavy (4 frames) | `Characters\top-down-shooter-enemies\sprites\enemy-03\` |
| Enemy death explosion (7 frames) | `Characters\top-down-shooter-enemies\sprites\enemy-death\` |

### Boss
| Asset | Source |
|---|---|
| Boss body (5 frames) | `Misc\top-down-boss\PNG\spritesheets\boss.png` |
| Boss left cannon | `Misc\top-down-boss\PNG\spritesheets\cannon-left.png` |
| Boss right cannon | `Misc\top-down-boss\PNG\spritesheets\cannon-right.png` |
| Boss energy rays (11 frames) | `Misc\top-down-boss\PNG\spritesheets\rays.png` |
| Boss bolt projectile (2 frames) | `Misc\top-down-boss\PNG\spritesheets\bolt.png` |

### Asteroids
| Asset | Source |
|---|---|
| Large asteroid | `Packs\SpaceShooter\Space Shooter files\asteroids\asteroid.png` |
| Small asteroid | `Packs\SpaceShooter\Space Shooter files\asteroids\asteroid-small.png` |

### Explosions & Effects
| Asset | Source |
|---|---|
| Small explosion — player bullets (5 frames) | `Packs\SpaceShooter\Space Shooter files\explosion\sprites\` |
| Hit flash (4 frames) | `Packs\SpaceShooter\Space Shooter files\Hit\sprites\` |
| Muzzle flash | `Packs\SpaceShooter\Space Shooter files\flash\flash.png` |
| Large explosion A (8 frames) | `Misc\Explosions pack\explosion-1-a\Sprites\` |
| Large explosion B (8 frames) | `Misc\Explosions pack\explosion-1-b\Sprites\` |
| Large explosion C (10 frames) | `Misc\Explosions pack\explosion-1-c\Sprites\` |

### Background (Parallax, 3 layers)
| Asset | Source |
|---|---|
| Layer 1 — deep space (slowest) | `Packs\SpaceShooter\Space Shooter files\background\layered\bg-back.png` |
| Layer 2 — stars | `Packs\SpaceShooter\Space Shooter files\background\layered\bg-stars.png` |
| Layer 3 — planet (fastest) | `Packs\SpaceShooter\Space Shooter files\background\layered\bg-planet.png` |

### Audio
| Asset | Source |
|---|---|
| Player shoot | `Packs\SpaceShooter\Space Shooter files\Sound FX\shot 1.wav` |
| Hit on enemy | `Packs\SpaceShooter\Space Shooter files\Sound FX\hit.wav` |
| Explosion | `Packs\SpaceShooter\Space Shooter files\Sound FX\explosion.wav` |
| Player death | `Packs\SpaceShooter\Space Shooter files\Sound FX\shot 2.wav` (reused, pitched down) |

---

## Milestone 1 — Core Loop

**Goal:** A complete, self-contained game you can lose and restart.

### What's in it
- `index.html` + `game.js` (single JS file, no build step)
- Parallax scrolling background (all 3 layers)
- Player ship renders and moves with arrow keys / WASD
- Space to shoot; laser travels up the screen
- Enemy type A (scout) spawns in rows, moves straight down
- Enemy is destroyed on bullet hit → small explosion
- Player is destroyed on enemy/asteroid collision → large explosion → respawn or game over
- 3 lives displayed top-left; score displayed top-right
- Asteroids spawn randomly and drift downward
- Collision: player bullets destroy enemies, enemies/asteroids destroy player
- Simple "GAME OVER — Press Enter to restart" screen

### Assets used in M1
- Player ship, player laser, muzzle flash
- Enemy type A (scout)
- Small explosion, hit flash, large explosion A
- Large asteroid, small asteroid
- All 3 background layers
- All 4 sound effects

---

## Milestone 2 — Three Enemy Types + Waves

**Goal:** Structured waves with variety, lives UI, difficulty ramp.

### What's added
- Enemy type B (fighter): spawns in V-formation, zigzags left–right as it descends
- Enemy type C (heavy): moves slowly, fires enemy projectiles downward at the player
- Enemy projectile: animated bolt that travels toward the player
- Wave system: each wave sends a mix of enemy types; after 5 waves, difficulty increases (speed, spawn rate, firing rate)
- Lives displayed as ship icons (not just a number)
- Score multiplier: destroy enemies in quick succession for a x2 / x3 bonus
- Enemy death explosion uses the 7-frame `enemy-death` sprites
- askuserquestiontool anything else to add, power ups shield upgrade guns etc

### Assets added in M2
- Enemy type B sprites, enemy type C sprites, enemy-death sprites
- Enemy projectile sprites

---

## Milestone 3 — Boss Fight + Polish

**Goal:** A complete game arc with a boss, main menu, and high score.

### What's added
- After every 5th wave: boss appears at top of screen
  - Boss body animates (idle pulse)
  - Cannons rotate to track the player
  - Phase 1: fires bolt projectiles in spread patterns
  - Phase 2 (below 50% HP): activates energy rays (sweeping beam attack)
  - Boss health bar displayed at top of screen
  - Boss death: sequence of large explosions (A, B, C variants) across the body
- Main menu screen: title text + "Press Enter to Play"
- High score: best score stored in `localStorage`, shown on game over screen
- Screen shake on player hit
- Brief invincibility frames after player is hit (flashing sprite)

### Assets added in M3
- Boss body, cannon-left, cannon-right, rays, bolt
- Large explosion B + C (for boss death sequence)

---

## File Structure (target)

```
Space shooter/
├── index.html
├── game.js
└── assets/
    ├── bg-back.png
    ├── bg-stars.png
    ├── bg-planet.png
    ├── player1.png / player2.png / player3.png
    ├── shoot1.png / shoot2.png
    ├── flash.png
    ├── enemy-scout1.png … enemy-scout5.png
    ├── enemy-fighter/   (frames)
    ├── enemy-heavy/     (frames)
    ├── enemy-death/     (frames)
    ├── enemy-projectile1.png / enemy-projectile2.png
    ├── asteroid.png / asteroid-small.png
    ├── explosion/       (small, 5 frames)
    ├── explosion-large-a/ … explosion-large-c/
    ├── hit1.png … hit4.png
    ├── boss.png
    ├── cannon-left.png / cannon-right.png
    ├── rays.png
    ├── bolt.png
    └── sfx/
        ├── shot.wav
        ├── hit.wav
        ├── explosion.wav
        └── death.wav
```
