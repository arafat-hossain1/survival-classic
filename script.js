// ==================== GAME CONFIG ====================
const CONFIG = {
    canvas: {
        width: window.innerWidth,
        height: window.innerHeight
    },
    game: {
        gameDuration: 300, // 5 minutes
        arenaInitialRadius: 6000,
        arenaFinalRadius: 50,
        shrinkStartTime: 0,
        damageOutsideArena: 0.3
    },
    world: {
        width: 12000,
        height: 12000,
        wrap: true
    },
    player: {
        startMass: 10,
        moveSpeed: 290,
        growthRate: 1.2,
        dashCost: 0.1,
        dashBooost: 3,
        dashCooldown: 1,
        boostMultiplier: 1.7
    },
    bot: {
        count: 15,
        startMass: 8,
        moveSpeed: 45,
        baseSpeed: 45,
        maxSpeed: 120,
        visionRadius: 300,
        seekRadius: 250
    },
    pellets: {
        maxCount: 260,
        mass: 1,
        spawnRate: 50
    },
    obstacles: {
        count: 7,
        radius: 22,
        pulseSpeed: 3.2,
        spinSpeed: 2.2,
        hitCooldown: 6,
        spreadForce: 520,
        spreadPelletForce: 720,
        shrinkFactor: 0.42,
        minMassAfterHit: 6
    },
    powerups: {
        magnet: {
            duration: 2,
            pullRadius: 360,
            attachDistance: 140,
            pullSpeed: 460,
            maxDotTargets: 3,
            maxPelletTargets: 20
        },
        doublePoints: {
            duration: 8,
            multiplier: 2
        },
        speed: {
            duration: 7,
            multiplier: 1.35
        },
        shield: {
            duration: 4
        },
        burst: {
            bonusMass: 3
        }
    },
    pelletTypes: {
        normal: { weight: 92, mass: 1, radius: 3, color: '#ffff00' },
        magnet: { weight: 2, mass: 1, radius: 5, color: '#39d5ff' },
        double: { weight: 2, mass: 1, radius: 5, color: '#ffb347' },
        speed: { weight: 2, mass: 1, radius: 5, color: '#71ff6a' },
        shield: { weight: 1, mass: 1, radius: 5, color: '#66ffd1' },
        burst: { weight: 1, mass: 2, radius: 6, color: '#ff6a6a' }
    },
    abilities: {
        boost: { duration: 10, cooldown: 30, cost: 0, key: 'SPACE' },
        shield: { duration: 3, cooldown: 15, cost: 8, key: 'S' },
        freeze: { duration: 1, cooldown: 12, cost: 6, key: 'F' },
        invisibility: { duration: 4, cooldown: 20, cost: 10, key: 'I' }
    },
    visuals: {
        motionGridSpacing: 120,
        shadowObstacleSpacing: 260
    },
    camera: {
        // Base zoom level (1 = normal view)
        baseZoom: 1.0,
        // Minimum zoom (max zoom out when very large)
        minZoom: 0.2,
        // Maximum zoom (max zoom in when very small)
        maxZoom: 1.5,
        // Player dot radius multiplier for screen coverage (40% of screen)
        targetDotScreenPercent: 0.4,
        // Smooth zoom interpolation (0 = no smooth, 1 = instant)
        zoomSmoothing: 0.1
    }
};

// ==================== GAME STATE ====================
let gameState = {
    isRunning: false,
    isGameOver: false,
    elapsedTime: 0,
    playerCount: 16,
    countdownActive: true,
    countdownTime: 3
};

let hazardState = {
    activeMessage: 'Avoid red mines or you will shrink and blast everything away.',
    highlightTime: 0,
    cooldownRemaining: 0
};

let joystickState = {
    isActive: false,
    x: 0,
    y: 0,
    radius: 60,
    baseX: 0,
    baseY: 0
};

let cameraState = {
    currentZoom: 1.0,
    targetZoom: 1.0
};

// ==================== GAME OBJECTS ====================
class Dot {
    constructor(x, y, mass, color = '#00ff88', isPlayer = false) {
        this.x = x;
        this.y = y;
        this.mass = mass;
        this.color = color;
        this.isPlayer = isPlayer;
        this.isAlive = true;
        this.velocityX = 0;
        this.velocityY = 0;
        this.targetX = x;
        this.targetY = y;
        
        // Abilities
        this.abilities = {
            boost: { active: false, timeRemaining: 0, cooldown: 0 },
            shield: { active: false, timeRemaining: 0, cooldown: 0 },
            freeze: { active: false, timeRemaining: 0, cooldown: 0 },
            invisibility: { active: false, timeRemaining: 0, cooldown: 0 }
        };

        this.effects = {
            magnet: { active: false, timeRemaining: 0 },
            doublePoints: { active: false, timeRemaining: 0 },
            speed: { active: false, timeRemaining: 0 }
        };
        
        // Streak
        this.killStreak = 0;
        this.glowIntensity = 0;
    }
    
    getRadius() {
        return Math.sqrt(this.mass) * 2;
    }
    
    moveToward(targetX, targetY, speed, deltaTime) {
        let dx = getWrappedDelta(targetX - this.x, CONFIG.world.width);
        let dy = getWrappedDelta(targetY - this.y, CONFIG.world.height);
        let distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 1) {
            this.velocityX = (dx / distance) * speed;
            this.velocityY = (dy / distance) * speed;
        } else {
            this.velocityX = 0;
            this.velocityY = 0;
        }
        
