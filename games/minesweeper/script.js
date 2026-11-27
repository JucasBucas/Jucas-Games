let grid = [];
        let mineCount = 0;
        let flagsPlaced = 0;
        let gameOver = false;
        let gameWon = false;
        let startTime = 0;
        let timerInterval = null;
        let difficulty = 'easy';
        let gridSize, mineTotal;
        
        const difficulties = {
            easy: { size: 8, mines: 10 },
            medium: { size: 12, mines: 20 },
            hard: { size: 16, mines: 40 }
        };
        
        function initGame() {
            gridSize = difficulties[difficulty].size;
            mineTotal = difficulties[difficulty].mines;
            mineCount = mineTotal;
            flagsPlaced = 0;
            gameOver = false;
            gameWon = false;
            startTime = Date.now();
            document.getElementById('total-mines').textContent = mineTotal;
            document.getElementById('flags').textContent = '0';
            document.getElementById('difficulty').textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
            document.getElementById('gameOverModal').style.display = 'none';
            clearInterval(timerInterval);
            updateTimer();
            timerInterval = setInterval(updateTimer, 1000);
            createGrid();
        }
        
        function createGrid() {
            grid = Array(gridSize).fill().map(() => Array(gridSize).fill().map(() => ({
                mine: false,
                revealed: false,
                flagged: false,
                adjacentMines: 0
            })));
            placeMines();
            calculateNumbers();
            renderGrid();
        }
        
        function placeMines() {
            let minesPlaced = 0;
            while (minesPlaced < mineTotal) {
                const x = Math.floor(Math.random() * gridSize);
                const y = Math.floor(Math.random() * gridSize);
                if (!grid[x][y].mine) {
                    grid[x][y].mine = true;
                    minesPlaced++;
                }
            }
        }
        
        function calculateNumbers() {
            for (let x = 0; x < gridSize; x++) {
                for (let y = 0; y < gridSize; y++) {
                    if (!grid[x][y].mine) {
                        grid[x][y].adjacentMines = countAdjacentMines(x, y);
                    }
                }
            }
        }
        
        function countAdjacentMines(x, y) {
            let count = 0;
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    const nx = x + dx;
                    const ny = y + dy;
                    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && grid[nx][ny].mine) {
                        count++;
                    }
                }
            }
            return count;
        }
        
        function renderGrid() {
            const gridElement = document.getElementById('grid');
            gridElement.style.gridTemplateColumns = `repeat(${gridSize}, 40px)`;
            gridElement.innerHTML = '';
            for (let x = 0; x < gridSize; x++) {
                for (let y = 0; y < gridSize; y++) {
                    const cell = grid[x][y];
                    const cellElement = document.createElement('div');
                    cellElement.className = 'cell';
                    cellElement.dataset.x = x;
                    cellElement.dataset.y = y;
                    if (cell.revealed) {
                        cellElement.classList.add('revealed');
                        if (cell.mine) {
                            cellElement.classList.add('mine');
                            cellElement.innerHTML = '💣';
                        } else if (cell.adjacentMines > 0) {
                            cellElement.textContent = cell.adjacentMines;
                            cellElement.classList.add(`number-${cell.adjacentMines}`);
                        }
                    } else if (cell.flagged) {
                        cellElement.classList.add('flagged');
                        cellElement.innerHTML = '🚩';
                    }
                    cellElement.addEventListener('click', () => revealCell(x, y));
                    cellElement.addEventListener('contextmenu', (e) => {
                        e.preventDefault();
                        toggleFlag(x, y);
                    });
                    gridElement.appendChild(cellElement);
                }
            }
        }
        
        function revealCell(x, y) {
            if (gameOver || grid[x][y].revealed || grid[x][y].flagged) return;
            grid[x][y].revealed = true;
            if (grid[x][y].mine) {
                endGame(false);
                return;
            }
            if (grid[x][y].adjacentMines === 0) {
                revealNeighbors(x, y);
            }
            checkWin();
            renderGrid();
        }
        
        function revealNeighbors(x, y) {
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize && !grid[nx][ny].revealed) {
                        revealCell(nx, ny);
                    }
                }
            }
        }
        
        function toggleFlag(x, y) {
            if (gameOver || grid[x][y].revealed) return;
            grid[x][y].flagged = !grid[x][y].flagged;
            flagsPlaced += grid[x][y].flagged ? 1 : -1;
            document.getElementById('flags').textContent = flagsPlaced;
            renderGrid();
        }
        
        function checkWin() {
            let unrevealedSafeCells = 0;
            for (let x = 0; x < gridSize; x++) {
                for (let y = 0; y < gridSize; y++) {
                    if (!grid[x][y].mine && !grid[x][y].revealed) {
                        unrevealedSafeCells++;
                    }
                }
            }
            if (unrevealedSafeCells === 0) {
                gameWon = true;
                endGame(true);
            }
        }
        
        function endGame(win) {
            gameOver = true;
            clearInterval(timerInterval);
            for (let x = 0; x < gridSize; x++) {
                for (let y = 0; y < gridSize; y++) {
                    if (grid[x][y].mine) grid[x][y].revealed = true;
                }
            }
            renderGrid();
            document.getElementById('gameResult').textContent = win ? '🎉 You Win!' : '💥 Game Over!';
            document.getElementById('gameStats').textContent = `Time: ${Math.floor((Date.now() - startTime) / 1000)}s | Flags: ${flagsPlaced}/${mineTotal}`;
            document.getElementById('gameOverModal').style.display = 'flex';
        }
        
        function updateTimer() {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            document.getElementById('timer').textContent = elapsed;
        }
        
        function setDifficulty(level) {
            difficulty = level;
            newGame();
        }
        
        function newGame() {
            initGame();
        }
        
        window.onload = initGame;