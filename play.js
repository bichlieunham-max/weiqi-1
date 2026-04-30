const size = 9;
const letters = "ABCDEFGHJKLMNOPQRST".slice(0, size);

const boardEl = document.querySelector("#playBoard");
const suggestionList = document.querySelector("#suggestionList");
const turnLabel = document.querySelector("#turnLabel");
const probLabel = document.querySelector("#probLabel");
const coachWinrate = document.querySelector("#coachWinrate");
const coachText = document.querySelector("#coachText");
const captureWarning = document.querySelector("#captureWarning");
const warningBadge = document.querySelector("#warningBadge");
const gameLog = document.querySelector("#gameLog");
const moveCount = document.querySelector("#moveCount");
const blackScore = document.querySelector("#blackScore");
const whiteScore = document.querySelector("#whiteScore");
const strategyTitle = document.querySelector("#strategyTitle");
const strategyText = document.querySelector("#strategyText");
const resetGame = document.querySelector("#resetGame");
const undoMove = document.querySelector("#undoMove");
const passMove = document.querySelector("#passMove");
const showHint = document.querySelector("#showHint");
const autoCoach = document.querySelector("#autoCoach");
const showPlayCandidates = document.querySelector("#showPlayCandidates");
const showCoords = document.querySelector("#showCoords");

let grid = makeGrid();
let history = [];
let snapshots = [];
let candidates = [];
let thinking = false;
let lastCaptureText = "";

const strategyMap = [
  {
    title: "先为不可胜",
    text: "先让自己的棋不容易被攻击，再等待对方露出漏洞。围棋里常表现为先补断点、先做活。"
  },
  {
    title: "避实击虚",
    text: "不要撞向对方厚处，转向对方薄弱或价值更高的区域。推荐点常会避开白棋强势范围。"
  },
  {
    title: "围魏救赵",
    text: "被攻击时不一定正面逃跑，可以攻击对方弱棋，让对方不得不回头防守。"
  },
  {
    title: "李代桃僵",
    text: "局部小损失可以接受，只要换来先手、厚势或更大的地盘。"
  }
];

function makeGrid() {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

function cloneGrid(source) {
  return source.map((row) => [...row]);
}

function toCoord(x, y) {
  return `${letters[x]}${size - y}`;
}

function pointStyle(x, y) {
  return {
    left: `${(x / (size - 1)) * 100}%`,
    top: `${(y / (size - 1)) * 100}%`
  };
}

function colorName(color) {
  return color === "B" ? "黑棋" : "白棋";
}

function neighbors(x, y) {
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1]
  ].filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < size && ny < size);
}

function groupAt(x, y, seen = new Set()) {
  const color = grid[y][x];
  const key = `${x},${y}`;
  if (!color || seen.has(key)) return { color, stones: [], liberties: new Set() };
  seen.add(key);

  const stones = [[x, y]];
  const liberties = new Set();

  neighbors(x, y).forEach(([nx, ny]) => {
    if (!grid[ny][nx]) {
      liberties.add(`${nx},${ny}`);
      return;
    }

    if (grid[ny][nx] === color) {
      const next = groupAt(nx, ny, seen);
      stones.push(...next.stones);
      next.liberties.forEach((liberty) => liberties.add(liberty));
    }
  });

  return { color, stones, liberties };
}

function allGroups() {
  const seen = new Set();
  const groups = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!grid[y][x] || seen.has(`${x},${y}`)) continue;
      const group = groupAt(x, y, seen);
      groups.push(group);
    }
  }

  return groups;
}

function atariGroups() {
  return allGroups().filter((group) => group.liberties.size === 1);
}

function atariStoneKeys() {
  const keys = new Set();
  atariGroups().forEach((group) => {
    group.stones.forEach(([x, y]) => keys.add(`${x},${y}`));
  });
  return keys;
}

function libertyCoord(group) {
  const [key] = group.liberties;
  const [x, y] = key.split(",").map(Number);
  return toCoord(x, y);
}

function describeGroup(group) {
  const stones = group.stones.map(([x, y]) => toCoord(x, y)).join("、");
  return `${colorName(group.color)} ${stones}`;
}

function saveSnapshot() {
  snapshots.push({
    grid: cloneGrid(grid),
    history: history.map((move) => ({ ...move })),
    lastCaptureText
  });
}

