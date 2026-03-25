# Last Dot Standing - Unity Setup Guide

## 📦 Project Structure Created

```
Assets/
├── Scripts/
│   ├── PlayerController.cs      (Core player movement & growth)
│   ├── PelletSpawner.cs         (Spawn collectible pellets)
│   ├── BotController.cs         (AI enemy logic)
│   ├── ArenaController.cs       (Shrinking arena system)
│   ├── AbilityManager.cs        (Special abilities: Shield, Freeze, Invisibility)
│   ├── GameManager.cs           (Game state & win conditions)
│   └── UIManager.cs             (HUD display & game over screen)
├── Prefabs/
│   ├── Player.prefab
│   ├── Bot.prefab
│   ├── Pellet.prefab
│   └── Arena.prefab
└── Sprites/
    └── (Add circle sprites here)
```

---

## 🚀 Next Steps: Unity Setup

### 1. Create Sprites
You need to create simple circle sprites for:
- **Player dot** (larger, main character)
- **Bot dot** (enemy AI)
- **Pellet** (small collectible)

Tools:
- Use Aseprite, Piskel, or online sprite generators
- Export as PNG with transparency
- Recommended sizes:
  - Player: 100x100 px
  - Bot: 100x100 px
  - Pellet: 20x20 px

### 2. Create Prefabs

#### Player Prefab
1. Create empty GameObject → name: `Player`
2. Add components:
   - **Sprite Renderer** (use player sprite)
   - **Rigidbody2D** (Gravity Scale = 0, Body Type = Dynamic)
   - **Circle Collider 2D** (isTrigger = false)
   - Attach `PlayerController.cs` script
   - Attach `AbilityManager.cs` script
3. Add tag: `Player`
4. Drag to `Assets/Prefabs/` → name: `Player.prefab`

#### Bot Prefab
1. Create empty GameObject → name: `Bot`
2. Add components:
   - **Sprite Renderer** (use bot sprite, different color like blue)
   - **Rigidbody2D** (Gravity Scale = 0, Body Type = Dynamic)
   - **Circle Collider 2D** (isTrigger = false)
   - Attach `BotController.cs` script
3. Add tag: `Bot`
4. Drag to `Assets/Prefabs/` → name: `Bot.prefab`

#### Pellet Prefab
1. Create empty GameObject → name: `Pellet`
2. Add components:
   - **Sprite Renderer** (use pellet sprite, yellow/gold)
   - **Circle Collider 2D** (isTrigger = true)
3. Add tag: `Pellet`
4. Drag to `Assets/Prefabs/` → name: `Pellet.prefab`

#### Arena Prefab
1. Create empty GameObject → name: `Arena`
2. Add components:
   - **Circle Collider 2D** (isTrigger = true, set large radius ~50)
   - **Sprite Renderer** (optional: add circle visualization)
   - Attach `ArenaController.cs` script
3. Position: (0, 0, 0)
4. Drag to `Assets/Prefabs/` → name: `Arena.prefab`

### 3. Scene Setup

1. Create new scene: `MainGame`
2. Add to scene:
   - **Canvas** (for UI)
     - Add `UIManager.cs` script
     - Create child TextMeshPro elements:
       - Mass display
       - Timer display
       - Players alive counter
       - Game over panel (hidden by default)
       - Restart button
   - **Arena** prefab
   - Empty GameObject → name: `PelletSpawner`
     - Attach `PelletSpawner.cs`
     - Assign `Pellet.prefab` to prefab field
   - Empty GameObject → name: `GameManager`
     - Attach `GameManager.cs`
     - Assign `Player.prefab` and `Bot.prefab` to fields

### 4. Important Configuration

**PlayerController.cs - Serialized Fields:**
- Move Speed: 5
- Growth Rate: 1.2
- Scale Per Mass: 0.02

**PelletSpawner.cs:**
- Max Pellets: 100
- Spawn Radius: 40
- Spawn Tick: 0.2

**BotController.cs:**
- Move Speed: 3.5
- Vision Radius: 15
- Seek Radius: 10

**ArenaController.cs:**
- Initial Radius: 50
- Final Radius: 5
- Shrink Duration: 300 (5 minutes)
- Damage Outside Zone: 0.5

**GameManager.cs:**
- Bot Count: 15 (adjust for difficulty)

### 5. Camera Setup

Main Camera:
- Position: (0, 0, -10)
- Projection: Orthographic
- Size: 25 (adjust for desired zoom)
- Follow player (optional: add smooth camera follow script)

---

## 🎮 Controls

| Input | Action |
|-------|--------|
| **Mouse Move** | Move player |
| **Space** | Dash (costs 10% mass, 1s cooldown) |
| **S** | Shield (3s invincible, 8 mass cost) |
| **F** | Freeze Pulse (1s freeze nearby, 6 mass cost) |
| **I** | Invisibility (4s invisible, 10 mass cost) |

---

## 🔧 Debugging Tips

1. **Player not moving?**
   - Ensure Rigidbody2D is NOT kinematic
   - Check mouse input in Update()

2. **Collision not working?**
   - One collider must be isTrigger, one must not
   - Enums "Player", "Bot", "Pellet" must match


3. **Arena not shrinking?**
   - Check ArenaController.cs Update() is being called
   - Verify shrinkDuration > 0

4. **Bots not spawning?**
   - Check Bot prefab is assigned in GameManager
   - Verify BotController.cs tag assignment

---

## 📊 Win Conditions

**Game Ends When:**
1. **Last Alive**: Only player remains (they win ✅)
2. **Timer Ends**: At 5:00, compare final mass (highest wins)
3. **Player Dies**: Game over (highest mass survives)

---

## 🎨 Polish Ideas

- **Particle effects** on kill
- **Sound effects** (eat, dash, ability use)
- **Leaderboard** screen
- **Mobile touch controls**
- **Difficulty levels** (bot count, shrink speed)
- **Skins** for player/bots

---

Good luck! 🚀
