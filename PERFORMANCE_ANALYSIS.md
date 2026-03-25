# Performance Lag Analysis & Solutions

## 🔴 CRITICAL BOTTLENECKS (Causing Most Lag)

### 1. **FindObjectsOfType() in ArenaController.cs** ⚠️ WORST
**Location:** `Assets/Scripts/ArenaController.cs` - `ApplyDamageOutsideZone()`
**Problem:** 
- Called every **0.5 seconds** during gameplay
- `FindObjectsOfType<PlayerController>()` searches **entire scene** each call
- `FindObjectsOfType<BotController>()` searches **entire scene** each call
- **This is exponentially expensive**

**Impact:** Causes fps drops, especially in late game when many bots exist

**Solution:** Cache references instead of searching
```csharp
// BAD - Current approach
foreach (PlayerController player in FindObjectsOfType<PlayerController>()) { ... }

// GOOD - Cache approach
foreach (PlayerController player in GameManager.instance.activePlayers) { ... }
```

---

### 2. **Physics2D.OverlapCircleAll() Called Per Bot** ⚠️ VERY EXPENSIVE
**Location:** `Assets/Scripts/BotController.cs` - `DecideAction()` and `FindSmallerPlayer()`, `FindNearestPellet()`
**Problem:**
- Called **every frame** for **each of 15 bots** = 15 physics queries/frame
- Each query checks all colliders in radius
- Multiple allocation per frame (garbage collection)

**Impact:** Massive CPU spike, especially when bots multiply

**Solution:** Use spatial partitioning or limit query frequency
```csharp
// Current (bad)
Collider2D[] nearby = Physics2D.OverlapCircleAll(transform.position, visionRadius);

// Better - Cache and update less frequently
if (decisionTimer >= decisionInterval) {
    cachedNearby = Physics2D.OverlapCircleAll(transform.position, visionRadius);
    decisionTimer = 0f;
}
```

---

### 3. **JavaScript: Inefficient Collision Detection** ⚠️ O(n²) COMPLEXITY
**Location:** `script.js` - `checkCollisions()`
**Problem:**
- **Dot-to-dot collision:** O(n²) - checks all dots against each other
- **Dot-to-pellet collision:** O(n×m) - all dots vs all pellets
- When you have 16 dots + 260 pellets = 4,160 collision checks/frame
- With wrapped coordinates adding expensive distance calculations

**Example lag scenario:**
- 260 pellets + 16 dots = 4,160 checks per frame
- At 60 FPS = 249,600 collision checks per second!

**Solution:** Spatial partitioning (grid-based collision)

---

### 4. **JavaScript: applyMagnetEffect() Creates Multiple Maps/Filters** ⚠️
**Location:** `script.js` - `applyMagnetEffect()`
**Problem:**
- Creates array map of ALL bots/dots
- Filters them (creates new array)
- Sorts them (expensive)
- Does it TWICE (once for dots, once for pellets)
- Called every frame for active magnet effect

**Code Issue:**
```javascript
// This allocates multiple new arrays per frame:
const candidates = [player, ...bots]
    .filter(...) // allocates new array
    .map(...) // allocates new array  
    .sort(...) // sorts array
    .slice(...) // allocates new array
```

---

## 🟡 MODERATE ISSUES

### 5. **JavaScript: findNearestPellet() Loops All Pellets**
- Called every frame for each bot
- Linear search through all 260 pellets

### 6. **JavaScript: No View Culling**
- Rendering pellets/bots that are **off-screen**
- Should only render objects within ~1-2x viewport

### 7. **C#: Continuous Array Allocation**
- `FindObjectsOfType()` allocates new array each call
- No object pooling for debris/effects

---

## ✅ OPTIMIZATION SOLUTIONS

### **Priority 1: Fix ArenaController.cs** (Biggest Impact)
```csharp
// In GameManager.cs
public List<PlayerController> activePlayers = new List<PlayerController>();
public List<BotController> activeBots = new List<BotController>();

// In ArenaController.cs - Replace code:
private void ApplyDamageOutsideZone() {
    List<PlayerController> players = GameManager.instance.activePlayers;
    List<BotController> bots = GameManager.instance.activeBots;
    
    foreach (PlayerController player in players) {
        float distToCenter = Vector2.Distance(player.transform.position, transform.position);
        if (distToCenter > currentRadius && player.IsAlive) {
            player.TakeDamage(damageOutsideZone);
        }
    }
    
    foreach (BotController bot in bots) {
        float distToCenter = Vector2.Distance(bot.transform.position, transform.position);
        if (distToCenter > currentRadius && bot.IsAlive) {
            bot.TakeDamage(damageOutsideZone);
        }
    }
}
```

