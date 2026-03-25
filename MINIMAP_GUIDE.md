# 🗺️ Minimap Feature Guide

## What's New?

A **real-time minimap** has been added to your game! It displays in a small window in the **top-right corner** of the screen.

---

## 📍 Minimap Features

### Visual Elements

1. **Your Player (Bright Green Dot)**
   - The bright green dot in the middle/center of the minimap
   - Has a subtle glow effect for visibility
   - Larger than other dots for easy identification

2. **Enemy Bots (Red Dots)**
   - All other combatants appear as red dots
   - Size represents their relative mass in the game world
   - Helps you track threats

3. **Arena Circle (Light Blue)**
   - Shows the boundary of the game arena (if not wrapping world)
   - Gets smaller as game progresses
   - Helps you know when to move toward center

4. **Viewport Rectangle (Green Dashed Box)**
   - Shows what part of the world is visible on your main screen
   - Helps you understand your field of view
   - Useful for strategic positioning

---

## 🎮 How to Use It

### During Gameplay
- **Look at minimap frequently** to track enemy positions
- **See where you're going** - shows the terrain ahead
- **Plan escapes** - red dots show where threats are
- **Stay in bounds** - watch the blue arena circle shrink

### Strategic Uses
- Spatial awareness while focusing on main screen
- Identify clusters of enemies to avoid
- Find safe zones away from bots
- Track if enemies are pursuing you

---

## 🎨 Minimap Design

### Position
- **Locked in top-right corner** of screen
- **Size:** 240×240 pixels
- **Always visible** during gameplay
- **Disappears during countdown** (before game starts)

### Styling
- Semi-transparent dark background for readability
- Blue glowing border
- Blurred effect for aesthetic appeal
- Z-index ensures it stays above game but below menus

---

## 📊 Map Scale

The minimap displays your entire game world in one view:
- **World size:** 12,000 × 12,000 units
- **Minimap size:** 240 × 240 pixels
- **Scale factor:** ~50:1 (world units to pixels)

This means:
- In early game, bots are far apart
- By late game, they cluster as arena shrinks
- You get a clear picture of population density

---

## 💡 Tips & Tricks

1. **Check minimap every 2-3 seconds** for position updates
2. **Red dot approaching?** Prepare to dodge or dash away
3. **Lots of red dots clustered?** Stay away from that zone
4. **Far from blue arena?** Start moving toward center
5. **Viewport box small?** You're zoomed in, look around more

---

## 🔧 Technical Details

### Minimap Rendering
- **Updates every frame** (60 FPS)
- **No performance impact** (simple 2D canvas drawing)
- **Coordinate wrapping supported** (shows wraparound positioning)
- **Synchronized with game world** in real-time

### Objects Shown
- ✅ Player (green)
- ✅ Bots (red)
- ✅ Arena boundary
- ✅ Viewport indicator
- ❌ Pellets (too small to show)

---

## 📝 Implementation Details

### Files Modified
1. `index.html` - Added minimap canvas element
2. `style.css` - Added minimap styling
3. `script.js` - Added minimap rendering function

### New Code
- `drawMinimap()` function - Renders minimap each frame
- Coordinate transformation helpers
- Viewport visualization logic

---

## 🚀 Future Enhancements (Optional)

You could add:
- **Click to teleport** - Click minimap to move camera there
- **Zoom in/out** - Scroll wheel to adjust scale
- **Enemy tracking** - Mark dangerous bots differently
- **Compass** - Show cardinal directions
- **Ping system** - Teammates can ping locations
- **Loot display** - Show high-value pellets

---

## ✅ Verification Checklist

- [x] Minimap displays in top-right corner
- [x] Shows current player as green dot
- [x] Shows enemy bots as red dots
- [x] Arena circle visible
- [x] Viewport indicator shows visible area
- [x] Updates in real-time
- [x] No performance impact
- [x] Responsive to window resize
- [x] Works during gameplay
- [x] Hides during countdown

---

## Enjoy!

The minimap gives you the **spatial awareness** you need to dominate the arena. Use it to track threats, plan your movements, and stay ahead of the competition! 🎯