        this.x += this.velocityX * deltaTime;
        this.y += this.velocityY * deltaTime;
    }
    
    grow(pelletMass) {
        const growthMultiplier = this.effects.doublePoints.active
            ? CONFIG.powerups.doublePoints.multiplier
            : 1;
        this.mass += pelletMass * CONFIG.player.growthRate * growthMultiplier;
    }
    
    takeDamage(amount) {
        if (this.abilities.shield.active) return;
        this.mass -= amount;
        if (this.mass <= 0) this.die();
    }
    
    die() {
        this.isAlive = false;
        gameState.playerCount--;
    }
    
    updateAbilities(deltaTime) {
        for (let abilityKey in this.abilities) {
            let ability = this.abilities[abilityKey];
            if (ability.active) {
                ability.timeRemaining -= deltaTime;
                if (ability.timeRemaining <= 0) {
                    ability.active = false;
                    this.deactivateAbility(abilityKey);
                }
            }
            if (ability.cooldown > 0) {
                ability.cooldown -= deltaTime;
            }
        }

        for (let effectKey in this.effects) {
            let effect = this.effects[effectKey];
            if (effect.active) {
                effect.timeRemaining -= deltaTime;
                if (effect.timeRemaining <= 0) {
                    effect.active = false;
                    effect.timeRemaining = 0;
                }
            }
        }
        
        // Update kill streak glow
        if (this.killStreak > 0) {
            this.glowIntensity = Math.min(this.killStreak * 0.2 + 1, 3);
        }
    }
    
    activateAbility(abilityKey) {
        const ability = this.abilities[abilityKey];
        const config = CONFIG.abilities[abilityKey];
        
        if (!config || ability.cooldown > 0 || ability.active) return;
        if (this.mass < config.cost) return;
        
        this.mass -= config.cost;
        ability.active = true;
        ability.timeRemaining = config.duration;
        ability.cooldown = config.cooldown;
        
        this.applyAbilityEffect(abilityKey);
    }
    
    applyAbilityEffect(abilityKey) {
        // Effects handled in draw/collision logic
    }
    
    deactivateAbility(abilityKey) {
        // Effects removed in draw logic
    }

    consumePelletType(type) {
        switch (type) {
            case 'magnet':
                this.effects.magnet.active = true;
                this.effects.magnet.timeRemaining = CONFIG.powerups.magnet.duration;
                break;
            case 'double':
                this.effects.doublePoints.active = true;
                this.effects.doublePoints.timeRemaining = CONFIG.powerups.doublePoints.duration;
                break;
            case 'speed':
                this.effects.speed.active = true;
                this.effects.speed.timeRemaining = CONFIG.powerups.speed.duration;
                break;
            case 'shield':
                this.abilities.shield.active = true;
                this.abilities.shield.timeRemaining = Math.max(
                    this.abilities.shield.timeRemaining,
                    CONFIG.powerups.shield.duration
                );
                break;
            case 'burst':
                this.mass += CONFIG.powerups.burst.bonusMass;
                break;
            default:
                break;
        }
    }
    
    draw(ctx) {
        const radius = this.getRadius();
        
        // Draw shield if active
        if (this.abilities.shield.active) {
            ctx.strokeStyle = 'rgba(0, 255, 150, 0.8)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.effects.magnet.active) {
            ctx.strokeStyle = 'rgba(60, 210, 255, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius + 10, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.effects.doublePoints.active) {
            ctx.strokeStyle = 'rgba(255, 180, 90, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius + 14, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.effects.speed.active) {
            ctx.strokeStyle = 'rgba(110, 255, 120, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius + 18, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Draw main dot
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.abilities.invisibility.active ? 0.3 : 1;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        
        // Draw kill streak glow
        if (this.killStreak > 0) {
            ctx.strokeStyle = `rgba(255, 200, 0, ${this.glowIntensity * 0.3})`;
            ctx.lineWidth = 2 + this.killStreak;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Draw player indicator if player
        if (this.isPlayer) {
            ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('YOU', this.x, this.y);
        }
    }
}

class Pellet {
    constructor(x, y, type = 'normal') {
        this.x = x;
        this.y = y;
        this.type = type;
        const config = CONFIG.pelletTypes[type] || CONFIG.pelletTypes.normal;
        this.mass = config.mass;
        this.radius = config.radius;
        this.color = config.color;
    }
    
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        if (this.type !== 'normal') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 1.5, 0, Math.PI * 2);
            ctx.stroke();

            const ix = this.x;
            const iy = this.y;
            ctx.save();
            ctx.strokeStyle = '#111111';
            ctx.fillStyle = '#111111';
            ctx.lineWidth = 1;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            switch (this.type) {
                case 'magnet':
                    // Horseshoe magnet icon
                    ctx.beginPath();
                    ctx.arc(ix, iy, 2.1, Math.PI * 0.1, Math.PI * 0.9, true);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(ix - 1.7, iy + 0.5);
                    ctx.lineTo(ix - 1.7, iy + 2.1);
                    ctx.moveTo(ix + 1.7, iy + 0.5);
                    ctx.lineTo(ix + 1.7, iy + 2.1);
                    ctx.stroke();
                    break;

                case 'double':
                    // Two linked dots icon
                    ctx.beginPath();
                    ctx.arc(ix - 1.3, iy, 1.1, 0, Math.PI * 2);
                    ctx.arc(ix + 1.3, iy, 1.1, 0, Math.PI * 2);
                    ctx.fill();
                    break;

                case 'speed':
                    // Lightning bolt icon
                    ctx.beginPath();
                    ctx.moveTo(ix + 0.4, iy - 2.2);
                    ctx.lineTo(ix - 0.8, iy - 0.1);
                    ctx.lineTo(ix + 0.2, iy - 0.1);
                    ctx.lineTo(ix - 0.5, iy + 2.2);
                    ctx.lineTo(ix + 1.0, iy + 0.3);
                    ctx.lineTo(ix, iy + 0.3);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'shield':
                    // Small shield icon
                    ctx.beginPath();
                    ctx.moveTo(ix, iy - 2.2);
                    ctx.lineTo(ix - 1.8, iy - 1.2);
                    ctx.lineTo(ix - 1.4, iy + 0.9);
                    ctx.lineTo(ix, iy + 2.1);
                    ctx.lineTo(ix + 1.4, iy + 0.9);
                    ctx.lineTo(ix + 1.8, iy - 1.2);
                    ctx.closePath();
                    ctx.stroke();
                    break;

                case 'burst':
                    // Star burst icon
                    ctx.beginPath();
                    for (let i = 0; i < 8; i++) {
                        const angle = (Math.PI * 2 * i) / 8;
                        const inner = i % 2 === 0 ? 2.2 : 1.0;
                        const px = ix + Math.cos(angle) * inner;
                        const py = iy + Math.sin(angle) * inner;
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;

                default:
                    ctx.beginPath();
                    ctx.arc(ix, iy, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                    break;
            }

            ctx.restore();
        }
    }
}

class Obstacle {
    constructor(x, y, radius) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.spin = Math.random() * Math.PI * 2;
        this.pulse = Math.random() * Math.PI * 2;
    }

    update(deltaTime) {
        this.spin += CONFIG.obstacles.spinSpeed * deltaTime;
        this.pulse += CONFIG.obstacles.pulseSpeed * deltaTime;
    }

    draw(ctx) {
        const coreRadius = this.radius * (0.8 + 0.08 * Math.sin(this.pulse));
        const glowRadius = this.radius + 8 + 2 * Math.sin(this.pulse * 1.3);

        ctx.save();
        ctx.translate(this.x, this.y);

        const glow = ctx.createRadialGradient(0, 0, coreRadius * 0.4, 0, 0, glowRadius);
        glow.addColorStop(0, 'rgba(255, 228, 120, 0.35)');
        glow.addColorStop(0.45, 'rgba(255, 110, 80, 0.24)');
        glow.addColorStop(1, 'rgba(255, 40, 40, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#7f121d';
        ctx.beginPath();
        ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 210, 180, 0.85)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const angle = this.spin + (Math.PI * 2 * i) / 8;
            const outer = coreRadius + 6;
            const inner = coreRadius - 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
            ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
            ctx.stroke();
        }

        ctx.fillStyle = '#ffd18e';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ==================== GAME OBJECTS ====================
let player = null;
let bots = [];
let pellets = [];
let obstacles = [];
let lastPelletSpawn = 0;
let canvas = null;
let ctx = null;
let minimapCanvas = null;
let minimapCtx = null;
let lastTime = 0;
let animationFrameId = null;
let inputHandlersBound = false;

let hazardPanelEl = null;
let hazardTextEl = null;
let hazardCooldownFillEl = null;
let shockwaveFlashEl = null;

let socket = null;
let multiplayerNetStatusEl = null;
let leaderboardListEl = null;
let multiplayerMode = {
    enabled: false,
    connected: false,
    sessionId: null,
    lastInputSentAt: 0,
    inputSendIntervalMs: 50,
    connectStartedAt: 0,
    sessionTimeoutMs: 7000
};

function getMultiplayerServerUrl() {
    const params = new URLSearchParams(window.location.search);
    const queryValue = params.get('server');
    if (queryValue) return queryValue;

    if (typeof window !== 'undefined' && typeof window.MULTIPLAYER_SERVER_URL === 'string' && window.MULTIPLAYER_SERVER_URL.trim()) {
        return window.MULTIPLAYER_SERVER_URL.trim();
    }

    return undefined;
}
const difficultyPresets = {
    easy: { botCount: 8 },
    normal: { botCount: 15 },
    hard: { botCount: 24 }
};

let gameplayOptions = {
    mode: 'single',
    difficulty: 'normal',
    drawBackdrop: true
};

function getInitialPlayerCount() {
    return CONFIG.bot.count + 1;
}

function applyGameplayOptions() {
    const preset = difficultyPresets[gameplayOptions.difficulty] || difficultyPresets.normal;
    CONFIG.bot.count = preset.botCount;
}

function isMultiplayerSelected() {
    const queryParamEnabled = new URLSearchParams(window.location.search).get('mp') === '1';
    return gameplayOptions.mode === 'multiplayer' || queryParamEnabled;
}

function applyResponsiveUiMode() {
    // Apply mobile UI on ANY small screen (≤768px), regardless of game mode
    const isMobileScreen = window.innerWidth <= 768;
    document.body.classList.toggle('mobile-mp', isMobileScreen);

    const dashBtn = document.getElementById('dashBtn');
    const shieldBtn = document.getElementById('shieldBtn');
    const freezeBtn = document.getElementById('freezeBtn');
    const invisBtn = document.getElementById('invisBtn');

    if (!dashBtn || !shieldBtn || !freezeBtn || !invisBtn) return;

    if (isMobileScreen) {
        dashBtn.textContent = '⚡';
        shieldBtn.textContent = '🛡';
        freezeBtn.textContent = '❄';
        invisBtn.textContent = '👁';
    } else {
        dashBtn.textContent = 'BOOST [SPACE]';
        shieldBtn.textContent = 'SHIELD [S]';
        freezeBtn.textContent = 'FREEZE [F]';
        invisBtn.textContent = 'INVISIBILITY [I]';
    }
}