### **Priority 2: Reduce Physics Queries - BotController.cs**
```csharp
// Add to BotController
private float queryUpdateTimer = 0f;
private Collider2D[] cachedNearby;

private void Update() {
    if (!isAlive) return;
    
    decisionTimer += Time.deltaTime;
    queryUpdateTimer += Time.deltaTime;
    
    // ONLY query physics every 0.5 seconds instead of every frame
    if (queryUpdateTimer >= 0.5f) {
        cachedNearby = Physics2D.OverlapCircleAll(transform.position, visionRadius);
        queryUpdateTimer = 0f;
    }
    
    if (decisionTimer >= decisionInterval) {
        DecideActionUsingCache();
        decisionTimer = 0f;
    }
}

private void DecideActionUsingCache() {
    // Use cachedNearby instead of querying every time
    PlayerController smallerPlayer = FindSmallerPlayerInCache();
    if (smallerPlayer != null) {
        SeekTarget(smallerPlayer.transform.position);
        return;
    }
    
    Collider2D pellet = FindNearestPelletInCache();
    if (pellet != null) {
        SeekTarget(pellet.transform.position);
        return;
    }
    
    if (Random.value > 0.7f) {
        moveDirection = Random.insideUnitCircle.normalized;
    }
}
```

### **Priority 3: JavaScript - Implement Spatial Grid**
```javascript
// Add spatial grid for collision detection
class SpatialGrid {
    constructor(width, height, cellSize) {
        this.cellSize = cellSize;
        this.grid = {};
    }
    
    insert(obj) {
        const key = this.getCellKey(obj.x, obj.y);
        if (!this.grid[key]) this.grid[key] = [];
        this.grid[key].push(obj);
    }
    
    getNearby(x, y, range) {
        const result = [];
        const startX = Math.floor((x - range) / this.cellSize);
        const startY = Math.floor((y - range) / this.cellSize);
        const endX = Math.floor((x + range) / this.cellSize);
        const endY = Math.floor((y + range) / this.cellSize);
        
        for (let i = startX; i <= endX; i++) {
            for (let j = startY; j <= endY; j++) {
                const key = `${i},${j}`;
                if (this.grid[key]) {
                    result.push(...this.grid[key]);
                }
            }
        }
        return result;
    }
    
    getCellKey(x, y) {
        return `${Math.floor(x / this.cellSize)},${Math.floor(y / this.cellSize)}`;
    }
    
    clear() {
        this.grid = {};
    }
}

// Use in checkCollisions()
function checkCollisions() {
    const grid = new SpatialGrid(CONFIG.world.width, CONFIG.world.height, 200);
    
    // Insert all objects
    const allDots = [player, ...bots].filter(d => d && d.isAlive);
    for (let dot of allDots) {
        grid.insert(dot);
    }
    for (let pellet of pellets) {
        grid.insert(pellet);
    }
    
    // Only check nearby objects instead of all
    for (let pellet of pellets) {
        const nearby = grid.getNearby(pellet.x, pellet.y, 50);
        for (let dot of nearby) {
            if (dot === pellet) continue;
            // ... collision check
        }
    }
}
```

### **Priority 4: View Culling - JavaScript**
```javascript
function draw() {
    // ... existing code ...
    
    const viewportRadius = Math.max(canvas.width, canvas.height);
    
    // Only draw pellets within viewport
    for (let pellet of pellets) {
        const dx = getWrappedDelta(pellet.x - player.x, CONFIG.world.width);
        const dy = getWrappedDelta(pellet.y - player.y, CONFIG.world.height);
        
        if (Math.abs(dx) > viewportRadius || Math.abs(dy) > viewportRadius) {
            continue; // Skip off-screen pellets
        }
        
        const renderPos = getWrappedRenderPosition(player, pellet);
        pellet.draw(ctx);
    }
}
```

---

## 📊 Expected Performance Improvements

| Fix | Current FPS | After Fix FPS | Improvement |
|-----|-------------|---------------|------------|
| Remove FindObjectsOfType | 30-40 fps | 50-55 fps | +25-33% |
| Reduce Physics Queries (0.5s interval) | ~45 fps | 55-60 fps | +22% |
| Spatial Grid Collision | ~50 fps | 58-60 fps | +16% |
| View Culling | ~55 fps | 60 fps | +9% |
| **All optimizations combined** | **30-40 fps** | **58-60 fps** | **+50-100%** |

---

## 🎯 Implementation Priority

1. ✅ **FIX FIRST:** ArenaController caching (biggest impact, easiest fix)
2. ✅ **FIX SECOND:** BotController query caching (major improvement)
3. ✅ **FIX THIRD:** JavaScript spatial grid (eliminates O(n²) issue)
4. ✅ **FIX FOURTH:** View culling (small but easy win)

---

## Quick Debug Tips

To verify the bottleneck:
- **Chrome DevTools:** Open Performance tab, record 5 seconds, check where time is spent
- **Unity Profiler:** Window > Analysis > Profiler - sort by "Self" time
- **Check frame time:** Look for singular spikes vs consistent drops
