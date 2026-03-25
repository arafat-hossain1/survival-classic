# 🎮 Development Checklist

## ✅ COMPLETED SCRIPTS

- [x] **PlayerController.cs** - Core player logic (movement, growth, eating)
- [x] **BotController.cs** - AI enemy behavior (seeking, avoiding, hunting)
- [x] **PelletSpawner.cs** - Spawn & destroy pellets on the map
- [x] **ArenaController.cs** - Shrinking boundaries & damage zones
- [x] **AbilityManager.cs** - Special powers with cooldowns & effects
- [x] **GameManager.cs** - Game state, win conditions, bot spawning
- [x] **UIManager.cs** - HUD display & game over screen

---

## 🔧 NEXT TASKS (After Unity Setup)

### Visual Polish
- [ ] Create/import dot sprites (Player, Bot, Pellet)
- [ ] Add particle effects:
  - [ ] On pellet collection
  - [ ] On player kill
  - [ ] On ability activation
  - [ ] Arena damage indicator
- [ ] Implement camera follow script (smooth tracking)
- [ ] Add kill streak glow animation

### Audio & Feedback
- [ ] Add collect pellet SFX
- [ ] Add eat player SFX
- [ ] Add ability activation sounds
- [ ] Add background music (looping)
- [ ] Add game over fanfare

### Gameplay Refinement
- [ ] Test & balance bot difficulty
- [ ] Adjust dash cooldown (currently 1s)
- [ ] Tweak arena shrink speed
- [ ] Test ability power (costs/durations)
- [ ] Add screen edge wrapping (optional)

### Advanced Features
- [ ] Mobile touch controls
- [ ] Gamepad support
- [x] Difficulty settings (Easy/Normal/Hard bot counts)
- [ ] Leaderboard system
- [ ] Player skins & customization
- [ ] Settings menu (volume, controls mapping)

### Multiplayer (Future Phase)
- [ ] Choose networking solution (Photon/Netcode)
- [ ] Implement position sync
- [ ] Sync mass/scale changes
- [ ] Sync ability states
- [ ] Death/respawn handling
- [ ] Lag compensation

---

## 🐛 Known Issues to Fix

- [ ] Bots sometimes get stuck on edges
- [ ] Players can dash before cooldown properly displays
- [ ] Freeze ability doesn't properly stun bots
- [ ] Invisibility doesn't prevent bot targeting (WIP)
- [ ] Camera can pan too far if player moves outside arena

---

## 📝 Code Quality Tasks

- [ ] Add XML documentation comments
- [ ] Add input validation in all scripts
- [ ] Add object pooling for pellets (performance)
- [ ] Create custom editor scripts for quick testing
- [ ] Add debug visualizers (Gizmos)

---

## 🎯 Testing Checklist

- [ ] Player can move smoothly
- [ ] Pellets spawn and disappear correctly
- [ ] Eating smaller players works
- [ ] Arena shrinks on schedule
- [ ] Abilities activate with hotkeys
- [ ] UI updates in real-time
- [ ] Win condition triggers
- [ ] Game restart works

---

## 📊 Performance Optimization

- [ ] Profile with Profiler (target 60 FPS)
- [ ] Implement pellet object pooling
- [ ] Reduce physics collision checks (layers)
- [ ] Optimize bot decision-making (less frequent updates)
- [ ] Test on mobile (low-end device)

---

## 🚀 Release Prep

- [ ] Build to WebGL
- [ ] Build to Windows/Mac/Linux
- [ ] Create itch.io page
- [ ] Write game description
- [ ] Add screenshots/GIF demo
- [ ] Create trailer (optional)

---

### Priority Order
1. Unity setup + prefabs + sprites
2. Fix any script errors
3. Basic gameplay pass (movement, eating, shrinking)
4. Visual polish (particles, animations)
5. Audio design
6. Balance testing
7. Release!

---

**Last Updated:** March 23, 2026
