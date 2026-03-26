const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const TICK_RATE = 30;
const SNAPSHOT_RATE = 20;

const WORLD = {
  width: 12000,
  height: 12000,
  wrap: true,
};

const PLAYER_DEFAULT = {
  mass: 10,
  baseSpeed: 220,
};

const PELLETS = {
  maxCount: 240,
  radius: 3,
  mass: 1,
  growthRate: 1.2,
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

const rootClientPath = path.join(__dirname, '..');
app.use(express.static(rootClientPath));

app.get('/health', (req, res) => {
  res.json({ ok: true, players: game.players.size });
});

const game = {
  players: new Map(),
  pellets: [],
  nextPelletId: 1,
  lastTickAt: Date.now(),
};

function randomSpawn() {
  return {
    x: (Math.random() - 0.5) * 1200,
    y: (Math.random() - 0.5) * 1200,
  };
}

function randomWorldPosition() {
  return {
    x: (Math.random() - 0.5) * WORLD.width,
    y: (Math.random() - 0.5) * WORLD.height,
  };
}

function createPellet() {
  const pos = randomWorldPosition();
  return {
    id: game.nextPelletId++,
    x: pos.x,
    y: pos.y,
    type: 'normal',
  };
}

function maintainPelletPopulation() {
  while (game.pellets.length < PELLETS.maxCount) {
    game.pellets.push(createPellet());
  }
}

function wrapCoordinate(value, size) {
  if (!WORLD.wrap) return value;
  const half = size / 2;
  if (value > half) return value - size;
  if (value < -half) return value + size;
  return value;
}

function getWrappedDelta(delta, size) {
  if (!WORLD.wrap) return delta;
  const half = size / 2;
  if (delta > half) return delta - size;
  if (delta < -half) return delta + size;
  return delta;
}

function updatePlayer(player, dt) {
  if (player.effects.freezeUntil > Date.now()) {
    player.vx = 0;
    player.vy = 0;
    return;
  }

  const dx = getWrappedDelta(player.targetX - player.x, WORLD.width);
  const dy = getWrappedDelta(player.targetY - player.y, WORLD.height);
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance > 0.001) {
    const speedFalloff = Math.max(0.45, 1 - Math.min(player.mass / 240, 0.55));
    const boostMult = player.effects.boostUntil > Date.now() ? 1.7 : 1;
    const speed = PLAYER_DEFAULT.baseSpeed * speedFalloff * boostMult;

    player.vx = (dx / distance) * speed;
    player.vy = (dy / distance) * speed;
  } else {
    player.vx = 0;
    player.vy = 0;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = wrapCoordinate(player.x, WORLD.width);
  player.y = wrapCoordinate(player.y, WORLD.height);
}

function runTick() {
  const now = Date.now();
  const dt = Math.min((now - game.lastTickAt) / 1000, 0.05);
  game.lastTickAt = now;

  for (const player of game.players.values()) {
    updatePlayer(player, dt);
  }

  for (const player of game.players.values()) {
    if (!player.alive) continue;

    const playerRadius = Math.sqrt(player.mass) * 2;
    for (let i = game.pellets.length - 1; i >= 0; i--) {
      const pellet = game.pellets[i];
      const dx = getWrappedDelta(player.x - pellet.x, WORLD.width);
      const dy = getWrappedDelta(player.y - pellet.y, WORLD.height);
      const distSq = dx * dx + dy * dy;
      const minDistance = playerRadius + PELLETS.radius;

      if (distSq <= minDistance * minDistance) {
        player.mass += PELLETS.mass * PELLETS.growthRate;
        game.pellets.splice(i, 1);
      }
    }
  }

  maintainPelletPopulation();
}

function createSnapshot() {
  return {
    t: Date.now(),
    world: WORLD,
    players: Array.from(game.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      mass: p.mass,
      color: p.color,
      alive: p.alive,
      effects: {
        boostActive: p.effects.boostUntil > Date.now(),
        shieldActive: p.effects.shieldUntil > Date.now(),
        freezeActive: p.effects.freezeUntil > Date.now(),
        invisibilityActive: p.effects.invisibilityUntil > Date.now(),
      },
    })),
    pellets: game.pellets.map((pellet) => ({
      id: pellet.id,
      x: pellet.x,
      y: pellet.y,
      type: pellet.type,
    })),
  };
}

function generateColor() {
  const palette = ['#3ee87f', '#52b8ff', '#ff8b5f', '#f2d85c', '#df89ff', '#4df2df'];
  return palette[Math.floor(Math.random() * palette.length)];
}

function applyFreezePulse(sourceId) {
  const source = game.players.get(sourceId);
  if (!source) return;

  const freezeRadius = 460;
  const now = Date.now();

  for (const player of game.players.values()) {
    if (player.id === sourceId || !player.alive) continue;
    const dx = getWrappedDelta(player.x - source.x, WORLD.width);
    const dy = getWrappedDelta(player.y - source.y, WORLD.height);
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance <= freezeRadius) {
      player.effects.freezeUntil = Math.max(player.effects.freezeUntil, now + 1000);
    }
  }
}

io.on('connection', (socket) => {
  const spawn = randomSpawn();
  const player = {
    id: socket.id,
    name: `P-${socket.id.slice(0, 4)}`,
    x: spawn.x,
    y: spawn.y,
    targetX: spawn.x,
    targetY: spawn.y,
    vx: 0,
    vy: 0,
    mass: PLAYER_DEFAULT.mass,
    color: generateColor(),
    alive: true,
    effects: {
      boostUntil: 0,
      shieldUntil: 0,
      freezeUntil: 0,
      invisibilityUntil: 0,
    },
  };

  game.players.set(socket.id, player);

  socket.emit('session:init', {
    id: socket.id,
    world: WORLD,
  });

  socket.on('player:input', (payload = {}) => {
    const me = game.players.get(socket.id);
    if (!me) return;

    if (typeof payload.targetX === 'number') me.targetX = payload.targetX;
    if (typeof payload.targetY === 'number') me.targetY = payload.targetY;
  });

  socket.on('player:ability', (payload = {}) => {
    const me = game.players.get(socket.id);
    if (!me) return;

    if (payload.type === 'boost') {
      me.effects.boostUntil = Date.now() + 1200;
    } else if (payload.type === 'shield') {
      me.effects.shieldUntil = Date.now() + 3000;
    } else if (payload.type === 'freeze') {
      me.effects.freezeUntil = Date.now() + 1000;
      applyFreezePulse(socket.id);
    } else if (payload.type === 'invisibility') {
      me.effects.invisibilityUntil = Date.now() + 4000;
    }
  });

  socket.on('disconnect', () => {
    game.players.delete(socket.id);
  });
});

maintainPelletPopulation();

setInterval(runTick, Math.round(1000 / TICK_RATE));
setInterval(() => {
  io.emit('world:snapshot', createSnapshot());
}, Math.round(1000 / SNAPSHOT_RATE));

server.listen(PORT, () => {
  console.log(`Multiplayer server running on http://localhost:${PORT}`);
});
