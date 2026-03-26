# Last Dot Standing - Server Setup & Run Guide

## 📋 Prerequisites

Before running the server, ensure you have:

1. **Node.js installed** (v14 or higher)
   - Download from: https://nodejs.org/
   - Verify installation:
     ```
     node --version
     npm --version
     ```

2. **Dependencies installed**
   - Navigate to project directory
   - Run: `npm install` (only needed once)

---

## 🚀 Quick Start

### Step 1: Open Terminal/Command Prompt

Navigate to your project directory:
```
cd c:\Users\User\OneDrive\Desktop\Projects\Game-1
```

### Step 2: Start the Server

Run this command:
```
node server/index.js
```

### Expected Output

When server starts successfully, you should see:
```
✅ Server running at http://localhost:3000
✅ Server running at http://192.168.0.103:3000
```

The server is now **ONLINE** and ready to accept connections.

---

## 🎮 Access the Game

Once the server is running, open your browser and go to:

### Local Machine:
```
http://localhost:3000
```

### From Another Device (Mobile/Tablet/Another Computer):
```
http://192.168.0.103:3000
```

> **Note:** Replace `192.168.0.103` with your actual local network IP address if different.

### To Find Your IP Address:

**Windows:**
```
ipconfig
```
Look for "IPv4 Address" (usually starts with 192.168.x.x)

**Mac/Linux:**
```
ifconfig
```

---

## 🎯 Game Modes

### Single Player (Default)
1. Go to http://192.168.0.103:3000
2. Click "Start Game"
3. Select "Single Player" mode
4. Choose difficulty (Easy/Normal/Hard)
5. Click "Start Game"

### Multiplayer
1. Go to http://192.168.0.103:3000
2. Click "Start Game"
3. Select "Multiplayer" mode
4. Choose difficulty
5. Click "Start Game"
6. Other players connect to same URL

---

## 📱 Mobile Play

### On Mobile Device:

1. **Find your Server IP:**
   - On Windows, run: `ipconfig`
   - Note the IPv4 Address (e.g., `192.168.0.103`)

2. **On Mobile Browser:**
   - Type: `http://192.168.0.103:3000`
   - (Replace IP with your actual address)

3. **Joystick Controls:**
   - Screen width ≤ 768px triggers mobile mode
   - Drag virtual joystick (bottom-left) to move
   - Transparent leaderboard shows player ranks (top-right)
   - Minimap shows all players (top-right corner)

---

## ⏹️ Stop the Server

Press **`Ctrl + C`** in the terminal

Expected output:
```
^C
Server stopped.
```

---

## 🔧 Troubleshooting

### Issue: "Port 3000 already in use"

**Solution:** Kill the process using port 3000

**Windows:**
```
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```
Then restart with: `node server/index.js`

**Mac/Linux:**
```
lsof -i :3000
kill -9 <PID>
```

---

### Issue: "Cannot find module 'socket.io'"

**Solution:** Install dependencies
```
npm install
```

---

### Issue: "Cannot find module 'express'"

**Solution:** Install dependencies
```
npm install
```

---

### Issue: "Browser shows blank/old version"

**Solution:** Hard refresh your browser
- Press: **`Ctrl + Shift + R`** (Windows)
- Or: **`Cmd + Shift + R`** (Mac)
- This clears cache and loads fresh files

---

### Issue: Mobile doesn't see the joystick

**Solution:**
1. Make sure browser window width ≤ 768px
2. Refresh the page: `Ctrl + Shift + R` (hard refresh)
3. Check you're accessing via `http://192.168.0.103:3000` (not localhost)

---

## 📊 Server Health Check

To verify server is running and accepting connections:

```
http://192.168.0.103:3000/health
```

Expected response:
```json
{"ok":true,"players":0}
```

This shows:
- `"ok": true` — Server is alive
- `"players": 0` — Number of connected players

---

## 🎛️ Server Configuration

The server runs on:
- **Port:** 3000 (can be changed with `PORT=5000 node server/index.js`)
- **CORS:** Enabled (accepts connections from any origin)
- **Tick Rate:** 30 Hz (game physics updates)
- **Snapshot Rate:** 20 Hz (player position sync)

---

## 📝 Common Commands

### Start server:
```
node server/index.js
```

### Start with custom port:
```
PORT=5000 node server/index.js
```

### Install dependencies (first time only):
```
npm install
```

### Check Node version:
```
node --version
```

### Check available processes on port 3000:
```
netstat -ano | findstr :3000
```

---

## ✅ Verification Checklist

After starting server, verify:

- [ ] Terminal shows "Server running at http://localhost:3000"
- [ ] Browser loads game at http://192.168.0.103:3000
- [ ] Health endpoint works: http://192.168.0.103:3000/health
- [ ] Single player mode works (bots appear)
- [ ] Multiplayer mode shows waiting state (if 2nd player joins)
- [ ] Mobile browser shows joystick (if width ≤ 768px)
- [ ] Transparent leaderboard visible (top-right)
- [ ] Minimap shows players (top-right corner)

---

## 🌐 Network Setup (Optional)

### To allow other networks to connect:

1. Find your computer's external IP (if on different network)
2. Ensure firewall allows port 3000:
   - Windows Firewall: Allow `node.exe` port 3000
   - Or disable firewall for testing

3. Share URL: `http://<YOUR_IP>:3000`

---

## 🛑 Kill All Node Processes (If Stuck)

**Windows:**
```
taskkill /IM node.exe /F
```

**Mac/Linux:**
```
killall node
```

Then restart: `node server/index.js`

---

## 📞 Support

If server won't start:

1. Check Node.js is installed: `node --version`
2. Install dependencies: `npm install`
3. Verify port 3000 is free: `netstat -ano | findstr :3000`
4. Try custom port: `PORT=8000 node server/index.js`
5. Check browser cache: `Ctrl+Shift+R` (hard refresh)

---

**Happy gaming! 🎮**
