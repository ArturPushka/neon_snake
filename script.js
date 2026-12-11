
class Snake {
    constructor() {
        this.body = [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];

        this.dx = 1;
        this.dy = 0;
        this.nextDx = 1;
        this.nextDy = 0;
    }

    setDirection(dx, dy) {
        if (dx === -this.dx && dy === -this.dy) return;

        this.nextDx = dx;
        this.nextDy = dy;
    }

    move(grow = false) {
        this.dx = this.nextDx;
        this.dy = this.nextDy;

        this.body.unshift({
            x: this.body[0].x + this.dx,
            y: this.body[0].y + this.dy
        });

        if (!grow) {
            this.body.pop();
        }
    }

    checkSelfCollision() {
        const head = this.body[0];

        return this.body.slice(1).some(part =>
            part.x === head.x && part.y === head.y
        );
    }
}


class SnakeGame {
    constructor() {
        this.canvas = document.getElementById("game");
        this.ctx = this.canvas.getContext("2d");

        this.scoreEl = document.getElementById("score");
        this.bestEl = document.getElementById("best");

        this.overlay = document.getElementById("overlay");
        this.overlayTitle = document.getElementById("overlayTitle");
        this.overlayText = document.getElementById("overlayText");

        this.tileCount = 20;
        this.gridSize = this.canvas.width / this.tileCount;
        this.stepDuration = 115;

        this.best = Number(localStorage.getItem("snakeBest")) || 0;
        this.bestEl.textContent = this.best;

        this.previousBody = [];
        this.lastMoveTime = 0;

        this.particles = [];
        this.foodFlash = null;

        this.bindControls();
        this.reset();
        this.animate();
    }

    reset() {
        clearInterval(this.timer);

        this.snake = new Snake();

        this.score = 0;
        this.isGameOver = false;
        this.isStarted = false;

        this.previousBody = this.snake.body.map(part => ({ ...part }));
        this.lastMoveTime = performance.now();

        this.particles = [];
        this.foodFlash = null;

        this.updateScore();
        this.spawnFood();

        this.overlay.classList.remove("hidden");
        this.overlayTitle.textContent = "READY?";
        this.overlayText.textContent = "Нажми «Играть», чтобы начать";

        document.getElementById("startBtn").textContent = "ИГРАТЬ";

        this.draw();
    }

    start() {
        if (this.isStarted || this.isGameOver) return;

        this.isStarted = true;
        this.overlay.classList.add("hidden");

        this.lastMoveTime = performance.now();

        this.timer = setInterval(
            () => this.tick(),
            this.stepDuration
        );
    }

    spawnFood() {
        do {
            this.food = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.body.some(part =>
            part.x === this.food.x && part.y === this.food.y
        ));
    }