function playMove(x, y, color, options = {}) {
  if ((thinking && !options.force) || grid[y][x]) return false;
  grid[y][x] = color;

  const enemy = color === "B" ? "W" : "B";
  const capturedGroups = [];

  neighbors(x, y).forEach(([nx, ny]) => {
    if (grid[ny][nx] !== enemy) return;
    const group = groupAt(nx, ny);
    if (group.liberties.size === 0) {
      capturedGroups.push({
        color: enemy,
        stones: group.stones.map(([sx, sy]) => [sx, sy])
      });
      group.stones.forEach(([sx, sy]) => {
        grid[sy][sx] = null;
      });
    }
  });

  const ownGroup = groupAt(x, y);
  if (ownGroup.liberties.size === 0) {
    grid[y][x] = null;
    return false;
  }

  const capturedCount = capturedGroups.reduce((sum, group) => sum + group.stones.length, 0);
  history.push({
    color,
    coord: toCoord(x, y),
    captured: capturedCount,
    capturedGroups
  });

  if (capturedCount > 0) {
    const capturedText = capturedGroups
      .map((group) => `${colorName(group.color)} ${group.stones.map(([sx, sy]) => toCoord(sx, sy)).join("、")}`)
      .join("；");
    lastCaptureText = `${colorName(color)}下在 ${toCoord(x, y)}，提掉了 ${capturedText}。原因是这些棋的最后一口气被堵住，已经没有上下左右相邻的空点。`;
  } else {
    lastCaptureText = "";
  }

  return true;
}

function scoreMove(x, y, color) {
  if (grid[y][x]) return -999;
  const enemy = color === "B" ? "W" : "B";
  const center = Math.abs(x - 4) + Math.abs(y - 4);
  const cornerBonus = (x === 2 || x === 6) && (y === 2 || y === 6) ? 16 : 0;
  const sideBonus = x === 2 || x === 6 || y === 2 || y === 6 ? 8 : 0;
  let connect = 0;
  let attack = 0;
  let libertyHelp = 0;

  neighbors(x, y).forEach(([nx, ny]) => {
    if (grid[ny][nx] === color) {
      connect += 9;
      libertyHelp += groupAt(nx, ny).liberties.size <= 2 ? 8 : 2;
    }
    if (grid[ny][nx] === enemy) {
      const group = groupAt(nx, ny);
      attack += group.liberties.size <= 2 ? 14 : 4;
    }
  });

  return 34 - center * 2 + cornerBonus + sideBonus + connect + attack + libertyHelp;
}

function bestMoves(color) {
  const moves = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!grid[y][x]) moves.push({ x, y, score: scoreMove(x, y, color) });
    }
  }

  return moves
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((move, index) => ({
      ...move,
      rank: index + 1,
      coord: toCoord(move.x, move.y),
      winrate: Math.min(78, Math.max(35, Math.round(47 + move.score / 3)))
    }));
}

function influence() {
  let black = 0;
  let white = 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (grid[y][x] === "B") black += 6;
      if (grid[y][x] === "W") white += 6;
      if (!grid[y][x]) {
        const around = neighbors(x, y).map(([nx, ny]) => grid[ny][nx]);
        black += around.filter((value) => value === "B").length;
        white += around.filter((value) => value === "W").length;
      }
    }
  }

  return { black, white };
}

function reasonFor(move, color = "B") {
  const enemy = color === "B" ? "W" : "B";
  const nearOwn = neighbors(move.x, move.y).some(([nx, ny]) => grid[ny][nx] === color);
  const nearEnemy = neighbors(move.x, move.y).some(([nx, ny]) => grid[ny][nx] === enemy);

  if ((move.x === 2 || move.x === 6) && (move.y === 2 || move.y === 6)) {
    return "先占角部，效率高，容易围出稳定地盘。";
  }
  if (nearOwn && nearEnemy) return "既能连接自己的棋，又能压迫对方薄弱处。";
  if (nearOwn) return "加强己方棋形，减少被断开的风险。";
  if (nearEnemy) return "靠近对方弱点，准备攻击或限制扩张。";
  return "这是当前较大的空旷区域，适合抢先建立势力。";
}

function renderBoard() {
  const atariKeys = atariStoneKeys();
  boardEl.innerHTML = "";

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const style = pointStyle(x, y);

      if (showCoords.checked) {
        const label = document.createElement("span");
        label.className = "coord-label";
        label.style.left = style.left;
        label.style.top = style.top;
        label.textContent = toCoord(x, y);
        boardEl.appendChild(label);
      }

      const point = document.createElement("button");
      point.className = "play-point";
      point.style.left = style.left;
      point.style.top = style.top;
      point.title = toCoord(x, y);
      point.addEventListener("click", () => userMove(x, y));
      boardEl.appendChild(point);

      if (grid[y][x]) {
        const stone = document.createElement("span");
        stone.className = `stone ${grid[y][x] === "B" ? "black" : "white"}${atariKeys.has(`${x},${y}`) ? " atari" : ""}`;
        stone.style.left = style.left;
        stone.style.top = style.top;
        stone.title = `${colorName(grid[y][x])} ${toCoord(x, y)}`;
        boardEl.appendChild(stone);
      }
    }
  }

  if (showPlayCandidates.checked) {
    candidates.forEach((move) => {
      const dot = document.createElement("button");
      const style = pointStyle(move.x, move.y);
      dot.className = `candidate rank-${move.rank}`;
      dot.style.left = style.left;
      dot.style.top = style.top;
      dot.textContent = move.rank;
      dot.title = `${move.coord}: ${reasonFor(move)}`;
      dot.addEventListener("click", () => userMove(move.x, move.y));
      boardEl.appendChild(dot);
    });
  }
}

