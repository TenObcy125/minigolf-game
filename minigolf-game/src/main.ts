import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

const COLORS = {
    water: '#89CFF0',
    waterDeep: '#76C1E8',
    grassLight: '#55a630',
    grassDark: '#2b9348',
    landBorder: '#1b4332',
    bridge: '#8b5e34',
    obstacle: '#795548',
    obstacleBorder: '#3e2723',
    spinner: '#d90429',
    ballP1: '#ffffff',
    ballP2: '#ffeb3b',
    hole: '#1a1a1a',
};

interface Point { x: number; y: number; }

class GolfGame {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private tileSize: number = 35;
    private offsetX: number = 0;
    private offsetY: number = 0;

    public mode: 'solo' | 'duo' = 'solo';
    public myPlayerId: number = 1;
    public roomCode: string = '';

    private currentPlayer: number = 1;
    private strokes: [number, number] = [0, 0];
    private ball: Point = { x: 0, y: 0 };
    private vel: Point = { x: 0, y: 0 };
    private radius: number = 7;
    private friction: number = 0.98;

    private isDragging: boolean = false;
    private mouse: Point = { x: 0, y: 0 };
    private dragStart: Point = { x: 0, y: 0 };

    private spinnerAngle: number = 0;

    private map: number[][] = [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 4, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 6, 1, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 2, 1, 5, 5, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 1, 1, 1, 5, 5, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 0, 0, 1, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 5, 5, 1, 1, 1, 0, 0, 0, 0, 1, 2, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 1, 1, 5, 5, 1, 1, 2, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 5, 5, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 6, 2, 6, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 2, 2, 2, 1, 0, 0, 0, 0, 1, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 1, 2, 2, 1, 6, 1, 2, 1, 5, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 6, 1, 2, 2, 2, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 5, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 6, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    constructor() {
        this.canvas = document.getElementById('scene') as HTMLCanvasElement;
        this.ctx = this.canvas.getContext('2d')!;
        this.init();
        this.setupSocket();
    }

    private setupSocket() {
        socket.on('room:created', (data) => {
            this.roomCode = data.code;
            this.myPlayerId = data.playerIndex;
            document.getElementById('mode-selection')!.style.display = 'none';
            document.getElementById('duo-lobby')!.style.display = 'none';
            document.getElementById('room-waiting')!.style.display = 'block';
            document.getElementById('display-room-code')!.innerText = this.roomCode;
        });

        socket.on('room:joined', (data) => {
            this.roomCode = data.code;
            this.myPlayerId = data.playerIndex;
            // Wait for game:start
        });

        socket.on('room:error', (msg) => {
            alert(msg);
        });

        socket.on('game:start', () => {
            this.startGame();
        });

        socket.on('game:stroke', (data) => {
            this.vel.x = data.vx;
            this.vel.y = data.vy;
            this.strokes[this.currentPlayer - 1]++;
            this.updateUI();
        });

        socket.on('room:player_left', (data) => {
            alert(data.message);
            location.reload();
        });
    }

    private init() {
        window.addEventListener('resize', () => this.resize());
        this.resize();
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', () => this.handleMouseUp());
        
        this.resetBall();
        this.animate();
    }

    public startGame() {
        document.getElementById('start_panel')!.style.display = 'none';
        
        this.canvas.style.display = 'block';
        document.getElementById('ui-container')!.style.display = 'flex';
        
        this.resetBall();
        this.updateUI();
    }

    private resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.offsetX = (this.canvas.width - this.map[0].length * this.tileSize) / 2;
        this.offsetY = (this.canvas.height - this.map.length * this.tileSize) / 2;
    }