function openStartScreen() {
    const startScreen = document.getElementById('startScreen');
    const startBtn = document.getElementById('startGameBtn');
    const difficultySelect = document.getElementById('difficultySelect');
    const drawBackdropToggle = document.getElementById('drawBackdropToggle');
    const defaultModeInput = document.querySelector('input[name="gameMode"][value="single"]');

    if (!startScreen || !startBtn || !difficultySelect || !drawBackdropToggle) {
        init();
        return;
    }

    startScreen.classList.add('show');
    if (defaultModeInput) {
        defaultModeInput.checked = true;
    }
    difficultySelect.value = gameplayOptions.difficulty;
    drawBackdropToggle.checked = gameplayOptions.drawBackdrop;

    startBtn.onclick = () => {
        const selectedModeEl = document.querySelector('input[name="gameMode"]:checked');
        gameplayOptions.mode = selectedModeEl ? selectedModeEl.value : 'single';
        gameplayOptions.difficulty = difficultySelect.value || 'normal';
        gameplayOptions.drawBackdrop = drawBackdropToggle.checked;

        applyGameplayOptions();
        gameState.playerCount = getInitialPlayerCount();

        startScreen.classList.remove('show');
        init();
    };
}

function getWrappedDelta(delta, size) {
    if (!CONFIG.world.wrap) return delta;
    const half = size / 2;
    if (delta > half) return delta - size;
    if (delta < -half) return delta + size;
    return delta;
}

function wrapCoordinate(value, size) {
    if (!CONFIG.world.wrap) return value;
    const half = size / 2;
    if (value > half) return value - size;
    if (value < -half) return value + size;
    return value;
}

function wrapPosition(dot) {
    if (!dot || !CONFIG.world.wrap) return;
    dot.x = wrapCoordinate(dot.x, CONFIG.world.width);
    dot.y = wrapCoordinate(dot.y, CONFIG.world.height);
}

function getWrappedRenderPosition(viewer, target) {
    if (!viewer || !CONFIG.world.wrap) {
        return { x: target.x, y: target.y };
    }
    return {
        x: viewer.x + getWrappedDelta(target.x - viewer.x, CONFIG.world.width),
        y: viewer.y + getWrappedDelta(target.y - viewer.y, CONFIG.world.height)
    };
}

function updatePlayerTargetFromScreenPosition(clientX, clientY) {
    if (!player || !player.isAlive || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const canvasCenterX = rect.left + rect.width / 2;
    const canvasCenterY = rect.top + rect.height / 2;
    const relativeX = clientX - canvasCenterX;
    const relativeY = clientY - canvasCenterY;

    player.targetX = wrapCoordinate(player.x + relativeX, CONFIG.world.width);
    player.targetY = wrapCoordinate(player.y + relativeY, CONFIG.world.height);
    emitPlayerInput();
}

function isInteractiveTouchTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest('#abilities, #startScreen, #gameOverScreen, button, select, input, label'));
}

function updateJoystickKnob(clientX, clientY) {
    if (!joystickState.isActive) return;

    const joystickBase = document.getElementById('joystickBase');
    const joystickKnob = document.getElementById('joystickKnob');
    
    if (!joystickBase || !joystickKnob) return;

    const rect = joystickBase.getBoundingClientRect();
    const baseCenterX = rect.left + rect.width / 2;
    const baseCenterY = rect.top + rect.height / 2;
    
    // Calculate offset from center
    let offsetX = clientX - baseCenterX;
    let offsetY = clientY - baseCenterY;
    
    // Calculate distance for constraint
    const distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
    const maxDistance = joystickState.radius;
    
    // Constrain to circle
    let constrainedX = offsetX;
    let constrainedY = offsetY;
    
    if (distance > maxDistance) {
        const angle = Math.atan2(offsetY, offsetX);
        constrainedX = Math.cos(angle) * maxDistance;
        constrainedY = Math.sin(angle) * maxDistance;
    }
    
    joystickState.x = constrainedX;
    joystickState.y = constrainedY;
    
    // Update knob visual position
    joystickKnob.style.transform = `translate(calc(-50% + ${constrainedX}px), calc(-50% + ${constrainedY}px))`;
    
    // Update player target based on joystick position
    if (player && player.isAlive && canvas) {
        const strength = distance > maxDistance ? 1 : distance / maxDistance;
        const angle = Math.atan2(constrainedY, constrainedX);
        
        const screenOffsetX = Math.cos(angle) * 200 * strength;
        const screenOffsetY = Math.sin(angle) * 200 * strength;
        
        player.targetX = wrapCoordinate(player.x + screenOffsetX, CONFIG.world.width);
        player.targetY = wrapCoordinate(player.y + screenOffsetY, CONFIG.world.height);
        emitPlayerInput();
    }
}

function resetJoystick() {
    const joystickKnob = document.getElementById('joystickKnob');
    if (joystickKnob) {
        joystickKnob.style.transform = 'translate(-50%, -50%)';
    }
    joystickState.x = 0;
    joystickState.y = 0;
    joystickState.isActive = false;
}

