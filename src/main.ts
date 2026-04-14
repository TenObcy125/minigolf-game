const COLORS = {
    water: '#89CFF0',
    grassLight: '#55a630',
    grassDark: '#2b9348',
    border: '#1b4332',
    obstacle: '#6d4c41',
    obstacleStroke: '#3e2723',
    ball: '#ffffff',
    hole: '#000000',
    aimLine: '#ffffff'
};

interface Point { x: number; y: number; }

class GolfGame {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    
    // Ustawienia mapy
    private tileSize: number = 50;
    private mapWidth: number = 12;
    private mapHeight: number = 10;
    private offsetX: number = 0;
    private offsetY: number = 0;

    // Piłka
    private ball: Point = { x: 0, y: 0 };
    private vel: Point = { x: 0, y: 0 };
    private radius: number = 8;
    private friction: number = 0.97;

    // Interakcja
    private isDragging: boolean = false;
    private mouse: Point = { x: 0, y: 0 };
    private dragStart: Point = { x: 0, y: 0 };

    // Przeszkoda obrotowa (detal)
    private obstacleAngle: number = 0;

    // 0: Woda, 1: Trawa, 2: Ściana, 3: Dołek, 4: Start
    private map: number[][] = [
        [0,0,0,0,0,0,0,0,0,0,0,0],
        [0,4,1,1,1,0,0,0,0,0,0,0],
        [0,1,1,2,1,0,0,0,0,0,0,0],
        [0,1,2,2,1,1,1,1,1,1,0,0],
        [0,1,1,1,1,2,2,2,2,1,0,0],
        [0,0,0,0,1,1,1,2,1,1,0,0],
        [0,0,0,0,1,2,1,1,1,3,0,0],
        [0,0,0,0,1,1,1,1,1,1,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0],
    ];

    constructor() {
        this.canvas = document.getElementById('scene') as HTMLCanvasElement;
        this.ctx = this.canvas.getContext('2d')!;
        this.init();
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

    private resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        // Centrowanie mapy
        this.offsetX = (this.canvas.width - this.map[0].length * this.tileSize) / 2;
        this.offsetY = (this.canvas.height - this.map.length * this.tileSize) / 2;
    }

    private resetBall() {
        // Znajdź pole startowe (4)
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
        if (dist < 20 && Math.abs(this.vel.x) < 0.2) {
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
            this.vel.x = dx * 0.15;
            this.vel.y = dy * 0.15;
        }
        this.isDragging = false;
    }

    private update() {
        this.ball.x += this.vel.x;
        this.ball.y += this.vel.y;
        this.vel.x *= this.friction;
        this.vel.y *= this.friction;

        // Logika kolizji
        const tx = Math.floor((this.ball.x - this.offsetX) / this.tileSize);
        const ty = Math.floor((this.ball.y - this.offsetY) / this.tileSize);
        const tile = this.map[ty]?.[tx];

        if (tile === 0 || tile === undefined) {
            this.resetBall(); // Wypadnięcie do wody
        } else if (tile === 2) {
            // Odbicie od przeszkody
            this.vel.x *= -1.1;
            this.vel.y *= -1.1;
            // Wypchnięcie piłki, żeby się nie zablokowała
            this.ball.x += this.vel.x;
            this.ball.y += this.vel.y;
        } else if (tile === 3) {
            // Sprawdzenie dołka
            const hx = this.offsetX + tx * this.tileSize + this.tileSize/2;
            const hy = this.offsetY + ty * this.tileSize + this.tileSize/2;
            if (Math.hypot(this.ball.x - hx, this.ball.y - hy) < 12) {
                if (Math.abs(this.vel.x) < 2) {
                    alert("Wygrana!");
                    this.resetBall();
                }
            }
        }

        this.obstacleAngle += 0.02;
    }

    private draw() {
        // Czyść tło (Woda)
        this.ctx.fillStyle = COLORS.water;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Rysuj teren
        this.map.forEach((row, y) => {
            row.forEach((tile, x) => {
                if (tile === 0) return;

                const px = this.offsetX + x * this.tileSize;
                const py = this.offsetY + y * this.tileSize;

                // Trawa (Szachownica)
                this.ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.grassLight : COLORS.grassDark;
                this.ctx.fillRect(px, py, this.tileSize, this.tileSize);

                // Detal krawędzi (cień wewnętrzny)
                this.ctx.strokeStyle = 'rgba(0,0,0,0.1)';
                this.ctx.strokeRect(px, py, this.tileSize, this.tileSize);

                if (tile === 2) { // Przeszkoda stała
                    this.ctx.fillStyle = COLORS.obstacle;
                    this.ctx.fillRect(px + 5, py + 5, this.tileSize - 10, this.tileSize - 10);
                    this.ctx.strokeStyle = COLORS.obstacleStroke;
                    this.ctx.lineWidth = 3;
                    this.ctx.strokeRect(px + 5, py + 5, this.tileSize - 10, this.tileSize - 10);
                }

                if (tile === 3) { // Dołek
                    this.ctx.beginPath();
                    this.ctx.arc(px + this.tileSize/2, py + this.tileSize/2, 12, 0, Math.PI*2);
                    this.ctx.fillStyle = COLORS.hole;
                    this.ctx.fill();
                    // Obwódka dołka
                    this.ctx.strokeStyle = 'rgba(255,255,255,0.2)';
                    this.ctx.stroke();
                }
            });
        });

        // Celownik
        if (this.isDragging) {
            this.ctx.beginPath();
            this.ctx.setLineDash([5, 5]);
            this.ctx.moveTo(this.ball.x, this.ball.y);
            this.ctx.lineTo(this.ball.x + (this.dragStart.x - this.mouse.x), this.ball.y + (this.dragStart.y - this.mouse.y));
            this.ctx.strokeStyle = COLORS.aimLine;
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        // Piłka z cieniem
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = 'rgba(0,0,0,0.3)';
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = COLORS.ball;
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