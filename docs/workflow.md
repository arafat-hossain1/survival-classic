# 🎮 Last Dot Standing --- Development Guide (Unity + C# + GitHub Copilot)

------------------------------------------------------------------------

## 📌 Project Overview

**Core Idea:**\
Players control moving dots in a shrinking arena.\
Grow by collecting pellets.\
Eat smaller players.\
Last alive OR highest mass when timer ends wins.

------------------------------------------------------------------------

# 🧠 PHASE 1 --- Project Setup

## Step 1: Create Unity Project

-   2D Core Template
-   Project Name: `LastDotStanding`
-   Resolution: 1080x1920 (Mobile) or 1920x1080 (PC)

------------------------------------------------------------------------

## Step 2: Player Setup

### Components

-   Circle Sprite
-   Rigidbody2D (Gravity Scale = 0)
-   CircleCollider2D

### Task for Copilot

Create `PlayerController.cs`: - Move toward mouse/touch position -
Adjustable speed - Uses Rigidbody2D

------------------------------------------------------------------------

# 🧠 PHASE 2 --- Growth System

## Step 3: Pellet Spawner

Create `PelletSpawner.cs`: - Spawn pellets randomly inside arena - Max
pellet count: 100 - Respawn when collected

Pellet Object: - Small circle sprite - CircleCollider2D (isTrigger =
true)

------------------------------------------------------------------------

## Step 4: Growth Logic

Modify `PlayerController`: - On pellet collision → increase `mass` -
Scale player based on mass - Destroy pellet

Variables:

``` csharp
float mass;
float growthRate;
```

------------------------------------------------------------------------

# 🧠 PHASE 3 --- Combat System

## Step 5: AI Bots

Create `BotController.cs`: - Random movement - Seek pellets - Avoid
larger players - Chase smaller players

Spawn 10--20 bots.

------------------------------------------------------------------------

## Step 6: Eating Logic

On collision: - If mass \> enemy mass → eat them - Transfer some mass -
Destroy smaller player

------------------------------------------------------------------------

# 🧠 PHASE 4 --- Shrinking Arena

## Step 7: Arena Boundary

-   Large circle
-   CircleCollider2D

## Step 8: Shrink System

Create `ArenaController.cs`: - Gradually reduce arena size - Damage
players outside zone

Variables:

``` csharp
float shrinkSpeed;
float damageOutsideZone;
```

------------------------------------------------------------------------

# 🧠 PHASE 5 --- Dash Mechanic

## Step 9: Dash Ability

-   Press Space / UI Button
-   Boost forward
-   Lose 10% mass
-   Add cooldown

------------------------------------------------------------------------

# 🧠 PHASE 6 --- Special Abilities

## Step 10: Ability Manager

Create `AbilityManager.cs`: - Store current ability - Duration timer -
Cooldown system

### Abilities:

1.  Shield (3s invincible)
2.  Freeze Pulse (1s freeze nearby)
3.  Invisibility (Lower opacity + untargetable by bots)

------------------------------------------------------------------------

# 🧠 PHASE 7 --- Kill Streak System

Track consecutive kills: - Increase glow intensity - Add particle
effects - Reset on death

------------------------------------------------------------------------

# 🧠 PHASE 8 --- Game Manager

Create `GameManager.cs`: - Track alive players - Countdown timer -
Detect winner - Restart system

Win Conditions: - Last alive - Highest mass at timer end

------------------------------------------------------------------------

# 🧠 PHASE 9 --- UI

Add: - Mass display - Timer - Ability cooldown indicator - Mini
leaderboard

------------------------------------------------------------------------

# 🧠 PHASE 10 --- Multiplayer (Advanced)

After single-player is fun:

Use: - Unity Netcode OR - Photon Fusion

Sync: - Position - Mass - Abilities - Death state

------------------------------------------------------------------------

# 🚀 Development Order (IMPORTANT)

1.  Player Movement\
2.  Pellet System\
3.  Growth\
4.  AI Bots\
5.  Combat\
6.  Shrinking Arena\
7.  Dash\
8.  Abilities\
9.  Kill Streak\
10. Game Manager\
11. UI\
12. Polish\
13. Multiplayer

------------------------------------------------------------------------

# ⚡ Pro Tip

Build **FUN first**.\
If single-player isn't addictive, multiplayer won't fix it.

------------------------------------------------------------------------

Good luck building your game! 🎮🔥