function setupJoystickHandlers() {
    const joystickBase = document.getElementById('joystickBase');
    const joystickKnob = document.getElementById('joystickKnob');
    
    if (!joystickBase || !joystickKnob) return;
    
    // Prevent joystick from interfering with other interactions
    joystickBase.addEventListener('touchstart', (e) => {
        e.preventDefault();
        joystickState.isActive = true;
        updateJoystickKnob(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    
    document.addEventListener('touchmove', (e) => {
        if (!joystickState.isActive) return;
        e.preventDefault();
        updateJoystickKnob(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    
    document.addEventListener('touchend', (e) => {
        if (!joystickState.isActive) return;
        resetJoystick();
    }, { passive: false });
    
    // Support for mouse on desktop (for testing)
    joystickBase.addEventListener('mousedown', (e) => {
        joystickState.isActive = true;
        updateJoystickKnob(e.clientX, e.clientY);
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!joystickState.isActive) return;
        updateJoystickKnob(e.clientX, e.clientY);
    });
    
    document.addEventListener('mouseup', (e) => {
        if (!joystickState.isActive) return;
        resetJoystick();
    });
}

function getRandomPelletType() {
    const entries = Object.entries(CONFIG.pelletTypes);
    let totalWeight = 0;
    for (const [, config] of entries) {
        totalWeight += config.weight;
    }

    let roll = Math.random() * totalWeight;
    for (const [type, config] of entries) {
        roll -= config.weight;
        if (roll <= 0) {
            return type;
        }
    }

    return 'normal';
}

function applyMagnetEffect(dot, deltaTime) {
    if (!dot || !dot.isAlive || !dot.effects.magnet.active) return;

    // Magnet effect should only pull pellets, not players/bots.
    const pullRadius = CONFIG.powerups.magnet.pullRadius;
    const maxPelletCount = CONFIG.powerups.magnet.maxPelletTargets;
    const pullSpeed = CONFIG.powerups.magnet.pullSpeed;

    // Apply to nearby pellets (limit to maxPelletTargets)
    let pelletCount = 0;
    for (let pellet of pellets) {
        if (pelletCount >= maxPelletCount) break;
        
        const dx = getWrappedDelta(dot.x - pellet.x, CONFIG.world.width);
        const dy = getWrappedDelta(dot.y - pellet.y, CONFIG.world.height);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > pullRadius || distance <= 0.001) continue;
        
        const step = Math.min(pullSpeed * deltaTime, distance);
        pellet.x += (dx / distance) * step;
        pellet.y += (dy / distance) * step;
        pellet.x = wrapCoordinate(pellet.x, CONFIG.world.width);
        pellet.y = wrapCoordinate(pellet.y, CONFIG.world.height);
        pelletCount++;
    }
}

function setNetStatus(text, color = '#ff9a9a') {
    if (!multiplayerNetStatusEl) return;
    multiplayerNetStatusEl.textContent = text;
    multiplayerNetStatusEl.style.color = color;
}

function emitPlayerInput(force = false) {
    if (!socket || !multiplayerMode.connected || !player) return;
    const now = performance.now();
    if (!force && now - multiplayerMode.lastInputSentAt < multiplayerMode.inputSendIntervalMs) return;

    multiplayerMode.lastInputSentAt = now;
    socket.emit('player:input', {
        targetX: player.targetX,
        targetY: player.targetY
    });
}

function emitAbility(type) {
    if (!socket || !multiplayerMode.connected) return;
    socket.emit('player:ability', { type });
}

function spawnSinglePlayerBots() {
    if (bots.length > 0) return;

    for (let i = 0; i < CONFIG.bot.count; i++) {
        const angle = (Math.PI * 2 * i) / CONFIG.bot.count;
        const x = Math.cos(angle) * 600;
        const y = Math.sin(angle) * 600;
        const bot = new Dot(x, y, CONFIG.bot.startMass, '#ff6666');
        bot.displayName = `Bot ${i + 1}`;
        bots.push(bot);
    }

    gameState.playerCount = bots.length + 1;
}

function fallbackToSinglePlayerStatus(statusText) {
    gameplayOptions.mode = 'single';
    multiplayerMode.enabled = false;
    multiplayerMode.connected = false;
    multiplayerMode.sessionId = null;

    if (socket) {
        socket.disconnect();
        socket = null;
    }

    spawnSinglePlayerBots();
    setNetStatus(statusText || '🌐 Single Player', '#9fd0ff');
}

function applyMultiplayerSnapshot(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.players)) return;

    if (snapshot.world && typeof snapshot.world.width === 'number' && typeof snapshot.world.height === 'number') {
        CONFIG.world.width = snapshot.world.width;
        CONFIG.world.height = snapshot.world.height;
        CONFIG.world.wrap = snapshot.world.wrap !== false;
    }

    const me = snapshot.players.find(p => p.id === multiplayerMode.sessionId);
    if (me) {
        if (!player) {
            player = new Dot(me.x, me.y, me.mass, me.color || '#00ff88', true);
        }
        player.x = me.x;
        player.y = me.y;
        player.mass = me.mass;
        player.color = me.color || player.color;
        player.displayName = 'YOU';
        player.isAlive = me.alive !== false;
        const myEffects = me.effects || {};
        player.abilities.boost.active = Boolean(myEffects.boostActive);
        player.abilities.shield.active = Boolean(myEffects.shieldActive);
        player.abilities.invisibility.active = Boolean(myEffects.invisibilityActive);
        player.abilities.freeze.active = Boolean(myEffects.freezeActive);
    }

    bots = snapshot.players
        .filter(p => p.id !== multiplayerMode.sessionId)
        .map(p => {
            const bot = new Dot(p.x, p.y, p.mass, p.color || '#ff6666', false);
            bot.displayName = p.name || `P-${String(p.id).slice(0, 4)}`;
            bot.isAlive = p.alive !== false;
            const effects = p.effects || {};
            bot.abilities.boost.active = Boolean(effects.boostActive);
            bot.abilities.shield.active = Boolean(effects.shieldActive);
            bot.abilities.invisibility.active = Boolean(effects.invisibilityActive);
            bot.abilities.freeze.active = Boolean(effects.freezeActive);
            return bot;
        });

    if (Array.isArray(snapshot.pellets)) {
        pellets = snapshot.pellets.map((p) => new Pellet(p.x, p.y, p.type || 'normal'));
    } else {
        pellets = [];
    }

    // During multiplayer snapshots, avoid desync with local-only entities.
    obstacles = [];
    gameState.playerCount = snapshot.players.length;
}

function initMultiplayer() {
    if (!isMultiplayerSelected()) {
        multiplayerMode.enabled = false;
        multiplayerMode.connected = false;
        multiplayerMode.sessionId = null;
        if (socket) {
            socket.disconnect();
            socket = null;
        }
        setNetStatus('🌐 Single Player', '#9fd0ff');
        return;
    }

    if (typeof io !== 'function') {
        fallbackToSinglePlayerStatus('🌐 Offline - Single Player');
        return;
    }

    multiplayerMode.connectStartedAt = performance.now();
    const serverUrl = getMultiplayerServerUrl();
    socket = serverUrl
        ? io(serverUrl, { transports: ['websocket', 'polling'] })
        : io({ transports: ['websocket', 'polling'] });
    setNetStatus('🌐 Connecting...', '#ffd27a');

    socket.on('connect', () => {
        multiplayerMode.connected = true;
        setNetStatus('🌐 Connected', '#7dffb1');
    });

    socket.on('disconnect', () => {
        const hadLiveSession = multiplayerMode.enabled;
        multiplayerMode.connected = false;
        multiplayerMode.enabled = false;
        multiplayerMode.sessionId = null;

        if (hadLiveSession) {
            setNetStatus('🌐 Offline', '#ff9a9a');
        } else {
            fallbackToSinglePlayerStatus('🌐 Offline - Single Player');
        }
    });

    socket.on('session:init', (payload) => {
        multiplayerMode.enabled = true;
        multiplayerMode.sessionId = payload && payload.id ? payload.id : null;
        if (payload && payload.world && typeof payload.world.width === 'number' && typeof payload.world.height === 'number') {
            CONFIG.world.width = payload.world.width;
            CONFIG.world.height = payload.world.height;
            CONFIG.world.wrap = payload.world.wrap !== false;
        }
        gameState.countdownActive = false;
        gameState.isRunning = true;
        setNetStatus('🌐 Live Match', '#7dffb1');
    });

    socket.on('world:snapshot', (snapshot) => {
        if (!multiplayerMode.enabled) return;
        applyMultiplayerSnapshot(snapshot);
    });
}

// ==================== INITIALIZATION ====================
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    
    // Initialize minimap
    minimapCanvas = document.getElementById('minimapCanvas');
    if (minimapCanvas) {
        minimapCanvas.width = 200;
        minimapCanvas.height = 200;
        minimapCtx = minimapCanvas.getContext('2d');
    }

    hazardPanelEl = document.getElementById('hazardPanel');
    hazardTextEl = document.getElementById('hazardText');
    hazardCooldownFillEl = document.getElementById('hazardCooldownFill');
    shockwaveFlashEl = document.getElementById('shockwaveFlash');
    multiplayerNetStatusEl = document.getElementById('netStatus');
    leaderboardListEl = document.getElementById('leaderboardList');

    applyResponsiveUiMode();
    
    // Create player
    player = new Dot(0, 0, CONFIG.player.startMass, '#00ff88', true);
    player.displayName = 'YOU';
    
    // Create bots
    if (!isMultiplayerSelected()) {
        for (let i = 0; i < CONFIG.bot.count; i++) {
            const angle = (Math.PI * 2 * i) / CONFIG.bot.count;
            const x = Math.cos(angle) * 600;
            const y = Math.sin(angle) * 600;
            const bot = new Dot(x, y, CONFIG.bot.startMass, '#ff6666');
            bot.displayName = `Bot ${i + 1}`;
            bots.push(bot);
        }
    }

    obstacles = [];
    for (let i = 0; i < CONFIG.obstacles.count; i++) {
        const ox = (Math.random() - 0.5) * (CONFIG.world.width * 0.8);
        const oy = (Math.random() - 0.5) * (CONFIG.world.height * 0.8);
        obstacles.push(new Obstacle(ox, oy, CONFIG.obstacles.radius + (Math.random() * 4 - 2)));
    }

    hazardState = {
        activeMessage: 'Avoid red mines or you will shrink and blast everything away.',
        highlightTime: 0,
        cooldownRemaining: 0
    };
    
    if (!inputHandlersBound) {
        // Setup event listeners once to prevent handler stacking after restart
        document.addEventListener('mousemove', (e) => {
            updatePlayerTargetFromScreenPosition(e.clientX, e.clientY);
        });

        const handleTouchMove = (e) => {
            if (isInteractiveTouchTarget(e.target)) return;
            if (!e.touches || e.touches.length === 0) return;
            const touch = e.touches[0];
            e.preventDefault();
            updatePlayerTargetFromScreenPosition(touch.clientX, touch.clientY);
        };

        const handleTouchStart = (e) => {
            if (isInteractiveTouchTarget(e.target)) return;
            if (!e.touches || e.touches.length === 0) return;
            const touch = e.touches[0];
            e.preventDefault();
            updatePlayerTargetFromScreenPosition(touch.clientX, touch.clientY);
        };

        // Passive false lets us prevent browser gestures while controlling movement.
        document.addEventListener('touchstart', handleTouchStart, { passive: false });
        document.addEventListener('touchmove', handleTouchMove, { passive: false });

        document.addEventListener('keydown', (e) => {
            if (!player || !player.isAlive) return;

            const key = e.key.toUpperCase();

            if (key === ' ') {
                e.preventDefault();
                if (!multiplayerMode.enabled) {
                    player.activateAbility('boost');
                }
                emitAbility('boost');
            }
            if (key === 'S') {
                if (!multiplayerMode.enabled) {
                    player.activateAbility('shield');
                }
                emitAbility('shield');
            }
            if (key === 'F') {
                if (!multiplayerMode.enabled) {
                    player.activateAbility('freeze');
                }
                emitAbility('freeze');
            }
            if (key === 'I') {
                if (!multiplayerMode.enabled) {
                    player.activateAbility('invisibility');
                }
                emitAbility('invisibility');
            }
        });

        inputHandlersBound = true;
        setupJoystickHandlers();

        // Add resize listener to handle mobile/desktop transitions
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            applyResponsiveUiMode();
        });
    }

    const dashBtn = document.getElementById('dashBtn');
    if (dashBtn) {
        dashBtn.textContent = 'BOOST [SPACE]';
        dashBtn.onclick = () => {
            if (player && player.isAlive) {
                player.activateAbility('boost');
                emitAbility('boost');
            }
        };
    }

    const shieldBtn = document.getElementById('shieldBtn');
    if (shieldBtn) {
        shieldBtn.onclick = () => {
            if (!player || !player.isAlive) return;
            if (!multiplayerMode.enabled) {
                player.activateAbility('shield');
            }
            emitAbility('shield');
        };
    }

    const freezeBtn = document.getElementById('freezeBtn');
    if (freezeBtn) {
        freezeBtn.onclick = () => {
            if (!player || !player.isAlive) return;
            if (!multiplayerMode.enabled) {
                player.activateAbility('freeze');
            }
            emitAbility('freeze');
        };
    }

    const invisBtn = document.getElementById('invisBtn');
    if (invisBtn) {
        invisBtn.onclick = () => {
            if (!player || !player.isAlive) return;
            if (!multiplayerMode.enabled) {
                player.activateAbility('invisibility');
            }
            emitAbility('invisibility');
        };
    }
    
    const restartBtn = document.getElementById('restartBtn');
    if (restartBtn) {
        restartBtn.onclick = restartGame;
    }

    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    initMultiplayer();
    lastTime = 0;
    animationFrameId = requestAnimationFrame(gameLoop);
}

