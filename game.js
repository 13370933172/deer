class DinoGame {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.skins = {
            default: { main: '#535353', light: '#757575', dark: '#333333' },
            red: { main: '#ff6b6b', light: '#ee5a5a', dark: '#cc4444' },
            blue: { main: '#4facfe', light: '#00f2fe', dark: '#3d8fd9' },
            green: { main: '#38ef7d', light: '#11998e', dark: '#2bc866' },
            purple: { main: '#667eea', light: '#764ba2', dark: '#5568d3' },
            gold: { main: '#f093fb', light: '#f5576c', dark: '#d882e0' }
        };
        
        this.currentSkin = 'default';
        
        this.setupCanvas();
        this.init();
        this.setupEventListeners();
        this.loadHighScore();
        this.loadSkin();
        
        this.gameState = 'start';
        this.showScreen('start-screen');
    }

    setupCanvas() {
        const container = document.getElementById('game-container');
        const maxWidth = Math.min(800, window.innerWidth - 40);
        const maxHeight = Math.min(300, window.innerHeight - 200);
        
        this.canvas.width = maxWidth;
        this.canvas.height = maxHeight;
        
        this.groundY = this.canvas.height - 50;
    }

    init() {
        this.dino = {
            x: 50,
            y: this.groundY - 44,
            width: 44,
            height: 44,
            velocityY: 0,
            jumping: false,
            ducking: false,
            fastFalling: false,
            frame: 0,
            frameCount: 0
        };

        this.obstacles = [];
        this.clouds = [];
        this.score = 0;
        this.gameSpeed = 6;
        this.gravity = 0.6;
        this.jumpForce = -12;
        this.isRunning = false;
        this.isPaused = false;
        this.animationId = null;
        this.obstacleTimer = 0;
        this.obstacleInterval = 100;
        this.minObstacleInterval = 50;
        this.difficultyTimer = 0;

        this.initClouds();
    }

    initClouds() {
        this.clouds = [];
        for (let i = 0; i < 3; i++) {
            this.clouds.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * (this.groundY - 100) + 20,
                width: 60,
                speed: 1
            });
        }
    }

    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame());
        document.getElementById('restart-btn').addEventListener('click', () => this.startGame());
        document.getElementById('leaderboard-btn-start').addEventListener('click', () => this.showLeaderboard());
        document.getElementById('leaderboard-btn-over').addEventListener('click', () => this.showLeaderboard());
        document.getElementById('back-btn').addEventListener('click', () => this.goBack());
        document.getElementById('home-btn').addEventListener('click', () => this.goHome());
        document.getElementById('save-score-btn').addEventListener('click', () => this.saveScore());
        document.getElementById('clear-leaderboard-btn').addEventListener('click', () => this.clearLeaderboard());

        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.jump();
            }
        });

        const jumpBtn = document.getElementById('jump-btn');
        const duckBtn = document.getElementById('duck-btn');

        jumpBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.jump();
            }
        });

        jumpBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.jump();
            }
        });

        duckBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.duck(true);
            }
        });

        duckBtn.addEventListener('mouseup', (e) => {
            e.preventDefault();
            this.duck(false);
        });

        duckBtn.addEventListener('mouseleave', (e) => {
            this.duck(false);
        });

        duckBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.duck(true);
            }
        });

        duckBtn.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.duck(false);
        });

        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.dino.y = this.groundY - this.dino.height;
        });

        const skinOptions = document.querySelectorAll('.skin-option');
        skinOptions.forEach(option => {
            option.addEventListener('click', () => {
                skinOptions.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                this.currentSkin = option.dataset.skin;
                this.saveSkin();
            });
        });
    }

    handleKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();
            if (this.gameState === 'start') {
                this.startGame();
            } else if (this.gameState === 'playing') {
                if (this.isPaused) {
                    this.resume();
                } else {
                    this.jump();
                }
            } else if (this.gameState === 'gameover') {
                this.startGame();
            }
        } else if (e.code === 'ArrowDown') {
            e.preventDefault();
            if (this.gameState === 'playing' && !this.isPaused) {
                this.duck(true);
            }
        } else if (e.code === 'Escape') {
            if (this.gameState === 'playing') {
                this.togglePause();
            }
        }
    }

    handleKeyUp(e) {
        if (e.code === 'ArrowDown') {
            this.duck(false);
        }
    }

    jump() {
        if (!this.dino.jumping && !this.dino.ducking) {
            this.dino.velocityY = this.jumpForce;
            this.dino.jumping = true;
            this.playSound('jump');
        }
    }

    duck(isDucking) {
        if (this.dino.jumping && isDucking) {
            this.dino.velocityY = Math.abs(this.jumpForce);
            this.dino.fastFalling = true;
        } else if (!this.dino.jumping) {
            this.dino.ducking = isDucking;
            if (isDucking) {
                this.dino.height = 26;
                this.dino.y = this.groundY - 26;
            } else {
                this.dino.height = 44;
                this.dino.y = this.groundY - 44;
            }
        }
    }

    startGame() {
        this.init();
        this.gameState = 'playing';
        this.isRunning = true;
        this.isPaused = false;
        this.showScreen('game-screen');
        this.gameLoop();
    }

    gameLoop() {
        if (!this.isRunning) return;

        if (!this.isPaused) {
            this.update();
            this.render();
        }

        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        this.updateDino();
        this.updateObstacles();
        this.updateClouds();
        this.updateScore();
        this.updateDifficulty();
        this.checkCollision();
    }

    updateDino() {
        if (this.dino.jumping) {
            if (this.dino.fastFalling) {
                this.dino.velocityY += this.gravity * 2;
            } else {
                this.dino.velocityY += this.gravity;
            }
            this.dino.y += this.dino.velocityY;

            if (this.dino.y >= this.groundY - this.dino.height) {
                this.dino.y = this.groundY - this.dino.height;
                this.dino.jumping = false;
                this.dino.velocityY = 0;
                this.dino.fastFalling = false;
            }
        }

        this.dino.frameCount++;
        if (this.dino.frameCount >= 6) {
            this.dino.frame = (this.dino.frame + 1) % 2;
            this.dino.frameCount = 0;
        }
    }

    updateObstacles() {
        this.obstacleTimer++;
        
        if (this.obstacleTimer >= this.obstacleInterval) {
            this.createObstacle();
            this.obstacleTimer = 0;
            this.obstacleInterval = Math.max(
                this.minObstacleInterval,
                Math.random() * 80 + 40
            );
        }

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            this.obstacles[i].x -= this.gameSpeed;
            
            if (this.obstacles[i].x + this.obstacles[i].width < 0) {
                this.obstacles.splice(i, 1);
            }
        }
    }

    createObstacle() {
        const types = ['cactus-small', 'cactus-large', 'bird'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        let obstacle = {
            x: this.canvas.width,
            type: type
        };

        switch (type) {
            case 'cactus-small':
                obstacle.width = 17;
                obstacle.height = 35;
                obstacle.y = this.groundY - obstacle.height;
                break;
            case 'cactus-large':
                obstacle.width = 25;
                obstacle.height = 50;
                obstacle.y = this.groundY - obstacle.height;
                break;
            case 'bird':
                obstacle.width = 42;
                obstacle.height = 30;
                const birdHeights = [
                    this.groundY - 30,
                    this.groundY - 50,
                    this.groundY - 75
                ];
                obstacle.y = birdHeights[Math.floor(Math.random() * birdHeights.length)];
                obstacle.frame = 0;
                obstacle.frameCount = 0;
                break;
        }

        this.obstacles.push(obstacle);
    }

    updateClouds() {
        for (let cloud of this.clouds) {
            cloud.x -= cloud.speed;
            
            if (cloud.x + cloud.width < 0) {
                cloud.x = this.canvas.width + Math.random() * 100;
                cloud.y = Math.random() * (this.groundY - 100) + 20;
            }
        }
    }

    updateScore() {
        this.score++;
        document.getElementById('current-score').textContent = `分数: ${Math.floor(this.score / 10)}`;
    }

    updateDifficulty() {
        this.difficultyTimer++;
        
        if (this.difficultyTimer >= 500) {
            this.gameSpeed = Math.min(15, this.gameSpeed + 0.5);
            this.difficultyTimer = 0;
        }
    }

    checkCollision() {
        const dinoBox = {
            x: this.dino.x + 5,
            y: this.dino.y + 5,
            width: this.dino.width - 10,
            height: this.dino.height - 10
        };

        for (let obstacle of this.obstacles) {
            const obstacleBox = {
                x: obstacle.x + 5,
                y: obstacle.y + 5,
                width: obstacle.width - 10,
                height: obstacle.height - 10
            };

            if (this.isColliding(dinoBox, obstacleBox)) {
                this.gameOver();
                return;
            }
        }
    }

    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawBackground();
        this.drawClouds();
        this.drawGround();
        this.drawDino();
        this.drawObstacles();
    }

    drawBackground() {
        this.ctx.fillStyle = '#f7f7f7';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawGround() {
        this.ctx.strokeStyle = '#535353';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.groundY);
        this.ctx.lineTo(this.canvas.width, this.groundY);
        this.ctx.stroke();

        this.ctx.fillStyle = '#535353';
        for (let i = 0; i < this.canvas.width; i += 20) {
            const offset = (this.score * 0.5) % 20;
            this.ctx.fillRect(i - offset, this.groundY + 5, 2, 2);
        }
    }

    drawClouds() {
        this.ctx.fillStyle = '#d3d3d3';
        for (let cloud of this.clouds) {
            this.ctx.beginPath();
            this.ctx.arc(cloud.x, cloud.y, 15, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + 20, cloud.y - 5, 18, 0, Math.PI * 2);
            this.ctx.arc(cloud.x + 40, cloud.y, 15, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawDino() {
        const skin = this.skins[this.currentSkin];
        this.ctx.fillStyle = skin.main;
        
        if (this.dino.ducking) {
            this.drawDuckingDino();
        } else {
            this.drawStandingDino();
        }
    }

    drawStandingDino() {
        const x = this.dino.x;
        const y = this.dino.y;
        const skin = this.skins[this.currentSkin];
        
        this.ctx.fillRect(x + 8, y + 18, 26, 20);
        this.ctx.fillRect(x + 12, y + 14, 18, 6);
        
        this.ctx.fillRect(x + 32, y + 12, 14, 14);
        this.ctx.fillRect(x + 44, y + 16, 4, 8);
        
        this.ctx.fillStyle = '#f7f7f7';
        this.ctx.fillRect(x + 36, y + 14, 4, 4);
        
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(x + 37, y + 15, 2, 2);
        
        this.ctx.fillStyle = skin.main;
        this.ctx.fillRect(x + 10, y - 2, 3, 14);
        this.ctx.fillRect(x + 7, y - 6, 3, 6);
        this.ctx.fillRect(x + 4, y - 8, 4, 3);
        this.ctx.fillRect(x + 22, y - 2, 3, 14);
        this.ctx.fillRect(x + 25, y - 6, 3, 6);
        this.ctx.fillRect(x + 26, y - 8, 4, 3);
        
        this.ctx.fillRect(x + 4, y + 22, 5, 5);
        
        this.ctx.fillStyle = skin.light;
        this.ctx.fillRect(x + 14, y + 20, 4, 4);
        this.ctx.fillRect(x + 22, y + 24, 3, 3);
        this.ctx.fillRect(x + 28, y + 18, 3, 3);
        
        this.ctx.fillStyle = skin.main;
        if (this.dino.jumping) {
            this.ctx.fillRect(x + 10, y + 38, 4, 6);
            this.ctx.fillRect(x + 26, y + 38, 4, 6);
        } else {
            const legOffset = this.dino.frame * 3;
            this.ctx.fillRect(x + 10, y + 38, 4, 6 + legOffset);
            this.ctx.fillRect(x + 26, y + 38, 4, 6 - legOffset + 6);
        }
    }

    drawDuckingDino() {
        const x = this.dino.x;
        const y = this.dino.y;
        const skin = this.skins[this.currentSkin];
        
        this.ctx.fillRect(x + 2, y + 6, 40, 14);
        this.ctx.fillRect(x + 6, y + 20, 32, 6);
        
        this.ctx.fillRect(x + 38, y + 4, 12, 10);
        this.ctx.fillRect(x + 48, y + 7, 4, 6);
        
        this.ctx.fillStyle = '#f7f7f7';
        this.ctx.fillRect(x + 41, y + 6, 3, 3);
        
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(x + 42, y + 7, 2, 2);
        
        this.ctx.fillStyle = skin.main;
        this.ctx.fillRect(x + 6, y - 4, 2, 10);
        this.ctx.fillRect(x + 4, y - 6, 3, 4);
        this.ctx.fillRect(x + 2, y - 8, 3, 3);
        this.ctx.fillRect(x + 16, y - 4, 2, 10);
        this.ctx.fillRect(x + 17, y - 6, 3, 4);
        this.ctx.fillRect(x + 19, y - 8, 3, 3);
        
        this.ctx.fillRect(x, y + 12, 4, 4);
        
        this.ctx.fillStyle = skin.light;
        this.ctx.fillRect(x + 12, y + 10, 3, 3);
        this.ctx.fillRect(x + 22, y + 12, 3, 3);
        this.ctx.fillRect(x + 30, y + 8, 3, 3);
        
        this.ctx.fillStyle = skin.main;
        const legOffset = this.dino.frame * 2;
        this.ctx.fillRect(x + 10, y + 26, 3, 4 + legOffset);
        this.ctx.fillRect(x + 24, y + 26, 3, 4 - legOffset + 4);
    }

    drawObstacles() {
        this.ctx.fillStyle = '#535353';
        
        for (let obstacle of this.obstacles) {
            switch (obstacle.type) {
                case 'cactus-small':
                    this.drawSmallCactus(obstacle);
                    break;
                case 'cactus-large':
                    this.drawLargeCactus(obstacle);
                    break;
                case 'bird':
                    this.drawBird(obstacle);
                    break;
            }
        }
    }

    drawSmallCactus(obstacle) {
        const x = obstacle.x;
        const y = obstacle.y;
        
        this.ctx.fillRect(x + 5, y, 7, 35);
        this.ctx.fillRect(x, y + 10, 17, 5);
        this.ctx.fillRect(x, y + 10, 5, 10);
        this.ctx.fillRect(x + 12, y + 15, 5, 10);
    }

    drawLargeCactus(obstacle) {
        const x = obstacle.x;
        const y = obstacle.y;
        
        this.ctx.fillRect(x + 8, y, 9, 50);
        this.ctx.fillRect(x, y + 15, 25, 6);
        this.ctx.fillRect(x, y + 15, 6, 15);
        this.ctx.fillRect(x + 19, y + 20, 6, 15);
    }

    drawBird(obstacle) {
        const x = obstacle.x;
        const y = obstacle.y;
        
        obstacle.frameCount++;
        if (obstacle.frameCount >= 10) {
            obstacle.frame = (obstacle.frame + 1) % 2;
            obstacle.frameCount = 0;
        }
        
        this.ctx.fillRect(x, y + 5, 30, 8);
        this.ctx.fillRect(x + 30, y + 8, 12, 4);
        
        if (obstacle.frame === 0) {
            this.ctx.fillRect(x + 10, y + 13, 8, 12);
            this.ctx.fillRect(x + 22, y + 13, 8, 12);
        } else {
            this.ctx.fillRect(x + 10, y - 5, 8, 10);
            this.ctx.fillRect(x + 22, y - 5, 8, 10);
        }
    }

    gameOver() {
        this.isRunning = false;
        this.gameState = 'gameover';
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        const finalScore = Math.floor(this.score / 10);
        document.getElementById('final-score').textContent = finalScore;
        
        const isNewRecord = this.checkNewRecord(finalScore);
        document.getElementById('new-record').classList.toggle('hidden', !isNewRecord);
        
        const shouldShowNameInput = this.shouldShowNameInput(finalScore);
        document.getElementById('name-input-container').classList.toggle('hidden', !shouldShowNameInput);
        
        if (isNewRecord) {
            this.highScore = finalScore;
            this.saveHighScore();
            document.getElementById('high-score').textContent = `最高分: ${this.highScore}`;
        }

        this.playSound('gameOver');
        this.showScreen('gameover-screen');
    }

    checkNewRecord(score) {
        return score > this.highScore;
    }

    shouldShowNameInput(score) {
        const leaderboard = this.getLeaderboard();
        if (leaderboard.length < 10) return true;
        return score > leaderboard[leaderboard.length - 1].score;
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        document.getElementById('pause-overlay').classList.toggle('hidden', !this.isPaused);
    }

    resume() {
        this.isPaused = false;
        document.getElementById('pause-overlay').classList.add('hidden');
    }

    showScreen(screenId) {
        const screens = ['start-screen', 'game-screen', 'gameover-screen', 'leaderboard-screen'];
        screens.forEach(id => {
            document.getElementById(id).classList.toggle('hidden', id !== screenId);
        });
    }

    showLeaderboard() {
        this.renderLeaderboard();
        this.showScreen('leaderboard-screen');
    }

    goBack() {
        if (this.gameState === 'playing') {
            this.showScreen('game-screen');
        } else if (this.gameState === 'gameover') {
            this.showScreen('gameover-screen');
        } else {
            this.showScreen('start-screen');
        }
    }

    goHome() {
        this.gameState = 'start';
        this.showScreen('start-screen');
    }

    getLeaderboard() {
        const data = localStorage.getItem('dinoLeaderboard');
        return data ? JSON.parse(data) : [];
    }

    saveToLeaderboard(name, score) {
        const leaderboard = this.getLeaderboard();
        const entry = {
            name: name,
            score: score,
            date: new Date().toLocaleDateString('zh-CN')
        };
        
        leaderboard.push(entry);
        leaderboard.sort((a, b) => b.score - a.score);
        
        const top10 = leaderboard.slice(0, 10);
        localStorage.setItem('dinoLeaderboard', JSON.stringify(top10));
    }

    renderLeaderboard() {
        const leaderboard = this.getLeaderboard();
        const tbody = document.getElementById('leaderboard-body');
        const noRecords = document.getElementById('no-records');
        
        tbody.innerHTML = '';
        
        if (leaderboard.length === 0) {
            noRecords.classList.remove('hidden');
            document.getElementById('leaderboard-table').classList.add('hidden');
        } else {
            noRecords.classList.add('hidden');
            document.getElementById('leaderboard-table').classList.remove('hidden');
            
            leaderboard.forEach((entry, index) => {
                const row = document.createElement('tr');
                const rankClass = index < 3 ? `rank-${index + 1}` : '';
                
                row.innerHTML = `
                    <td class="${rankClass}">${index + 1}</td>
                    <td>${this.escapeHtml(entry.name)}</td>
                    <td>${entry.score}</td>
                    <td>${entry.date}</td>
                `;
                tbody.appendChild(row);
            });
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveScore() {
        const nameInput = document.getElementById('player-name');
        const name = nameInput.value.trim() || '匿名玩家';
        const score = Math.floor(this.score / 10);
        
        this.saveToLeaderboard(name, score);
        
        document.getElementById('name-input-container').classList.add('hidden');
        nameInput.value = '';
        
        this.showLeaderboard();
    }

    clearLeaderboard() {
        if (confirm('确定要清空排行榜吗？此操作不可恢复！')) {
            localStorage.removeItem('dinoLeaderboard');
            this.renderLeaderboard();
        }
    }

    loadHighScore() {
        const saved = localStorage.getItem('dinoHighScore');
        this.highScore = saved ? parseInt(saved) : 0;
        document.getElementById('high-score').textContent = `最高分: ${this.highScore}`;
    }

    saveHighScore() {
        localStorage.setItem('dinoHighScore', this.highScore.toString());
    }

    loadSkin() {
        const savedSkin = localStorage.getItem('dinoSkin');
        if (savedSkin && this.skins[savedSkin]) {
            this.currentSkin = savedSkin;
            const skinOptions = document.querySelectorAll('.skin-option');
            skinOptions.forEach(option => {
                option.classList.toggle('selected', option.dataset.skin === savedSkin);
            });
        }
    }

    saveSkin() {
        localStorage.setItem('dinoSkin', this.currentSkin);
    }

    playSound(type) {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            switch (type) {
                case 'jump':
                    oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(900, audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.1);
                    break;
                case 'gameOver':
                    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.3);
                    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.3);
                    break;
            }
        } catch (e) {
            console.log('Audio not supported');
        }
    }
}

window.addEventListener('load', () => {
    new DinoGame();
});
