const COLORS = {
    water: '#89CFF0',
    waterDeep: '#76C1E8',
    grassLight: '#55a630',
    grassDark: '#2b9348',
    bridge: '#8b5e34',
    bridgeLine: '#5d4037',
    obstacle: '#6d4c41',
    ballP1: '#ffffff',
    ballP2: '#ffeb3b',
    hole: '#1a1a1a',
};

interface Point { x: number; y: number; }
interface WaterParticle { x: number; y: number; size: number; speed: number; }

class GolfGame {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private tileSize: number = 45;
    private offsetX: number = 0;
    private offsetY: number = 0;

    // Stan Gry
    private currentPlayer: number = 1;
    private strokes: [number, number] = [0, 0]; // [Gracz 1, Gracz 2]
    private ball: Point = { x: 0, y: 0 };
    private vel: Point = { x: 0, y: 0 };
    private radius: number = 7;
    private friction: number = 0.98;

    // Animacja wody
    private waterParticles: WaterParticle[] = [];

    // Interakcja
    private isDragging: boolean = false;
    private mouse: Point = { x: 0, y: 0 };
    private dragStart: Point = { x: 0, y: 0 };

    // 0: Woda, 1: Trawa, 2: Przeszkoda, 3: Dołek, 4: Start, 5: Most
    private map: number[][] = [
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,4,1,1,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,1,1,1,5,5,1,1,1,0,0,0,0,0,0,0],
        [0,1,1,1,0,0,1,2,1,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,1,1,1,5,5,1,1,1,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,1,2,1,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,1,1,3,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    ];

    constructor() {
        this.canvas = document.getElementById('scene') as HTMLCanvasElement;
        this.ctx = this.canvas.getContext('2d')!;
        this.init();
    }

    private init() {
        window.addEventListener('resize', () => this.resize());
        this.resize();
        this.createWaterParticles();

        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        window.addEventListener('mouseup', () => this.handleMouseUp());

        this.resetBall();
        this.animate();
    }

    private createWaterParticles() {
        for (let i = 0; i < 50; i++) {
            this.waterParticles.push({
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
                size: Math.random() * 3 + 1,
                speed: Math.random() * 0.5 + 0.1
            });
        }
    }