function renderWarning() {
  const groups = atariGroups();

  if (lastCaptureText) {
    warningBadge.textContent = "刚发生提子";
    captureWarning.classList.remove("safe");
    captureWarning.textContent = lastCaptureText;
    return;
  }

  if (groups.length === 0) {
    warningBadge.textContent = "安全";
    captureWarning.classList.add("safe");
    captureWarning.textContent = "当前没有只剩一口气的棋。继续观察对方是否贴近、断开或包围你的棋。";
    return;
  }

  const warnings = groups.slice(0, 3).map((group) => {
    const escape = libertyCoord(group);
    return `${describeGroup(group)} 只剩 1 口气，下一手如果不处理，可能会被对方下在 ${escape} 提掉。危险原因：这块棋被周围棋子挤压，逃跑路线只剩一个空点。`;
  });

  warningBadge.textContent = `${groups.length} 处危险`;
  captureWarning.classList.remove("safe");
  captureWarning.textContent = warnings.join(" ");
}

function renderCoach() {
  candidates = bestMoves("B");
  const best = candidates[0];
  if (!best) {
    coachText.textContent = "棋盘已经下满，可以重开再练一局。";
    return;
  }

  const scores = influence();
  const blackRate = Math.round(50 + (scores.black - scores.white) * 0.7 + best.score / 5);
  const winrate = Math.min(82, Math.max(22, blackRate));
  const strategy = strategyMap[history.length % strategyMap.length];

  turnLabel.textContent = thinking ? "电脑思考中" : "黑棋回合";
  probLabel.textContent = `推荐胜率 ${best.winrate}%`;
  coachWinrate.textContent = `${best.winrate}%`;
  coachText.textContent = `建议下 ${best.coord}。${reasonFor(best)} 如果按这个方向走，黑棋的主动性约为 ${winrate}%。`;
  strategyTitle.textContent = strategy.title;
  strategyText.textContent = strategy.text;
  blackScore.textContent = scores.black;
  whiteScore.textContent = scores.white;
  moveCount.textContent = `${history.length} 手`;

  suggestionList.innerHTML = "";
  candidates.forEach((move) => {
    const item = document.createElement("button");
    item.innerHTML = `<strong>${move.rank}. ${move.coord}</strong><span>${move.winrate}% · ${reasonFor(move)}</span>`;
    item.addEventListener("click", () => userMove(move.x, move.y));
    suggestionList.appendChild(item);
  });

  gameLog.innerHTML = history
    .slice(-12)
    .map((move, index) => {
      const number = history.length - Math.min(11, history.length - 1) + index;
      const captured = move.captured ? ` 提${move.captured}` : "";
      return `<span>${number}. ${move.color === "B" ? "黑" : "白"} ${move.coord}${captured}</span>`;
    })
    .join("");
}

function render() {
  candidates = bestMoves("B");
  renderBoard();
  renderCoach();
  renderWarning();
}

function userMove(x, y) {
  if (thinking) return;
  saveSnapshot();
  if (!playMove(x, y, "B")) {
    snapshots.pop();
    return;
  }

  if (autoCoach.checked) {
    coachText.textContent = `你下在 ${toCoord(x, y)}。这一手${reasonFor({ x, y })}`;
  }

  render();
  computerMove();
}

function computerMove() {
  thinking = true;
  render();

  window.setTimeout(() => {
    const whiteMove = bestMoves("W")[0];
    if (whiteMove) playMove(whiteMove.x, whiteMove.y, "W", { force: true });
    thinking = false;
    render();
  }, 450);
}

resetGame.addEventListener("click", () => {
  grid = makeGrid();
  history = [];
  snapshots = [];
  lastCaptureText = "";
  render();
});

undoMove.addEventListener("click", () => {
  if (thinking || snapshots.length === 0) return;
  const snapshot = snapshots.pop();
  grid = cloneGrid(snapshot.grid);
  history = snapshot.history.map((move) => ({ ...move }));
  lastCaptureText = snapshot.lastCaptureText;
  coachText.textContent = "已悔棋：撤回到你上一手之前。现在可以重新选择落点。";
  render();
});

passMove.addEventListener("click", () => {
  if (thinking) return;
  saveSnapshot();
  lastCaptureText = "";
  history.push({ color: "B", coord: "Pass", captured: 0, capturedGroups: [] });
  computerMove();
});

showHint.addEventListener("click", () => {
  const best = candidates[0];
  coachText.textContent = `提示：优先考虑 ${best.coord}。原因是：${reasonFor(best)} 这类选择适合新手，因为它兼顾地盘和棋形安全。`;
});

showPlayCandidates.addEventListener("change", renderBoard);
showCoords.addEventListener("change", renderBoard);

render();