// ==================== GAME LOOP ====================
function gameLoop(timestamp) {
    if (!lastTime) {
        lastTime = timestamp;
    }
    const deltaTime = Math.min(Math.max((timestamp - lastTime) / 1000, 0), 0.033);
    lastTime = timestamp;
    
    update(deltaTime);
    
    draw();
    drawMinimap(); // Draw the minimap
    animationFrameId = requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    if (isMultiplayerSelected() && !multiplayerMode.enabled) {
        // Wait briefly for session:init, then fail over so gameplay never hangs.
        const waitingMs = performance.now() - multiplayerMode.connectStartedAt;
        if (waitingMs > multiplayerMode.sessionTimeoutMs) {
            fallbackToSinglePlayerStatus('🌐 Timeout - Single Player');
        } else {
            updateUI();
            return;
        }
    }

    if (multiplayerMode.enabled) {
        // In multiplayer mode, server state is authoritative.
        gameState.elapsedTime = Math.min(gameState.elapsedTime + deltaTime, CONFIG.game.gameDuration);
        emitPlayerInput();
        updateUI();
        return;
    }

    // Handle countdown timer before game starts
    if (gameState.countdownActive) {
        gameState.countdownTime -= deltaTime;
        if (gameState.countdownTime <= 0) {
            gameState.countdownActive = false;
            gameState.isRunning = true;
            gameState.countdownTime = 0;
        }
        return; // Don't update game logic during countdown
    }
    
    // Update game timer
    gameState.elapsedTime += deltaTime;
    
    if (gameState.elapsedTime >= CONFIG.game.gameDuration) {
        endGame();
    }

    if (hazardState.highlightTime > 0) {
        hazardState.highlightTime = Math.max(0, hazardState.highlightTime - deltaTime);
    }
    if (hazardState.cooldownRemaining > 0) {
        hazardState.cooldownRemaining = Math.max(0, hazardState.cooldownRemaining - deltaTime);
    }
    
    // Update player
    if (player && player.isAlive) {
        let speedMultiplier = 1;
        if (player.abilities.boost.active) {
            speedMultiplier *= CONFIG.player.boostMultiplier;
        }
        if (player.effects.speed.active) {
            speedMultiplier *= CONFIG.powerups.speed.multiplier;
        }
        const speed = CONFIG.player.moveSpeed * speedMultiplier;
        player.moveToward(player.targetX, player.targetY, speed, deltaTime);
        wrapPosition(player);
        player.updateAbilities(deltaTime);
        applyMagnetEffect(player, deltaTime);
        
        // Dash on space (auto if moving)
        if (player.mass > CONFIG.player.startMass * 2) {
            // Can dash
        }
    }
    
    // Update bots
    for (let bot of bots) {
        if (!bot.isAlive) continue;
        
        // Calculate bot speed with gradual increase over time
        const speedProgress = Math.min(gameState.elapsedTime / CONFIG.game.gameDuration, 1);
        let currentBotSpeed = CONFIG.bot.baseSpeed + (CONFIG.bot.maxSpeed - CONFIG.bot.baseSpeed) * speedProgress;
        currentBotSpeed *= 0.86; // Keep bots slower than the human player.
        if (bot.effects.speed.active) {
            currentBotSpeed *= CONFIG.powerups.speed.multiplier;
        }

        // Priority AI: avoid danger obstacles > flee bigger dots > chase smaller dots > seek pellets > wander
        const dangerObstacle = findDangerObstacle(bot);
        if (dangerObstacle) {
            const awayDx = getWrappedDelta(dangerObstacle.x - bot.x, CONFIG.world.width);
            const awayDy = getWrappedDelta(dangerObstacle.y - bot.y, CONFIG.world.height);
            const dangerDistance = Math.sqrt(awayDx * awayDx + awayDy * awayDy);

            // Defensive reaction: use speed/shield when too close to danger obstacle.
            if (dangerDistance < dangerObstacle.radius + bot.getRadius() + 70) {
                bot.activateAbility('boost');
                bot.activateAbility('shield');
            }

            const fleeX = wrapCoordinate(bot.x - awayDx, CONFIG.world.width);
            const fleeY = wrapCoordinate(bot.y - awayDy, CONFIG.world.height);
            bot.moveToward(fleeX, fleeY, currentBotSpeed * 1.25, deltaTime);
        } else {
            const threat = findBiggerThreat(bot);
            if (threat) {
                const awayDx = getWrappedDelta(threat.x - bot.x, CONFIG.world.width);
                const awayDy = getWrappedDelta(threat.y - bot.y, CONFIG.world.height);
                const threatDistance = Math.sqrt(awayDx * awayDx + awayDy * awayDy);

                // If someone tries to eat this bot, trigger speed boost to escape.
                if (threatDistance < CONFIG.bot.visionRadius * 0.7) {
                    bot.activateAbility('boost');
                }

                // Extra protection when threat is very close.
                if (threatDistance < bot.getRadius() * 6) {
                    bot.activateAbility('shield');
                }

                const fleeX = wrapCoordinate(bot.x - awayDx, CONFIG.world.width);
                const fleeY = wrapCoordinate(bot.y - awayDy, CONFIG.world.height);
                bot.moveToward(fleeX, fleeY, currentBotSpeed * 1.15, deltaTime);
            } else {
                const prey = findSmallerTarget(bot);
                if (prey) {
                    const chaseDx = getWrappedDelta(prey.x - bot.x, CONFIG.world.width);
                    const chaseDy = getWrappedDelta(prey.y - bot.y, CONFIG.world.height);
                    const preyDistance = Math.sqrt(chaseDx * chaseDx + chaseDy * chaseDy);

                    // Offensive reaction: boost while closing in on edible target.
                    if (preyDistance < CONFIG.bot.visionRadius * 0.65) {
                        bot.activateAbility('boost');
                    }

                    bot.moveToward(prey.x, prey.y, currentBotSpeed * 1.1, deltaTime);
                } else {
                    const nearestPellet = findNearestPellet(bot);
                    if (nearestPellet) {
                        bot.moveToward(nearestPellet.x, nearestPellet.y, currentBotSpeed, deltaTime);
                    } else {
                        // Random wander fallback
                        if (Math.random() > 0.94) {
                            const angle = Math.random() * Math.PI * 2;
                            bot.targetX = wrapCoordinate(bot.x + Math.cos(angle) * 500, CONFIG.world.width);
                            bot.targetY = wrapCoordinate(bot.y + Math.sin(angle) * 500, CONFIG.world.height);
                        }
                        bot.moveToward(bot.targetX, bot.targetY, currentBotSpeed * 0.7, deltaTime);
                    }
                }
            }
        }

        wrapPosition(bot);
        
        bot.updateAbilities(deltaTime);
        applyMagnetEffect(bot, deltaTime);
    }

    for (let obstacle of obstacles) {
        obstacle.update(deltaTime);
    }
    
    // Spawn pellets
    lastPelletSpawn += deltaTime;
    if (lastPelletSpawn > 0.06 && pellets.length < CONFIG.pellets.maxCount) {
        const centerX = player ? player.x : 0;
        const centerY = player ? player.y : 0;
        const angle = Math.random() * Math.PI * 2;
        const isNearPlayerSpawn = Math.random() < 0.75;
        const distance = isNearPlayerSpawn ? Math.random() * 450 : 700 + Math.random() * 1400;
        const x = wrapCoordinate(centerX + Math.cos(angle) * distance, CONFIG.world.width);
        const y = wrapCoordinate(centerY + Math.sin(angle) * distance, CONFIG.world.height);
        const pelletType = getRandomPelletType();
        pellets.push(new Pellet(x, y, pelletType));
        lastPelletSpawn = 0;
    }
    
    // Collision detection
    checkCollisions();
    checkObstacleCollisions();
    
    // Arena damage
    applyArenaDamage();
    
    // Remove dead bots
    bots = bots.filter(b => b.isAlive);
    
    // Check win condition
    if (gameState.playerCount <= 1 && player && player.isAlive) {
        endGame();
    }
    
    // Update UI
    updateUI();
}