    createFoodEffect(x, y) {
        const size = this.gridSize;

        const centerX = x * size + size / 2;
        const centerY = y * size + size / 2;

        const colors = [
            "#ff4055",
            "#ffb0a8",
            "#65ff9a",
            "#ffffff",
            "#ffd166"
        ];

        this.foodFlash = {
            x: centerX,
            y: centerY,
            life: 18,
            maxLife: 18
        };

        for (let i = 0; i < 18; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 3;

            this.particles.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 3 + Math.random() * 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 35 + Math.random() * 15,
                maxLife: 50
            });
        }
    }

    tick() {
        if (this.isGameOver || !this.isStarted) return;

        const nextX = this.snake.body[0].x + this.snake.nextDx;
        const nextY = this.snake.body[0].y + this.snake.nextDy;

        const willEat =
            nextX === this.food.x &&
            nextY === this.food.y;

        this.previousBody = this.snake.body.map(part => ({ ...part }));

        this.snake.move(willEat);

        this.lastMoveTime = performance.now();

        const head = this.snake.body[0];

        const hitWall =
            head.x < 0 ||
            head.x >= this.tileCount ||
            head.y < 0 ||
            head.y >= this.tileCount;

        if (hitWall || this.snake.checkSelfCollision()) {
            this.gameOver();
            return;
        }

        if (willEat) {
            this.createFoodEffect(this.food.x, this.food.y);

            this.score += 10;
            this.updateScore();
            this.spawnFood();
        }
    }

    animate() {
        this.draw();
        requestAnimationFrame(() => this.animate());
    }

    drawBackground() {
        const ctx = this.ctx;
        const size = this.gridSize;
        const canvasSize = this.canvas.width;

        ctx.fillStyle = "#0b1711";
        ctx.fillRect(0, 0, canvasSize, canvasSize);

        ctx.strokeStyle = "rgba(120, 255, 160, 0.07)";
        ctx.lineWidth = 1;

        for (let i = 0; i <= canvasSize; i += size) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, canvasSize);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(canvasSize, i);
            ctx.stroke();
        }
    }

    drawFood() {
        const ctx = this.ctx;
        const size = this.gridSize;

        const pulse = 1 + Math.sin(performance.now() / 180) * 0.08;

        const x = this.food.x * size + size / 2;
        const y = this.food.y * size + size / 2;

        ctx.save();

        ctx.translate(x, y);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = "#ff354f";
        ctx.shadowBlur = 25;

        const gradient = ctx.createRadialGradient(
            -size * 0.2, -size * 0.25, 2,
            0, 0, size * 0.35
        );

        gradient.addColorStop(0, "#ffb0a8");
        gradient.addColorStop(0.45, "#ff4055");
        gradient.addColorStop(1, "#a80025");

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(0, 0, size * 0.27, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        ctx.strokeStyle = "#9b6536";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(0, -size * 0.22);
        ctx.lineTo(size * 0.07, -size * 0.37);
        ctx.stroke();

        ctx.fillStyle = "#65ef8d";

        ctx.beginPath();
        ctx.ellipse(
            size * 0.16,
            -size * 0.29,
            size * 0.13,
            size * 0.06,
            -0.5,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.restore();
    }

    drawParticles() {
        const ctx = this.ctx;

        if (this.foodFlash) {
            const flash = this.foodFlash;
            const progress = flash.life / flash.maxLife;
            const radius = (1 - progress) * this.gridSize * 1.3 + 5;

            ctx.save();

            ctx.globalAlpha = progress;
            ctx.strokeStyle = "#ff7180";
            ctx.lineWidth = 4;
            ctx.shadowColor = "#ff354f";
            ctx.shadowBlur = 25;

            ctx.beginPath();
            ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
            ctx.stroke();

            ctx.restore();

            flash.life--;

            if (flash.life <= 0) {
                this.foodFlash = null;
            }
        }

        this.particles.forEach((particle, index) => {
            particle.x += particle.vx;
            particle.y += particle.vy;

            particle.vx *= 0.97;
            particle.vy *= 0.97;

            particle.life--;

            const alpha = Math.max(0, particle.life / particle.maxLife);
            const particleSize = particle.size * alpha;

            ctx.save();

            ctx.globalAlpha = alpha;
            ctx.fillStyle = particle.color;
            ctx.shadowColor = particle.color;
            ctx.shadowBlur = 15;

            ctx.beginPath();
            ctx.arc(
                particle.x,
                particle.y,
                particleSize,
                0,
                Math.PI * 2
            );

            ctx.fill();
            ctx.restore();

            if (particle.life <= 0) {
                this.particles.splice(index, 1);
            }
        });
    }

    drawSnake() {
        const ctx = this.ctx;
        const size = this.gridSize;

        const elapsed = performance.now() - this.lastMoveTime;

        const progress = this.isStarted
            ? Math.min(elapsed / this.stepDuration, 1)
            : 1;

        const points = this.snake.body.map((part, index) => {
            const oldPart = this.previousBody[index] || part;

            return {
                x: (oldPart.x + (part.x - oldPart.x) * progress) * size + size / 2,
                y: (oldPart.y + (part.y - oldPart.y) * progress) * size + size / 2
            };
        });

        if (points.length === 0) return;

        const path = new Path2D();

        path.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {
            const previous = points[i - 1];
            const current = points[i];

            const midX = (previous.x + current.x) / 2;
            const midY = (previous.y + current.y) / 2;

            path.quadraticCurveTo(
                previous.x,
                previous.y,
                midX,
                midY
            );
        }

        const last = points[points.length - 1];
        path.lineTo(last.x, last.y);

        const gradient = ctx.createLinearGradient(
            points[0].x,
            points[0].y,
            last.x,
            last.y
        );

        gradient.addColorStop(0, "#baffca");
        gradient.addColorStop(0.35, "#4ce985");
        gradient.addColorStop(1, "#087c3b");

        ctx.save();

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.strokeStyle = gradient;
        ctx.lineWidth = size * 0.72;
        ctx.shadowColor = "#35ff83";
        ctx.shadowBlur = 18;

        ctx.stroke(path);

        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = size * 0.14;

        ctx.stroke(path);

        const head = points[0];

        ctx.shadowColor = "#65ff9a";
        ctx.shadowBlur = 20;
        ctx.fillStyle = "#aaffbd";

        ctx.beginPath();
        ctx.arc(head.x, head.y, size * 0.42, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        this.drawEyes(
            head.x - size / 2,
            head.y - size / 2
        );

        ctx.restore();
    }

    drawEyes(x, y) {
        const ctx = this.ctx;
        const size = this.gridSize;

        let eyes;

        if (this.snake.dx === 1) {
            eyes = [[size * 0.70, size * 0.30], [size * 0.70, size * 0.70]];
        } else if (this.snake.dx === -1) {
            eyes = [[size * 0.30, size * 0.30], [size * 0.30, size * 0.70]];
        } else if (this.snake.dy === -1) {
            eyes = [[size * 0.30, size * 0.30], [size * 0.70, size * 0.30]];
        } else {
            eyes = [[size * 0.30, size * 0.70], [size * 0.70, size * 0.70]];
        }

        eyes.forEach(([ex, ey]) => {
            ctx.fillStyle = "#ffffff";

            ctx.beginPath();
            ctx.arc(x + ex, y + ey, size * 0.12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#10251a";

            ctx.beginPath();
            ctx.arc(x + ex, y + ey, size * 0.055, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    draw() {
        this.drawBackground();
        this.drawFood();
        this.drawParticles();
        this.drawSnake();
    }

    updateScore() {
        this.scoreEl.textContent = this.score;

        if (this.score > this.best) {
            this.best = this.score;
            this.bestEl.textContent = this.best;

            localStorage.setItem("snakeBest", this.best);
        }
    }

    gameOver() {
        this.isGameOver = true;
        this.isStarted = false;

        clearInterval(this.timer);

        this.overlay.classList.remove("hidden");
        this.overlayTitle.textContent = "GAME OVER";
        this.overlayText.textContent = "Твой счёт: " + this.score;

        document.getElementById("startBtn").textContent = "ЕЩЁ РАЗ";
    }

    createFullscreenButton() {
        const button = document.getElementById("fullscreenBtn");

        button.addEventListener("click", async () => {
            try {
                if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen();
                } else {
                    await document.exitFullscreen();
                }
            } catch (error) {
                console.error("Fullscreen error:", error);
            }
        });

        document.addEventListener("fullscreenchange", () => {
            button.textContent = document.fullscreenElement
                ? "✕ EXIT FULL SCREEN"
                : "⛶ FULL SCREEN";
        });
    }

    bindControls() {
        this.createFullscreenButton();

        window.addEventListener("keydown", (e) => {
            const key = e.key.toLowerCase();

            const keys = [
                "arrowup", "arrowdown",
                "arrowleft", "arrowright",
                "w", "a", "s", "d"
            ];

            if (keys.includes(key)) {
                e.preventDefault();
            }

            if (key === "arrowup" || key === "w") {
                this.snake.setDirection(0, -1);
            }

            if (key === "arrowdown" || key === "s") {
                this.snake.setDirection(0, 1);
            }

            if (key === "arrowleft" || key === "a") {
                this.snake.setDirection(-1, 0);
            }

            if (key === "arrowright" || key === "d") {
                this.snake.setDirection(1, 0);
            }

            if (key === " " && !this.isStarted && !this.isGameOver) {
                this.start();
            }
        });

        document.getElementById("startBtn").addEventListener("click", () => {
            if (this.isGameOver) {
                this.reset();
            }

            this.start();
        });

        document.getElementById("restartBtn").addEventListener("click", () => {
            this.reset();
        });
    }
}

const game = new SnakeGame();
