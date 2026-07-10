/**
 * 五子棋游戏核心逻辑
 * 支持单人模式(对AI)和双人模式
 */
(function () {
  'use strict';

  // ===== 常量 =====
  var BOARD_SIZE = 15;
  var EMPTY = 0;
  var BLACK = 1;
  var WHITE = 2;

  // ===== 游戏状态 =====
  var board = [];
  var currentPlayer = BLACK;
  var gameOver = false;
  var moveHistory = [];
  var isSinglePlayer = true;
  var isAIThinking = false;
  var winLine = null;

  // ===== DOM元素 =====
  var canvas = document.getElementById('boardCanvas');
  var ctx = canvas.getContext('2d');
  var boardContainer = document.getElementById('boardContainer');
  var playerIndicator = document.getElementById('playerIndicator');
  var currentPlayerName = document.getElementById('currentPlayerName');
  var modeBadge = document.getElementById('modeBadge');
  var undoBtn = document.getElementById('undoBtn');
  var restartBtn = document.getElementById('restartBtn');
  var modeBtn = document.getElementById('modeBtn');
  var winOverlay = document.getElementById('winOverlay');
  var winIcon = document.getElementById('winIcon');
  var winTitle = document.getElementById('winTitle');
  var winRestartBtn = document.getElementById('winRestartBtn');

  // ===== Canvas尺寸 =====
  var canvasSize = 0;
  var cellSize = 0;
  var padding = 0;
  var dpr = window.devicePixelRatio || 1;

  // ===== 初始化 =====
  function init() {
    initBoard();
    resizeCanvas();
    drawBoard();
    bindEvents();
    updateUI();
  }

  function initBoard() {
    board = [];
    for (var i = 0; i < BOARD_SIZE; i++) {
      board[i] = [];
      for (var j = 0; j < BOARD_SIZE; j++) {
        board[i][j] = EMPTY;
      }
    }
    currentPlayer = BLACK;
    gameOver = false;
    moveHistory = [];
    winLine = null;
    isAIThinking = false;
  }

  function resizeCanvas() {
    var rect = boardContainer.getBoundingClientRect();
    canvasSize = Math.min(rect.width, rect.height);
    cellSize = canvasSize / (BOARD_SIZE + 1);
    padding = cellSize;

    canvas.width = canvasSize * dpr;
    canvas.height = canvasSize * dpr;
    canvas.style.width = canvasSize + 'px';
    canvas.style.height = canvasSize + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ===== 绘制 =====
  function drawBoard() {
    // 背景
    ctx.fillStyle = '#DEB887';
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    // 木纹纹理效果
    drawWoodTexture();

    // 网格线
    ctx.strokeStyle = '#8B7355';
    ctx.lineWidth = 1;

    for (var i = 0; i < BOARD_SIZE; i++) {
      var pos = padding + i * cellSize;

      // 横线
      ctx.beginPath();
      ctx.moveTo(padding, pos);
      ctx.lineTo(padding + (BOARD_SIZE - 1) * cellSize, pos);
      ctx.stroke();

      // 竖线
      ctx.beginPath();
      ctx.moveTo(pos, padding);
      ctx.lineTo(pos, padding + (BOARD_SIZE - 1) * cellSize);
      ctx.stroke();
    }

    // 星位点
    drawStarPoints();

    // 棋子
    for (var r = 0; r < BOARD_SIZE; r++) {
      for (var c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] !== EMPTY) {
          drawStone(r, c, board[r][c], false);
        }
      }
    }

    // 最后一步标记
    if (moveHistory.length > 0) {
      var last = moveHistory[moveHistory.length - 1];
      drawLastMark(last.row, last.col);
    }

    // 胜利连线
    if (winLine) {
      drawWinLine();
    }
  }

  function drawWoodTexture() {
    ctx.save();
    ctx.globalAlpha = 0.06;
    for (var i = 0; i < canvasSize; i += 4) {
      ctx.beginPath();
      ctx.strokeStyle = i % 12 === 0 ? '#6B5335' : '#A0855A';
      ctx.lineWidth = Math.random() * 1.5 + 0.5;
      ctx.moveTo(0, i + Math.random() * 2);
      ctx.bezierCurveTo(
        canvasSize * 0.3, i + Math.random() * 3 - 1,
        canvasSize * 0.7, i + Math.random() * 3 - 1,
        canvasSize, i + Math.random() * 2
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarPoints() {
    var points = [3, 7, 11];
    ctx.fillStyle = '#8B7355';
    for (var i = 0; i < points.length; i++) {
      for (var j = 0; j < points.length; j++) {
        var x = padding + points[i] * cellSize;
        var y = padding + points[j] * cellSize;
        ctx.beginPath();
        ctx.arc(x, y, cellSize * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStone(row, col, color) {
    var x = padding + col * cellSize;
    var y = padding + row * cellSize;
    var radius = cellSize * 0.42;

    // 阴影
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fill();
    ctx.restore();

    // 棋子主体
    var gradient = ctx.createRadialGradient(
      x - radius * 0.3, y - radius * 0.3, radius * 0.1,
      x, y, radius
    );

    if (color === BLACK) {
      gradient.addColorStop(0, '#555');
      gradient.addColorStop(0.5, '#2a2a2a');
      gradient.addColorStop(1, '#1a1a1a');
    } else {
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.5, '#f0f0f0');
      gradient.addColorStop(1, '#d8d8d8');
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // 高光
    ctx.beginPath();
    ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = color === BLACK ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.6)';
    ctx.fill();
  }

  function drawLastMark(row, col) {
    var x = padding + col * cellSize;
    var y = padding + row * cellSize;
    var size = cellSize * 0.12;

    ctx.save();
    ctx.strokeStyle = board[row][col] === BLACK ? '#e74c3c' : '#e74c3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWinLine() {
    if (!winLine || winLine.length < 5) return;

    var start = winLine[0];
    var end = winLine[winLine.length - 1];
    var x1 = padding + start.col * cellSize;
    var y1 = padding + start.row * cellSize;
    var x2 = padding + end.col * cellSize;
    var y2 = padding + end.row * cellSize;

    ctx.save();
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 闪烁效果
    ctx.globalAlpha = 0.3 + 0.3 * Math.sin(Date.now() / 200);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();

    if (!gameOver) {
      requestAnimationFrame(function () {
        drawBoard();
      });
    }
  }

  // ===== 事件绑定 =====
  function bindEvents() {
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('touchend', handleTouchEnd);
    undoBtn.addEventListener('click', handleUndo);
    restartBtn.addEventListener('click', handleRestart);
    modeBtn.addEventListener('click', handleModeSwitch);
    winRestartBtn.addEventListener('click', handleRestart);
    window.addEventListener('resize', handleResize);
  }

  function handleCanvasClick(e) {
    if (gameOver || isAIThinking) return;
    if (isSinglePlayer && currentPlayer === WHITE) return;

    var rect = canvas.getBoundingClientRect();
    var scaleX = canvasSize / rect.width;
    var scaleY = canvasSize / rect.height;
    var x = (e.clientX - rect.left) * scaleX;
    var y = (e.clientY - rect.top) * scaleY;

    var col = Math.round((x - padding) / cellSize);
    var row = Math.round((y - padding) / cellSize);

    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return;
    if (board[row][col] !== EMPTY) return;

    makeMove(row, col);
  }

  function handleTouchEnd(e) {
    e.preventDefault();
    if (gameOver || isAIThinking) return;
    if (isSinglePlayer && currentPlayer === WHITE) return;

    var touch = e.changedTouches[0];
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvasSize / rect.width;
    var scaleY = canvasSize / rect.height;
    var x = (touch.clientX - rect.left) * scaleX;
    var y = (touch.clientY - rect.top) * scaleY;

    var col = Math.round((x - padding) / cellSize);
    var row = Math.round((y - padding) / cellSize);

    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return;
    if (board[row][col] !== EMPTY) return;

    makeMove(row, col);
  }

  function handleResize() {
    dpr = window.devicePixelRatio || 1;
    resizeCanvas();
    drawBoard();
  }

  function handleUndo() {
    if (moveHistory.length === 0 || gameOver) return;
    if (isAIThinking) return;

    if (isSinglePlayer) {
      // 单人模式悔两步（撤回AI和玩家）
      if (moveHistory.length >= 2) {
        var m1 = moveHistory.pop();
        board[m1.row][m1.col] = EMPTY;
        var m2 = moveHistory.pop();
        board[m2.row][m2.col] = EMPTY;
        currentPlayer = BLACK;
      } else {
        var m = moveHistory.pop();
        board[m.row][m.col] = EMPTY;
        currentPlayer = BLACK;
      }
    } else {
      var mv = moveHistory.pop();
      board[mv.row][mv.col] = EMPTY;
      currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    }

    winLine = null;
    drawBoard();
    updateUI();
  }

  function handleRestart() {
    initBoard();
    winOverlay.classList.remove('show');
    drawBoard();
    updateUI();
  }

  function handleModeSwitch() {
    isSinglePlayer = !isSinglePlayer;
    handleRestart();
    updateUI();
  }

  // ===== 游戏逻辑 =====
  function makeMove(row, col) {
    board[row][col] = currentPlayer;
    moveHistory.push({ row: row, col: col, player: currentPlayer });

    drawBoard();

    // 检查胜负
    var result = checkWin(row, col, currentPlayer);
    if (result) {
      winLine = result;
      gameOver = true;
      drawBoard();
      showWinDialog(currentPlayer);
      updateUI();
      return;
    }

    // 检查平局
    if (moveHistory.length === BOARD_SIZE * BOARD_SIZE) {
      gameOver = true;
      showDrawDialog();
      updateUI();
      return;
    }

    // 切换玩家
    currentPlayer = currentPlayer === BLACK ? WHITE : BLACK;
    updateUI();

    // AI回合
    if (isSinglePlayer && currentPlayer === WHITE && !gameOver) {
      isAIThinking = true;
      document.getElementById('app').classList.add('thinking');
      updateUI();

      setTimeout(function () {
        var aiMove = getAIMove();
        if (aiMove) {
          makeMove(aiMove.row, aiMove.col);
        }
        isAIThinking = false;
        document.getElementById('app').classList.remove('thinking');
        updateUI();
      }, 300);
    }
  }

  function checkWin(row, col, player) {
    var directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线
      [1, -1]   // 反对角线
    ];

    for (var d = 0; d < directions.length; d++) {
      var dr = directions[d][0];
      var dc = directions[d][1];
      var stones = [{ row: row, col: col }];

      // 正方向
      for (var i = 1; i < 5; i++) {
        var nr = row + dr * i;
        var nc = col + dc * i;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) break;
        if (board[nr][nc] !== player) break;
        stones.push({ row: nr, col: nc });
      }

      // 反方向
      for (var j = 1; j < 5; j++) {
        var nr2 = row - dr * j;
        var nc2 = col - dc * j;
        if (nr2 < 0 || nr2 >= BOARD_SIZE || nc2 < 0 || nc2 >= BOARD_SIZE) break;
        if (board[nr2][nc2] !== player) break;
        stones.unshift({ row: nr2, col: nc2 });
      }

      if (stones.length >= 5) {
        return stones;
      }
    }

    return null;
  }

  // ===== UI更新 =====
  function updateUI() {
    // 当前玩家
    var stoneIcon = playerIndicator.querySelector('.stone-icon');
    if (currentPlayer === BLACK) {
      stoneIcon.className = 'stone-icon black-stone';
      currentPlayerName.textContent = isSinglePlayer ? '你(黑棋)' : '黑棋';
    } else {
      stoneIcon.className = 'stone-icon white-stone';
      currentPlayerName.textContent = isSinglePlayer ? 'AI(白棋)' : '白棋';
    }

    // 模式标识
    modeBadge.textContent = isSinglePlayer ? '单人模式' : '双人模式';
    modeBtn.innerHTML = isSinglePlayer
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> 切换双人模式'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg> 切换单人模式';

    // 悔棋按钮
    undoBtn.disabled = moveHistory.length === 0 || gameOver || isAIThinking;
  }

  function showWinDialog(winner) {
    winIcon.className = 'win-icon ' + (winner === BLACK ? 'black-win' : 'white-win');

    if (isSinglePlayer) {
      winTitle.textContent = winner === BLACK ? '你赢了!' : 'AI获胜!';
    } else {
      winTitle.textContent = (winner === BLACK ? '黑棋' : '白棋') + '获胜!';
    }

    setTimeout(function () {
      winOverlay.classList.add('show');
    }, 600);
  }

  function showDrawDialog() {
    winIcon.className = 'win-icon';
    winIcon.style.background = 'linear-gradient(135deg, #333 50%, #eee 50%)';
    winTitle.textContent = '平局!';
    setTimeout(function () {
      winOverlay.classList.add('show');
    }, 400);
  }

  // ===== AI算法 =====
  // 评分表
  var SCORE = {
    FIVE: 1000000,
    OPEN_FOUR: 100000,
    FOUR: 10000,
    OPEN_THREE: 5000,
    THREE: 1000,
    OPEN_TWO: 500,
    TWO: 100,
    ONE: 10
  };

  function getAIMove() {
    // 如果棋盘为空，下中心
    if (moveHistory.length === 0) {
      return { row: 7, col: 7 };
    }

    // 如果只有一步，下在附近
    if (moveHistory.length === 1) {
      var first = moveHistory[0];
      var offsets = [[0, 1], [1, 0], [1, 1], [-1, 1]];
      var off = offsets[Math.floor(Math.random() * offsets.length)];
      return { row: first.row + off[0], col: first.col + off[1] };
    }

    var bestScore = -1;
    var bestMove = null;
    var candidates = getCandidates();

    for (var i = 0; i < candidates.length; i++) {
      var r = candidates[i].row;
      var c = candidates[i].col;

      // AI得分（进攻）
      board[r][c] = WHITE;
      var attackScore = evaluatePosition(r, c, WHITE);
      board[r][c] = EMPTY;

      // 玩家得分（防守）
      board[r][c] = BLACK;
      var defendScore = evaluatePosition(r, c, BLACK);
      board[r][c] = EMPTY;

      // 综合评分：进攻权重略高
      var totalScore = attackScore * 1.1 + defendScore;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestMove = { row: r, col: c };
      }
    }

    return bestMove;
  }

  function getCandidates() {
    var candidates = [];
    var visited = {};

    for (var r = 0; r < BOARD_SIZE; r++) {
      for (var c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c] !== EMPTY) {
          // 检查周围2格范围内的空位
          for (var dr = -2; dr <= 2; dr++) {
            for (var dc = -2; dc <= 2; dc++) {
              var nr = r + dr;
              var nc = c + dc;
              var key = nr + ',' + nc;
              if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE
                  && board[nr][nc] === EMPTY && !visited[key]) {
                visited[key] = true;
                candidates.push({ row: nr, col: nc });
              }
            }
          }
        }
      }
    }

    return candidates;
  }

  function evaluatePosition(row, col, player) {
    var score = 0;
    var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

    for (var d = 0; d < directions.length; d++) {
      score += evaluateLine(row, col, directions[d][0], directions[d][1], player);
    }

    return score;
  }

  function evaluateLine(row, col, dr, dc, player) {
    var opponent = player === BLACK ? WHITE : BLACK;
    var count = 1;
    var openEnds = 0;

    // 正方向
    var blocked1 = false;
    for (var i = 1; i <= 4; i++) {
      var nr = row + dr * i;
      var nc = col + dc * i;
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) {
        blocked1 = true;
        break;
      }
      if (board[nr][nc] === player) {
        count++;
      } else if (board[nr][nc] === EMPTY) {
        openEnds++;
        break;
      } else {
        blocked1 = true;
        break;
      }
    }

    // 反方向
    var blocked2 = false;
    for (var j = 1; j <= 4; j++) {
      var nr2 = row - dr * j;
      var nc2 = col - dc * j;
      if (nr2 < 0 || nr2 >= BOARD_SIZE || nc2 < 0 || nc2 >= BOARD_SIZE) {
        blocked2 = true;
        break;
      }
      if (board[nr2][nc2] === player) {
        count++;
      } else if (board[nr2][nc2] === EMPTY) {
        openEnds++;
        break;
      } else {
        blocked2 = true;
        break;
      }
    }

    // 评分
    if (count >= 5) return SCORE.FIVE;
    if (count === 4) {
      if (openEnds === 2) return SCORE.OPEN_FOUR;
      if (openEnds === 1) return SCORE.FOUR;
      return 0;
    }
    if (count === 3) {
      if (openEnds === 2) return SCORE.OPEN_THREE;
      if (openEnds === 1) return SCORE.THREE;
      return 0;
    }
    if (count === 2) {
      if (openEnds === 2) return SCORE.OPEN_TWO;
      if (openEnds === 1) return SCORE.TWO;
      return 0;
    }
    if (count === 1) {
      if (openEnds === 2) return SCORE.ONE;
      return 0;
    }

    return 0;
  }

  // ===== 启动 =====
  init();
})();