function checkCollisions() {
    // OPTIMIZATION: Use spatial partitioning to avoid O(n²) collision checks
    const allDots = [player, ...bots].filter(d => d && d.isAlive);
    
    // Stage 1: Pellet collisions (more targeted)
    for (let i = pellets.length - 1; i >= 0; i--) {
        const pellet = pellets[i];
        let collided = false;
        
        for (let dot of allDots) {
            const dx = getWrappedDelta(dot.x - pellet.x, CONFIG.world.width);
            const dy = getWrappedDelta(dot.y - pellet.y, CONFIG.world.height);
            const distSq = dx * dx + dy * dy; // Avoid sqrt for early rejection
            const radiusSum = dot.getRadius() + pellet.radius;
            
            if (distSq < radiusSum * radiusSum) {
                dot.grow(pellet.mass);
                dot.consumePelletType(pellet.type);
                pellets.splice(i, 1);
                collided = true;
                break;
            }
        }
    }
    
    // Stage 2: Dot-to-dot collisions (limited checks)
    // Only check nearby dots to reduce O(n²) complexity
    for (let i = 0; i < allDots.length; i++) {
        const dot1 = allDots[i];
        
        // Only check against remaining dots (j = i+1)
        for (let j = i + 1; j < allDots.length; j++) {
            const dot2 = allDots[j];
            
            const dx = getWrappedDelta(dot2.x - dot1.x, CONFIG.world.width);
            const dy = getWrappedDelta(dot2.y - dot1.y, CONFIG.world.height);
            const distSq = dx * dx + dy * dy;
            const minDistance = dot1.getRadius() + dot2.getRadius();
            
            if (distSq < minDistance * minDistance) {
                if (dot1.mass > dot2.mass && !dot2.abilities.shield.active) {
                    // Dot1 eats dot2
                    const absorbedMass = dot2.mass * 0.8;
                    dot1.mass += absorbedMass;
                    if (dot1.isPlayer) dot1.killStreak++;
                    dot2.die();
                } else if (dot2.mass > dot1.mass && !dot1.abilities.shield.active) {
                    // Dot2 eats dot1
                    const absorbedMass = dot1.mass * 0.8;
                    dot2.mass += absorbedMass;
                    if (dot2.isPlayer) dot2.killStreak++;
                    dot1.die();
                }
            }
        }
    }
}

function checkObstacleCollisions() {
    if (!obstacles.length) return;
    if (hazardState.cooldownRemaining > 0) return;

    const allDots = [player, ...bots].filter(d => d && d.isAlive);

    for (let obstacle of obstacles) {
        for (let dot of allDots) {
            const dx = getWrappedDelta(dot.x - obstacle.x, CONFIG.world.width);
            const dy = getWrappedDelta(dot.y - obstacle.y, CONFIG.world.height);
            const distance = Math.sqrt(dx * dx + dy * dy);
            const hitDistance = dot.getRadius() + obstacle.radius;

            if (distance <= hitDistance) {
                triggerObstacleBlast(dot, obstacle);
                return;
            }
        }
    }
}

function triggerObstacleBlast(hitDot, obstacle) {
    const allDots = [player, ...bots].filter(d => d && d.isAlive);

    for (let dot of allDots) {
        const dx = getWrappedDelta(dot.x - obstacle.x, CONFIG.world.width);
        const dy = getWrappedDelta(dot.y - obstacle.y, CONFIG.world.height);
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = CONFIG.obstacles.spreadForce / Math.max(dist * 0.14, 1);
        dot.x += (dx / dist) * force;
        dot.y += (dy / dist) * force;
        wrapPosition(dot);
    }

    for (let pellet of pellets) {
        const dx = getWrappedDelta(pellet.x - obstacle.x, CONFIG.world.width);
        const dy = getWrappedDelta(pellet.y - obstacle.y, CONFIG.world.height);
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = CONFIG.obstacles.spreadPelletForce / Math.max(dist * 0.2, 1);
        pellet.x += (dx / dist) * force;
        pellet.y += (dy / dist) * force;
        pellet.x = wrapCoordinate(pellet.x, CONFIG.world.width);
        pellet.y = wrapCoordinate(pellet.y, CONFIG.world.height);
    }

    hitDot.mass = Math.max(CONFIG.obstacles.minMassAfterHit, hitDot.mass * CONFIG.obstacles.shrinkFactor);
    if (hitDot.isPlayer) {
        hazardState.activeMessage = 'You hit a mine. Mass reduced and everyone was scattered.';
    } else {
        hazardState.activeMessage = 'A bot hit a mine. The arena was scattered by shockwave.';
    }

    hazardState.highlightTime = 1.2;
    hazardState.cooldownRemaining = CONFIG.obstacles.hitCooldown;

    if (shockwaveFlashEl) {
        shockwaveFlashEl.classList.remove('active');
        void shockwaveFlashEl.offsetWidth;
        shockwaveFlashEl.classList.add('active');
    }
}

function applyArenaDamage() {
    if (CONFIG.world.wrap) {
        return;
    }

    const arenaRadius = getArenaRadius();
    const allDots = [player, ...bots].filter(d => d && d.isAlive);
    
    for (let dot of allDots) {
        const distFromCenter = Math.sqrt(dot.x * dot.x + dot.y * dot.y);
        if (distFromCenter > arenaRadius) {
            dot.takeDamage(CONFIG.game.damageOutsideArena);
        }
    }
}

function getArenaRadius() {
    const shrinkProgress = Math.min(gameState.elapsedTime / CONFIG.game.gameDuration, 1);
    return CONFIG.game.arenaInitialRadius - 
           (CONFIG.game.arenaInitialRadius - CONFIG.game.arenaFinalRadius) * shrinkProgress;
}

function findSmallerTarget(bot) {
    const allDots = [player, ...bots].filter(d => d && d.isAlive && d !== bot);
    let closest = null;
    let minDistance = CONFIG.bot.visionRadius;
    
    for (let dot of allDots) {
        if (dot.mass >= bot.mass) continue;
        
        const dx = getWrappedDelta(dot.x - bot.x, CONFIG.world.width);
        const dy = getWrappedDelta(dot.y - bot.y, CONFIG.world.height);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < minDistance) {
            minDistance = distance;
            closest = dot;
        }
    }
    
    return closest;
}

function findBiggerThreat(bot) {
    const allDots = [player, ...bots].filter(d => d && d.isAlive && d !== bot);
    let closestThreat = null;
    let minDistance = CONFIG.bot.visionRadius * 1.1;

    for (let dot of allDots) {
        if (dot.mass <= bot.mass * 1.08) continue;

        const dx = getWrappedDelta(dot.x - bot.x, CONFIG.world.width);
        const dy = getWrappedDelta(dot.y - bot.y, CONFIG.world.height);
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < minDistance) {
            minDistance = distance;
            closestThreat = dot;
        }
    }

    return closestThreat;
}

function findDangerObstacle(bot) {
    let closest = null;
    let minDistance = Infinity;
    const safetyPadding = 90;

    for (let obstacle of obstacles) {
        const dx = getWrappedDelta(obstacle.x - bot.x, CONFIG.world.width);
        const dy = getWrappedDelta(obstacle.y - bot.y, CONFIG.world.height);
        const distance = Math.sqrt(dx * dx + dy * dy);
        const dangerDistance = obstacle.radius + bot.getRadius() + safetyPadding;

        if (distance < dangerDistance && distance < minDistance) {
            minDistance = distance;
            closest = obstacle;
        }
    }

    return closest;
}