    private resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.offsetX = (this.canvas.width - this.map[0].length * this.tileSize) / 2;
        this.offsetY = (this.canvas.height - this.map.length * this.tileSize) / 2;
    }

    private updateUI() {
        document.getElementById('current-player')!.innerText = this.currentPlayer.toString();
        document.getElementById('stroke-count')!.innerText = this.strokes[this.currentPlayer - 1].toString();
        document.getElementById('current-player')!.style.color = this.currentPlayer === 1 ? '#2b9348' : '#d97706';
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
        const dist = Math.hypot(e.clientX - this.ball.x, e.clientY - this.ball.y);
        if (dist < 30 && Math.hypot(this.vel.x, this.vel.y) < 0.2) {
            this.isDragging = true;
            this.dragStart = { x: e.clientX, y: e.clientY };
        }
    }

    private handleMouseMove(e: MouseEvent) {
        this.mouse = { x: e.clientX, y: e.clientY };
    }

    private handleMouseUp() {
        if (this.isDragging) {
            const dx = this.dragStart.x - this.mouse.x;
            const dy = this.dragStart.y - this.mouse.y;
            
            this.vel.x = dx * 0.12;
            this.vel.y = dy * 0.12;
            
            this.strokes[this.currentPlayer - 1]++;
            this.updateUI();
        }
        this.isDragging = false;
    }

    private update() {
        this.ball.x += this.vel.x;
        this.ball.y += this.vel.y;
        this.vel.x *= this.friction;
        this.vel.y *= this.friction;

        const tx = Math.floor((this.ball.x - this.offsetX) / this.tileSize);
        const ty = Math.floor((this.ball.y - this.offsetY) / this.tileSize);
        const tile = this.map[ty]?.[tx];

        // Kolizja z wodą
        if (tile === 0 || tile === undefined) {
            this.resetBall();
            this.switchTurn();
        } 
        // Odbicie od przeszkód
        else if (tile === 2) {
            this.vel.x *= -1;
            this.vel.y *= -1;
            this.ball.x += this.vel.x; // Wypchnięcie
            this.ball.y += this.vel.y;
        } 
        // Dołek
        else if (tile === 3) {
            const hx = this.offsetX + tx * this.tileSize + this.tileSize/2;
            const hy = this.offsetY + ty * this.tileSize + this.tileSize/2;
            if (Math.hypot(this.ball.x - hx, this.ball.y - hy) < 10 && Math.hypot(this.vel.x, this.vel.y) < 1.5) {
                alert(`Gracz ${this.currentPlayer} wygrywa w ${this.strokes[this.currentPlayer-1]} ruchach!`);
                location.reload();
            }
        }

        // Jeśli piłka się zatrzyma po uderzeniu
        if (Math.hypot(this.vel.x, this.vel.y) < 0.05 && Math.hypot(this.vel.x, this.vel.y) > 0) {
            this.vel = { x: 0, y: 0 };
            this.switchTurn();
        }

        // Animacja wody
        this.waterParticles.forEach(p => {
            p.x += p.speed;
            if (p.x > this.canvas.width) p.x = -10;
        });
    }

    private switchTurn() {
        this.currentPlayer = this.currentPlayer === 1 ? 2 : 1;
        this.updateUI();
    }

    private draw() {
        // Tło wody
        const grad = this.ctx.createRadialGradient(this.canvas.width/2, this.canvas.height/2, 0, this.canvas.width/2, this.canvas.height/2, this.canvas.width);
        grad.addColorStop(0, COLORS.water);
        grad.addColorStop(1, COLORS.waterDeep);
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Cząsteczki wody
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.waterParticles.forEach(p => {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });

        // Rysowanie mapy
        this.map.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (tile === 0) return;
                const px = this.offsetX + x * this.tileSize;
                const py = this.offsetY + y * this.tileSize;

                if (tile === 1 || tile === 4 || tile === 3) { // Trawa
                    this.ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.grassLight : COLORS.grassDark;
                    this.ctx.fillRect(px, py, this.tileSize, this.tileSize);
                } else if (tile === 5) { // Most
                    this.ctx.fillStyle = COLORS.bridge;
                    this.ctx.fillRect(px, py + 5, this.tileSize, this.tileSize - 10);
                    this.ctx.strokeStyle = COLORS.bridgeLine;
                    for(let i=0; i<this.tileSize; i+=10) {
                        this.ctx.strokeRect(px + i, py + 5, 1, this.tileSize - 10);
                    }
                } else if (tile === 2) { // Przeszkoda
                    this.ctx.fillStyle = COLORS.obstacle;
                    this.ctx.fillRect(px + 4, py + 4, this.tileSize - 8, this.tileSize - 8);
                }

                if (tile === 3) { // Dołek
                    this.ctx.fillStyle = COLORS.hole;
                    this.ctx.beginPath();
                    this.ctx.arc(px + this.tileSize/2, py + this.tileSize/2, 12, 0, Math.PI*2);
                    this.ctx.fill();
                }
            });
        });

        // Celownik
        if (this.isDragging) {
            this.ctx.beginPath();
            this.ctx.setLineDash([5, 5]);
            this.ctx.moveTo(this.ball.x, this.ball.y);
            this.ctx.lineTo(this.ball.x + (this.dragStart.x - this.mouse.x), this.ball.y + (this.dragStart.y - this.mouse.y));
            this.ctx.strokeStyle = "white";
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        // Piłka
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = 'rgba(0,0,0,0.4)';
        this.ctx.fillStyle = this.currentPlayer === 1 ? COLORS.ballP1 : COLORS.ballP2;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
    }

    private animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

new GolfGame();