# 🎮 Last Dot Standing

> An Agar.io-inspired multiplayer arena game where moving dots compete to be the last one standing.

## 🎯 Core Gameplay

- **Start**: Everyone begins equal size
- **Grow**: Collect tiny pellets to increase mass
- **Combat**: Eat smaller players to steal their mass
- **Dash**: Boost forward at the cost of 10% your mass
- **Special Abilities**: Shield, Freeze, Invisibility (temporary buffs)
- **Shrinking Arena**: Map shrinks over time, forcing fights
- **Win**: Last alive OR highest mass when timer ends

---

## ⚡ Features

### ✅ Implemented
- [x] Player movement (mouse/touch follow)
- [x] Growth system (pellet collection & scaling)
- [x] AI Bots (15+ enemies with smart targeting)
- [x] Eating mechanic (absorb smaller players)
- [x] Shrinking arena (damage outside zone)
- [x] Dash ability (movement boost, mass cost)
- [x] Special abilities with cooldowns:
  - [x] **Shield** - Temporary invincibility
  - [x] **Freeze Pulse** - Stun nearby enemies
  - [x] **Invisibility** - Hide from AI targeting
- [x] Kill streak system (glow effects)
- [x] Game manager & win condition detection
- [x] UI display (mass, timer, players alive)

### 🔄 In Development / Ideas
- [ ] Particle effects (kills, abilities, pellet collection)
- [ ] Sound design (SFX + background music)
- [ ] Multiplayer networking (Photon/Netcode)
- [ ] Mobile optimizations & touch controls
- [ ] Leaderboard / stats tracking
- [ ] Skins & cosmetics
- [ ] Difficulty levels (adjust bot count/skill)
- [ ] Power-up drops (rare high-mass pellets)
- [ ] Camera follow (smooth zoom based on arena size)

---

## 📂 Project Structure

```
Game-1/
├── Assets/
│   ├── Scripts/              # Core game logic
│   ├── Prefabs/              # Player, Bot, Pellet, Arena
│   ├── Sprites/              # Dot graphics
│   └── Scenes/               # MainGame scene
├── docs/
│   └── workflow.md           # Development guide
├── SETUP.md                  # Unity setup instructions
├── README.md                 # This file
└── index.html / style.css   # (Legacy web files - not used)
```

---

## 🔧 Tech Stack

- **Engine**: Unity (2D)
- **Language**: C#
- **Platform**: PC & Mobile (WebGL/Build)
- **Networking** (future): Photon/NetCode

---

## 🚀 Getting Started

### Prerequisites
- Unity 2022 LTS or newer
- TextMeshPro (included with Unity)

### Setup
1. Clone this repo
2. Open in Unity (2D Template)
3. Follow [SETUP.md](SETUP.md) for prefab & scene creation
4. Press Play ▶

### Web Multiplayer (Socket.IO, Phase 1)
1. Open terminal in [server/package.json](server/package.json)
2. Install dependencies: `npm install`
3. Start server: `npm run dev` (or `npm start`)
4. Open `http://localhost:3000` in multiple browser tabs/devices
5. Check top bar network status: `🌐 Live Match`

Notes:
- Server is authoritative for player movement snapshots.
- Current phase syncs real players and boost ability events.
- If server is unavailable, client falls back to offline/single-player behavior.

### Default Controls
| Input | Action |
|-------|--------|
| 🖱️ Mouse | Move player |
| **Space** | Dash |
| **S** | Shield |
| **F** | Freeze |
| **I** | Invisibility |

---

## 🎲 Game Balance

**Base Stats:**
- Player Start Mass: 10
- Bot Start Mass: 8-12
- Pellet Mass: 1
- Arena Shrink Time: 5 minutes

**Ability Costs:**
| Ability | Duration | Cooldown | Mass Cost |
|---------|----------|----------|-----------|
| Dash | Instant | 1s | 1 (10%) |
| Shield | 3s | 15s | 8 |
| Freeze | 1s | 12s | 6 |
| Invisibility | 4s | 20s | 10 |

---

## 🎨 Why It Works

✅ **Simple Controls** - 1 finger/mouse to play
✅ **Constant Action** - Shrinking map forces fights
✅ **Dopamine Loop** - Grow → Kill → Visual feedback
✅ **Proven Concept** - Based on Agar.io's success
✅ **Replayability** - Random bot behavior & pellet spawns

---

## 🎯 Design Philosophy

> Build FUN first.
>
> If single-player isn't addictive, multiplayer won't fix it.

Priorities:
1. **Tight Controls** - Responsive movement
2. **Clear Feedback** - Visual/audio cues for actions
3. **Balance** - Not too easy, not impossible
4. **Polish** - Smooth animations, particle effects

---

## 📈 Roadmap

**Phase 1-5: Core Gameplay** ✅
- Movement, growth, combat, dash mechanics

**Phase 6-8: Features** ✅
- Abilities, kill streak, game state management

**Phase 9-10: Content** 🔄
- UI, polish, multiplayer (future)

---

## 🤝 Contributing

Ideas welcome! Areas for contribution:
- Sprite artists (dots, effects)
- Sound designers (SFX, music)
- Network programmers (multiplayer)
- Game designers (balance, new mechanics)

---

## 📝 License

MIT License - Feel free to use, modify, and share!

---

## 🎮 Credits

Inspired by: **Agar.io**, **Slither.io**, **Splix.io**

Built with: Unity + C# + GitHub Copilot ✨

---

**Happy gaming!** 🚀🔥

Generated: March 20, 2026