function findNearestPellet(dot) {
    // Prefer special pellets and contest special pellets near the main player.
    if (pellets.length === 0) return null;
    
    let closest = null;
    let bestScore = Infinity;
    const maxSeekSq = (CONFIG.bot.seekRadius * 1.8) * (CONFIG.bot.seekRadius * 1.8);

    for (let i = 0; i < pellets.length; i++) {
        const pellet = pellets[i];
        const dx = getWrappedDelta(pellet.x - dot.x, CONFIG.world.width);
        const dy = getWrappedDelta(pellet.y - dot.y, CONFIG.world.height);
        const distSq = dx * dx + dy * dy;

        if (distSq > maxSeekSq) continue;

        let score = distSq;
        if (pellet.type !== 'normal') {
            // Always prefer special pellets.
            score *= 0.52;

            // Strongly contest special pellets that spawn near the main player.
            if (player && player.isAlive) {
                const pdx = getWrappedDelta(pellet.x - player.x, CONFIG.world.width);
                const pdy = getWrappedDelta(pellet.y - player.y, CONFIG.world.height);
                const playerDistSq = pdx * pdx + pdy * pdy;
                if (playerDistSq < 700 * 700) {
                    score *= 0.58;
                }
            }
        }

        if (score < bestScore) {
            bestScore = score;
            closest = pellet;
        }
    }
    
    return closest;
}

function endGame() {
    gameState.isRunning = false;
    gameState.isGameOver = true;
    
    let playerWon = player && player.isAlive;
    let finalMass = player ? player.mass : 0;
    
    if (playerWon) {
        showGameOver(true, finalMass);
    } else {
        let maxMass = 0;
        for (let bot of bots) {
            if (bot.isAlive && bot.mass > maxMass) {
                maxMass = bot.mass;
            }
        }
        showGameOver(false, maxMass);
    }
}

function showGameOver(playerWon, mass) {
    const screen = document.getElementById('gameOverScreen');
    const title = document.getElementById('gameOverTitle');
    const message = document.getElementById('gameOverMessage');
    
    if (playerWon) {
        title.textContent = '🎉 YOU WIN!';
        title.style.color = '#00ff88';
        message.textContent = `Final Mass: ${mass.toFixed(1)}`;
    } else {
        title.textContent = '💀 GAME OVER!';
        title.style.color = '#ff6666';
        message.textContent = `Highest Mass: ${mass.toFixed(1)}`;
    }
    
    screen.classList.add('show');
}

function updateUI() {
    document.getElementById('mass').textContent = (player ? player.mass : 0).toFixed(1);
    
    const timeRemaining = Math.max(0, CONFIG.game.gameDuration - gameState.elapsedTime);
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = Math.floor(timeRemaining % 60);
    document.getElementById('time').textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    document.getElementById('playerCount').textContent = gameState.playerCount;
    
    // Update ability buttons
    if (player) {
        updateAbilityButton('dashBtn', player.abilities.boost, 'boost');
        updateAbilityButton('shieldBtn', player.abilities.shield, 'shield');
        updateAbilityButton('freezeBtn', player.abilities.freeze, 'freeze');
        updateAbilityButton('invisBtn', player.abilities.invisibility, 'invisibility');
    }

    if (hazardPanelEl) {
        if (hazardState.highlightTime > 0) {
            hazardPanelEl.classList.add('active');
        } else {
            hazardPanelEl.classList.remove('active');
        }
    }

    if (hazardTextEl) {
        hazardTextEl.textContent = hazardState.activeMessage;
    }

    if (hazardCooldownFillEl) {
        const maxCooldown = Math.max(CONFIG.obstacles.hitCooldown, 0.001);
        const percent = (hazardState.cooldownRemaining / maxCooldown) * 100;
        hazardCooldownFillEl.style.width = `${percent.toFixed(1)}%`;
    }

    updateLeaderboard();
}

function updateLeaderboard() {
    if (!leaderboardListEl) return;

    const entries = [];
    if (player && player.isAlive) {
        entries.push(player);
    }
    for (const bot of bots) {
        if (!bot || !bot.isAlive) continue;
        entries.push(bot);
    }

    entries.sort((a, b) => b.mass - a.mass);
    const top = entries.slice(0, 8);

    leaderboardListEl.innerHTML = top
        .map((entry, idx) => {
            const name = entry.isPlayer ? 'YOU' : (entry.displayName || `Bot ${idx + 1}`);
            const mass = Number(entry.mass || 0).toFixed(1);
            return `<li>${name} - ${mass}</li>`;
        })
        .join('');
}

function updateAbilityButton(buttonId, ability, abilityKey) {
    const btn = document.getElementById(buttonId);
    
    if (ability.active) {
        btn.style.opacity = '0.7';
        btn.disabled = true;
    } else if (ability.cooldown > 0) {
        btn.disabled = true;
        btn.style.opacity = String(0.3 + (ability.cooldown / CONFIG.abilities[abilityKey].cooldown) * 0.4);
    } else {
        btn.disabled = false;
        btn.style.opacity = '1';
    }
}

function restartGame() {
    gameState = {
        isRunning: false,
        isGameOver: false,
        elapsedTime: 0,
        playerCount: getInitialPlayerCount(),
        countdownActive: true,
        countdownTime: 3
    };
    
    player = null;
    bots = [];
    pellets = [];
    obstacles = [];
    lastPelletSpawn = 0;
    
    document.getElementById('gameOverScreen').classList.remove('show');
    
    init();
}

