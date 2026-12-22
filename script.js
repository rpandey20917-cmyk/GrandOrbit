const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const heading = document.getElementById("heading");
const message = document.getElementById("message");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");

let W, H, cx, cy, R;
let state = "menu";
let score = 0;
let best = 0;
let angle = 0;
let orbit = 0;
let objects = [];
let lastTime = 0;
let spawnTime = 0;

try {
    best = Number(localStorage.getItem("orbitBest")) || 0;
} catch (e) {}

bestEl.textContent = best;

function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = W / 2;
    cy = H / 2;
    R = Math.min(W * 0.23, H * 0.17);
}

window.addEventListener("resize", resize);
resize();

function radius(n) {
    return R * (1 + n * 0.55);
}

function position(a, r) {
    return {
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r
    };
}

function circle(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
}

function drawStar(x, y) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        let a = i * Math.PI / 5 - Math.PI / 2;
        let r = i % 2 === 0 ? 10 : 4;
        let px = x + Math.cos(a) * r;
        let py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffdc55";
    ctx.fill();
}

function drawDiamond(x, y) {
    ctx.beginPath();
    ctx.moveTo(x, y - 11);
    ctx.lineTo(x + 9, y);
    ctx.lineTo(x, y + 11);
    ctx.lineTo(x - 9, y);
    ctx.closePath();
    ctx.fillStyle = "#ff425c";
    ctx.fill();
}

function draw() {
    ctx.fillStyle = "#10162f";
    ctx.fillRect(0, 0, W, H);

    // Background stars
    for (let i = 0; i < 65; i++) {
        circle((i * 83 + 17) % W,
               (i * 137 + 31) % H, 1, "#ffffff70");
    }

    // Orbit lines
    for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius(i), 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff45";
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Planet
    const planet = ctx.createRadialGradient(
        cx - R * 0.15, cy - R * 0.15, 1,
        cx, cy, R * 0.55
    );
    planet.addColorStop(0, "#ffd45c");
    planet.addColorStop(1, "#e95b19");
    circle(cx, cy, R * 0.55, planet);

    // Stars and obstacles
    for (const obj of objects) {
        const p = position(obj.angle, radius(obj.orbit));
        if (obj.type === "star") drawStar(p.x, p.y);
        else drawDiamond(p.x, p.y);
    }

    // Player
    const player = position(angle, radius(orbit));
    circle(player.x, player.y, 12, "#ffffff");
}

function addWave() {
    const a = Math.random() * Math.PI * 2;
    const n = Math.random() < 0.5 ? 0 : 1;

    objects.push({
        angle: a,
        orbit: n,
        type: "star"
    });

    objects.push({
        angle: a,
        orbit: 1 - n,
        type: "diamond"
    });
}

function startGame() {
    score = 0;
    angle = 0;
    orbit = 0;
    objects = [];
    spawnTime = 0;
    scoreEl.textContent = score;
    addWave();
    state = "playing";
    overlay.style.display = "none";
}

function jump() {
    if (state === "playing") {
        orbit = 1 - orbit;
    }
}

function gameOver() {
    state = "over";
    heading.textContent = "Game Over";
    message.textContent = "Your score: " + score;
    startBtn.textContent = "Play Again";
    overlay.style.display = "flex";
}

function togglePause() {
    if (state === "playing") {
        state = "paused";
        heading.textContent = "Paused";
        message.textContent = "Game is paused.";
        startBtn.textContent = "Resume";
        overlay.style.display = "flex";
    } else if (state === "paused") {
        state = "playing";
        overlay.style.display = "none";
    }
}

function update(dt) {
    angle += dt * 1.8;
    spawnTime += dt;

    if (spawnTime >= 2.8) {
        spawnTime = 0;
        addWave();
    }

    const player = position(angle, radius(orbit));

    for (let i = objects.length - 1; i >= 0; i--) {
        const obj = objects[i];
        const p = position(obj.angle, radius(obj.orbit));
        const distance = Math.hypot(
            player.x - p.x, player.y - p.y
        );

        if (distance < 20) {
            if (obj.type === "diamond") {
                gameOver();
                return;
            }

            score++;
            scoreEl.textContent = score;
            objects.splice(i, 1);

            if (score > best) {
                best = score;
                bestEl.textContent = best;
                try {
                    localStorage.setItem("orbitBest", best);
                } catch (e) {}
            }
        }
    }
}

function loop(time) {
    const dt = lastTime
        ? Math.min((time - lastTime) / 1000, 0.05)
        : 0;

    lastTime = time;

    if (state === "playing") update(dt);

    draw();
    requestAnimationFrame(loop);
}

startBtn.addEventListener("click", () => {
    if (state === "paused") togglePause();
    else startGame();
});

pauseBtn.addEventListener("click", togglePause);

canvas.addEventListener("pointerdown", jump);

document.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) jump();
    }

    if (e.code === "KeyP") togglePause();
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") {
        togglePause();
    }
});

requestAnimationFrame(loop);