    private resetBall() {
        this.map.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (tile === 4) {
                    this.ball = {
                        x: this.offsetX + x * this.tileSize + this.tileSize / 2,
                        y: this.offsetY + y * this.tileSize + this.tileSize / 2
                    };
                    this.vel = { x: 0, y: 0 };
                }
            });
        });
    }

    private handleMouseDown(e: MouseEvent) {
        if (this.mode === 'duo' && this.currentPlayer !== this.myPlayerId) {
            return; // Not my turn
        }

        const dist = Math.hypot(e.clientX - this.ball.x, e.clientY - this.ball.y);
        if (dist < 30 && Math.hypot(this.vel.x, this.vel.y) < 0.2) {
            this.isDragging = true;
            this.dragStart = { x: e.clientX, y: e.clientY };
        }
    }

    private handleMouseMove(e: MouseEvent) { this.mouse = { x: e.clientX, y: e.clientY }; }

    private handleMouseUp() {
        if (this.isDragging) {
            let vx = (this.dragStart.x - this.mouse.x) * 0.08;
            let vy = (this.dragStart.y - this.mouse.y) * 0.08;
            const speed = Math.hypot(vx, vy);
            const maxSpeed = 10;
            if (speed > maxSpeed) {
                vx = (vx / speed) * maxSpeed;
                vy = (vy / speed) * maxSpeed;
            }
            this.vel.x = vx;
            this.vel.y = vy;
            this.strokes[this.currentPlayer - 1]++;
            
            if (this.mode === 'duo') {
                socket.emit('game:stroke', { code: this.roomCode, vx, vy });
            }

            this.updateUI();
        }
        this.isDragging = false;
    }

    private updateUI() {
        document.getElementById('current-player')!.innerText = this.currentPlayer.toString();
        document.getElementById('stroke-count')!.innerText = this.strokes[this.currentPlayer - 1].toString();
        
        const statusEl = document.getElementById('turn-status')!;
        if (this.mode === 'duo') {
            if (this.currentPlayer === this.myPlayerId) {
                statusEl.innerText = "Twój ruch!";
                statusEl.style.color = "#2b9348";
            } else {
                statusEl.innerText = "Przeciwnik myśli...";
                statusEl.style.color = "#d90429";
            }
        } else {
            statusEl.innerText = "Celuj!";
        }
    }

    private update() {
        this.ball.x += this.vel.x;
        this.ball.y += this.vel.y;
        this.vel.x *= this.friction;
        this.vel.y *= this.friction;

        this.spinnerAngle += 0.05;

        const tx = Math.floor((this.ball.x - this.offsetX) / this.tileSize);
        const ty = Math.floor((this.ball.y - this.offsetY) / this.tileSize);
        const tile = this.map[ty]?.[tx];

        // Drowning
        if (tile === 0 || tile === undefined) {
            this.resetBall();
            if (this.mode === 'duo') {
                this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
            }
            this.updateUI();
        }
        // Mountain rock
        else if (tile === 2) {
            this.vel.x *= -1.2; this.vel.y *= -1.2;
            this.ball.x += this.vel.x; this.ball.y += this.vel.y;
        }
        // Windmill
        if (tile === 6) {
            const cx = this.offsetX + tx * this.tileSize + this.tileSize / 2;
            const cy = this.offsetY + ty * this.tileSize + this.tileSize / 2;

            const armLen = this.tileSize * 0.8;
            const x2 = cx + Math.cos(this.spinnerAngle) * armLen;
            const y2 = cy + Math.sin(this.spinnerAngle) * armLen;

            const distToCenter = Math.hypot(this.ball.x - cx, this.ball.y - cy);
            if (distToCenter < 25) {
                this.vel.x = Math.cos(this.spinnerAngle) * 6;
                this.vel.y = Math.sin(this.spinnerAngle) * 6;
            }
        }

        // Hole
        if (tile === 3) {
            const hx = this.offsetX + tx * this.tileSize + this.tileSize / 2;
            const hy = this.offsetY + ty * this.tileSize + this.tileSize / 2;
            if (Math.hypot(this.ball.x - hx, this.ball.y - hy) < 10) {
                alert(`Gracz ${this.currentPlayer} wygrywa!`);
                location.reload();
            }
        }

        // Stop ball and switch turns
        if (Math.hypot(this.vel.x, this.vel.y) < 0.1 && (Math.abs(this.vel.x) > 0 || Math.abs(this.vel.y) > 0)) {
            this.vel = { x: 0, y: 0 };
            if (this.mode === 'duo') {
                this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
            }
            this.updateUI();
        }
    }

    private draw() {
        this.ctx.fillStyle = COLORS.water;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.map.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (tile === 0) return;
                const px = this.offsetX + x * this.tileSize;
                const py = this.offsetY + y * this.tileSize;

                if (tile !== 5) {
                    const sub = this.tileSize / 2;
                    for (let i = 0; i < 2; i++) {
                        for (let j = 0; j < 2; j++) {
                            this.ctx.fillStyle = ((x * 2 + i) + (y * 2 + j)) % 2 === 0 ? COLORS.grassLight : COLORS.grassDark;
                            this.ctx.fillRect(px + i * sub, py + j * sub, sub, sub);
                        }
                    }
                } else if (tile === 5) {
                    this.ctx.fillStyle = '#a68a64';
                    this.ctx.fillRect(px, py + 8, this.tileSize, this.tileSize - 16);
                    
                    this.ctx.strokeStyle = '#5c4033';
                    this.ctx.lineWidth = 1;
                    for (let i = 3; i < this.tileSize; i += 6) {
                        this.ctx.beginPath();
                        this.ctx.moveTo(px + i, py + 8);
                        this.ctx.lineTo(px + i, py + this.tileSize - 8);
                        this.ctx.stroke();
                    }
                    
                    this.ctx.fillStyle = '#4a3018';
                    this.ctx.fillRect(px, py + 2, this.tileSize, 6);
                    this.ctx.fillRect(px, py + this.tileSize - 8, this.tileSize, 6);
                    
                    this.ctx.fillStyle = '#2b1a0d';
                    const sSize = 4;
                    this.ctx.fillRect(px, py + 1, sSize, sSize * 2);
                    this.ctx.fillRect(px + this.tileSize - sSize, py + 1, sSize, sSize * 2);
                    this.ctx.fillRect(px, py + this.tileSize - 8, sSize, sSize * 2);
                    this.ctx.fillRect(px + this.tileSize - sSize, py + this.tileSize - 8, sSize, sSize * 2);
                }

                this.ctx.strokeStyle = COLORS.landBorder;
                this.ctx.lineWidth = 3;
                if (this.map[y - 1]?.[x] === 0) { this.ctx.beginPath(); this.ctx.moveTo(px, py); this.ctx.lineTo(px + this.tileSize, py); this.ctx.stroke(); }
                if (this.map[y + 1]?.[x] === 0) { this.ctx.beginPath(); this.ctx.moveTo(px, py + this.tileSize); this.ctx.lineTo(px + this.tileSize, py + this.tileSize); this.ctx.stroke(); }
                if (this.map[y]?.[x - 1] === 0) { this.ctx.beginPath(); this.ctx.moveTo(px, py); this.ctx.lineTo(px, py + this.tileSize); this.ctx.stroke(); }
                if (this.map[y]?.[x + 1] === 0) { this.ctx.beginPath(); this.ctx.moveTo(px + this.tileSize, py); this.ctx.lineTo(px + this.tileSize, py + this.tileSize); this.ctx.stroke(); }

                if (tile === 2) {
                    this.ctx.fillStyle = COLORS.obstacle;
                    this.ctx.strokeStyle = COLORS.obstacleBorder;
                    this.ctx.lineWidth = 3;
                    this.ctx.fillRect(px + 6, py + 6, this.tileSize - 12, this.tileSize - 12);
                    this.ctx.strokeRect(px + 6, py + 6, this.tileSize - 12, this.tileSize - 12);
                }

                if (tile === 6) {
                    const cx = px + this.tileSize / 2;
                    const cy = py + this.tileSize / 2;
                    this.ctx.save();
                    this.ctx.translate(cx, cy);
                    this.ctx.rotate(this.spinnerAngle);
                    this.ctx.fillStyle = COLORS.spinner;
                    this.ctx.fillRect(-2, -this.tileSize / 2, 4, this.tileSize);
                    this.ctx.rotate(Math.PI / 2);
                    this.ctx.fillRect(-2, -this.tileSize / 2, 4, this.tileSize);
                    this.ctx.restore();
                    this.ctx.fillStyle = COLORS.obstacleBorder;
                    this.ctx.beginPath(); this.ctx.arc(cx, cy, 5, 0, Math.PI * 2); this.ctx.fill();
                }

                if (tile === 3) {
                    this.ctx.fillStyle = COLORS.hole;
                    this.ctx.beginPath();
                    this.ctx.arc(px + this.tileSize / 2, py + this.tileSize / 2, 12, 0, Math.PI * 2);
                    this.ctx.fill();
                }
            });
        });

        if (this.isDragging) {
            this.ctx.setLineDash([5, 5]);
            this.ctx.strokeStyle = "white";
            this.ctx.beginPath();
            this.ctx.moveTo(this.ball.x, this.ball.y);
            this.ctx.lineTo(this.ball.x + (this.dragStart.x - this.mouse.x), this.ball.y + (this.dragStart.y - this.mouse.y));
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        this.ctx.fillStyle = this.currentPlayer === 1 ? COLORS.ballP1 : COLORS.ballP2;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.radius, 0, Math.PI * 2);
        this.ctx.fill();

        const text = `Gracz ${this.currentPlayer}`;
        this.ctx.font = "bold 12px sans-serif";
        const textWidth = this.ctx.measureText(text).width;
        this.ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        this.ctx.fillRect(this.ball.x - textWidth / 2 - 6, this.ball.y - 28, textWidth + 12, 18);

        this.ctx.fillStyle = "white";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.fillText(text, this.ball.x, this.ball.y - 19);
    }

    private animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

const game = new GolfGame();

// UI Handling
document.getElementById('btn-solo')?.addEventListener('click', () => {
    game.mode = 'solo';
    game.startGame();
});

document.getElementById('btn-duo')?.addEventListener('click', () => {
    game.mode = 'duo';
    document.getElementById('mode-selection')!.style.display = 'none';
    document.getElementById('duo-lobby')!.style.display = 'block';
});

document.getElementById('btn-back-mode')?.addEventListener('click', () => {
    document.getElementById('duo-lobby')!.style.display = 'none';
    document.getElementById('mode-selection')!.style.display = 'block';
});

document.getElementById('btn-create-room')?.addEventListener('click', () => {
    socket.emit('room:create');
});

document.getElementById('btn-join-room')?.addEventListener('click', () => {
    const code = (document.getElementById('join-code') as HTMLInputElement).value;
    if (code.length > 0) {
        socket.emit('room:join', code);
    }
});