function drawMovementBackdrop() {
    const referenceX = player && player.isAlive ? player.x : 0;
    const referenceY = player && player.isAlive ? player.y : 0;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const gridSpacing = CONFIG.visuals.motionGridSpacing;
    const gridOffsetX = ((-referenceX * 0.12) % gridSpacing + gridSpacing) % gridSpacing;
    const gridOffsetY = ((-referenceY * 0.12) % gridSpacing + gridSpacing) % gridSpacing;

    ctx.save();
    ctx.strokeStyle = 'rgba(88, 132, 220, 0.08)';
    ctx.lineWidth = 1;

    for (let x = gridOffsetX; x <= canvas.width; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = gridOffsetY; y <= canvas.height; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    const shadowSpacing = CONFIG.visuals.shadowObstacleSpacing;
    const shadowOffsetX = ((-referenceX) % shadowSpacing + shadowSpacing) % shadowSpacing;
    const shadowOffsetY = ((-referenceY) % shadowSpacing + shadowSpacing) % shadowSpacing;

    for (let x = shadowOffsetX - shadowSpacing; x <= canvas.width + shadowSpacing; x += shadowSpacing) {
        for (let y = shadowOffsetY - shadowSpacing; y <= canvas.height + shadowSpacing; y += shadowSpacing) {
            const worldX = referenceX + (x - centerX);
            const worldY = referenceY + (y - centerY);
            const wobble = Math.sin(worldX * 0.003 + worldY * 0.0021);
            const radius = 24 + (wobble + 1) * 8;
            const innerAlpha = 0.08 + (wobble + 1) * 0.02;

            const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius);
            gradient.addColorStop(0, `rgba(6, 14, 32, ${innerAlpha.toFixed(3)})`);
            gradient.addColorStop(1, 'rgba(6, 14, 32, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
}

// ==================== CAMERA ZOOM ====================
function calculateOptimalZoom() {
    if (!player || !player.isAlive) return CONFIG.camera.baseZoom;

    const playerRadius = player.getRadius();
    const screenSize = Math.min(canvas.width, canvas.height);
    
    // Calculate zoom so player dot takes ~40% of screen height
    // zoom = screenSize / (playerRadius * 2 * screenPercent)
    const targetRadius = screenSize * CONFIG.camera.targetDotScreenPercent / 2;
    const optimalZoom = targetRadius / playerRadius;
    
    // Clamp zoom between min and max
    const clampedZoom = Math.max(
        CONFIG.camera.minZoom,
        Math.min(CONFIG.camera.maxZoom, optimalZoom)
    );
    
    return clampedZoom;
}

function updateCameraZoom() {
    // Calculate target zoom based on current player mass
    cameraState.targetZoom = calculateOptimalZoom();
    
    // Smoothly interpolate from current zoom to target zoom
    const zoomDiff = cameraState.targetZoom - cameraState.currentZoom;
    cameraState.currentZoom += zoomDiff * CONFIG.camera.zoomSmoothing;
}

// ==================== DRAW ====================
function draw() {
    // Update camera zoom before drawing
    updateCameraZoom();
    
    // Clear canvas FIRST in normal coordinate space
    if (ctx.resetTransform) {
        ctx.resetTransform();
    } else {
        // Fallback for older browsers
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (gameplayOptions.drawBackdrop) {
        drawMovementBackdrop();
    }
    
    // Center view on player
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    
    // Apply zoom (camera zoom out as player grows)
    ctx.scale(cameraState.currentZoom, cameraState.currentZoom);
    
    if (player && player.isAlive) {
        ctx.translate(-player.x, -player.y);
    }
    
    // Draw countdown timer if active
    if (gameState.countdownActive) {
        ctx.save();
        ctx.resetTransform();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.font = 'bold 120px Arial';
        ctx.fillStyle = '#00ff88';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const countDown = Math.ceil(gameState.countdownTime);
        ctx.fillText(countDown, canvas.width / 2, canvas.height / 2 - 100);
        
        ctx.font = '30px Arial';
        ctx.fillText('Starting in...', canvas.width / 2, canvas.height / 2 + 50);
        ctx.restore();
        ctx.restore();
        return; // Don't draw game objects during countdown
    }

    if (!CONFIG.world.wrap) {
        // Draw arena circle
        const arenaRadius = getArenaRadius();
        ctx.strokeStyle = `rgba(100, 150, 255, ${0.3 + gameState.elapsedTime / CONFIG.game.gameDuration * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, arenaRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw arena danger zone (final phase)
        if (gameState.elapsedTime > CONFIG.game.gameDuration * 0.8) {
            ctx.strokeStyle = `rgba(255, 100, 100, ${0.5})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, arenaRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    const viewportRadius = Math.max(canvas.width, canvas.height) / 2 + 100; // Add buffer

    // Draw animated obstacles
    for (let obstacle of obstacles) {
        const dx = getWrappedDelta(obstacle.x - player.x, CONFIG.world.width);
        const dy = getWrappedDelta(obstacle.y - player.y, CONFIG.world.height);

        if (Math.abs(dx) > viewportRadius + 80 || Math.abs(dy) > viewportRadius + 80) {
            continue;
        }

        const renderPos = getWrappedRenderPosition(player, obstacle);
        ctx.save();
        ctx.translate(renderPos.x - obstacle.x, renderPos.y - obstacle.y);
        obstacle.draw(ctx);
        ctx.restore();
    }
    
    // Draw pellets
    for (let pellet of pellets) {
        const dx = getWrappedDelta(pellet.x - player.x, CONFIG.world.width);
        const dy = getWrappedDelta(pellet.y - player.y, CONFIG.world.height);
        
        // Skip off-screen pellets (view culling)
        if (Math.abs(dx) > viewportRadius || Math.abs(dy) > viewportRadius) {
            continue;
        }
        
        const renderPos = getWrappedRenderPosition(player, pellet);
        ctx.save();
        ctx.translate(renderPos.x - pellet.x, renderPos.y - pellet.y);
        pellet.draw(ctx);
        ctx.restore();
    }
    
    // Draw bots
    for (let bot of bots) {
        if (bot.isAlive) {
            const dx = getWrappedDelta(bot.x - player.x, CONFIG.world.width);
            const dy = getWrappedDelta(bot.y - player.y, CONFIG.world.height);
            
            // Skip off-screen bots (view culling)
            if (Math.abs(dx) > viewportRadius || Math.abs(dy) > viewportRadius) {
                continue;
            }
            
            const renderPos = getWrappedRenderPosition(player, bot);
            ctx.save();
            ctx.translate(renderPos.x - bot.x, renderPos.y - bot.y);
            bot.draw(ctx);
            ctx.restore();
        }
    }
    
    // Draw player
    if (player && player.isAlive) {
        const renderPos = getWrappedRenderPosition(player, player);
        ctx.save();
        ctx.translate(renderPos.x - player.x, renderPos.y - player.y);
        player.draw(ctx);
        ctx.restore();
    }
    
    ctx.restore();
}

// ==================== MINIMAP ====================
function drawMinimap() {
    if (!minimapCanvas || !minimapCtx || !player) return;
    
    const mmCtx = minimapCtx;
    const mmWidth = minimapCanvas.width;
    const mmHeight = minimapCanvas.height;
    const scale = Math.min(mmWidth, mmHeight) / Math.max(CONFIG.world.width, CONFIG.world.height);
    
    // Clear minimap
    mmCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    mmCtx.fillRect(0, 0, mmWidth, mmHeight);
    
    // Draw border
    mmCtx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
    mmCtx.lineWidth = 2;
    mmCtx.strokeRect(0, 0, mmWidth, mmHeight);
    
    // Helper to convert world position to minimap position
    const toMinimap = (worldX, worldY) => {
        return {
            x: ((worldX + CONFIG.world.width / 2) % CONFIG.world.width) * scale,
            y: ((worldY + CONFIG.world.height / 2) % CONFIG.world.height) * scale
        };
    };
    
    // Draw arena circle (if not wrapping)
    if (!CONFIG.world.wrap) {
        const arenaRadius = getArenaRadius();
        mmCtx.strokeStyle = 'rgba(100, 150, 255, 0.4)';
        mmCtx.lineWidth = 1;
        mmCtx.beginPath();
        const centerMM = toMinimap(0, 0);
        mmCtx.arc(centerMM.x, centerMM.y, arenaRadius * scale, 0, Math.PI * 2);
        mmCtx.stroke();
    }
    
    // Draw all bots
    for (let bot of bots) {
        if (!bot.isAlive) continue;
        
        const pos = toMinimap(bot.x, bot.y);
        const radius = Math.max(3, bot.getRadius() * scale);
        
        mmCtx.fillStyle = '#ff6666'; // Red for enemies
        mmCtx.beginPath();
        mmCtx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        mmCtx.fill();
    }

    // Draw obstacle markers
    for (let obstacle of obstacles) {
        const pos = toMinimap(obstacle.x, obstacle.y);
        mmCtx.fillStyle = '#ff6e6e';
        mmCtx.beginPath();
        mmCtx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
        mmCtx.fill();

        mmCtx.strokeStyle = 'rgba(255, 220, 180, 0.85)';
        mmCtx.lineWidth = 1;
        mmCtx.beginPath();
        mmCtx.moveTo(pos.x - 4, pos.y);
        mmCtx.lineTo(pos.x + 4, pos.y);
        mmCtx.moveTo(pos.x, pos.y - 4);
        mmCtx.lineTo(pos.x, pos.y + 4);
        mmCtx.stroke();
    }
    
    // Draw player (highlighted)
    const playerPos = toMinimap(player.x, player.y);
    const playerRadius = Math.max(5, player.getRadius() * scale);
    
    // Glow effect for player
    mmCtx.fillStyle = 'rgba(0, 255, 136, 0.3)';
    mmCtx.beginPath();
    mmCtx.arc(playerPos.x, playerPos.y, playerRadius + 3, 0, Math.PI * 2);
    mmCtx.fill();
    
    // Player dot
    mmCtx.fillStyle = '#00ff88'; // Bright green for player
    mmCtx.beginPath();
    mmCtx.arc(playerPos.x, playerPos.y, playerRadius, 0, Math.PI * 2);
    mmCtx.fill();
    
    // Draw viewport indicator
    if (player && player.isAlive) {
        const viewportSize = Math.max(canvas.width, canvas.height);
        const viewportWorldSize = viewportSize; // Approximate
        const leftEdge = player.x - viewportSize / 2;
        const topEdge = player.y - viewportSize / 2;
        
        const pos1 = toMinimap(leftEdge, topEdge);
        const pos2 = toMinimap(leftEdge + viewportSize, topEdge);
        const pos3 = toMinimap(leftEdge + viewportSize, topEdge + viewportSize);
        const pos4 = toMinimap(leftEdge, topEdge + viewportSize);
        
        mmCtx.strokeStyle = 'rgba(0, 255, 100, 0.6)';
        mmCtx.lineWidth = 1;
        mmCtx.setLineDash([4, 4]);
        mmCtx.beginPath();
        mmCtx.moveTo(pos1.x, pos1.y);
        mmCtx.lineTo(pos2.x, pos2.y);
        mmCtx.lineTo(pos3.x, pos3.y);
        mmCtx.lineTo(pos4.x, pos4.y);
        mmCtx.closePath();
        mmCtx.stroke();
        mmCtx.setLineDash([]);
    }
}

// Handle window resize
window.addEventListener('resize', () => {
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        canvas.style.width = window.innerWidth + 'px';
        canvas.style.height = window.innerHeight + 'px';
    }

    applyResponsiveUiMode();
});

// Start game when page loads
window.addEventListener('load', openStartScreen);
