const board = document.querySelector("#board");
const timeline = document.querySelector("#timeline");
const prevMove = document.querySelector("#prevMove");
const nextMove = document.querySelector("#nextMove");
const playToggle = document.querySelector("#playToggle");
const toggleCandidates = document.querySelector("#toggleCandidates");
const toggleHistory = document.querySelector("#toggleHistory");
const toggleCoords = document.querySelector("#toggleCoords");
const historyCard = document.querySelector("#historyCard");
const moveCounter = document.querySelector("#moveCounter");
const variationTitle = document.querySelector("#variationTitle");
const variationList = document.querySelector("#variationList");
const mistakeLevel = document.querySelector("#mistakeLevel");
const winrateDelta = document.querySelector("#winrateDelta");
const bestMove = document.querySelector("#bestMove");
const plainExplain = document.querySelector("#plainExplain");
const aiExplain = document.querySelector("#aiExplain");
const levelTabs = document.querySelectorAll(".level-tabs button");
const lessonBox = document.querySelector("#lessonBox");
const levelHint = document.querySelector("#levelHint");
const knowledgeList = document.querySelector("#knowledgeList");
const trainingTag = document.querySelector("#trainingTag");
const trainingContent = document.querySelector("#trainingContent");

const moves = [
  ["B", "D4"], ["W", "Q16"], ["B", "Q4"], ["W", "D16"], ["B", "F17"],
  ["W", "C14"], ["B", "K16"], ["W", "R6"], ["B", "Q10"], ["W", "C6"],
  ["B", "F3"], ["W", "D10"], ["B", "K4"], ["W", "O17"], ["B", "R14"],
  ["W", "Q14"], ["B", "R13"], ["W", "P13"], ["B", "R12"], ["W", "N16"],
  ["B", "C17"], ["W", "C16"], ["B", "B17"], ["W", "E17"], ["B", "E18"],
  ["W", "F16"], ["B", "G17"], ["W", "E15"], ["B", "J17"], ["W", "C9"],
  ["B", "D9"], ["W", "C10"], ["B", "E9"], ["W", "F10"], ["B", "E11"],
  ["W", "D11"], ["B", "G10"], ["W", "C8"], ["B", "F8"], ["W", "J3"],
  ["B", "K3"], ["W", "J4"], ["B", "L4"], ["W", "H3"], ["B", "M3"],
  ["W", "Q8"], ["B", "R8"], ["W", "P8"], ["B", "R9"], ["W", "O9"],
  ["B", "O6"], ["W", "N7"], ["B", "P6"], ["W", "N5"], ["B", "M6"],
  ["W", "L7"], ["B", "M8"], ["W", "K7"], ["B", "L9"], ["W", "H10"],
  ["B", "J10"], ["W", "H11"], ["B", "K11"], ["W", "G12"], ["B", "J12"],
  ["W", "G8"], ["B", "H8"], ["W", "G7"], ["B", "J8"], ["W", "H6"],
  ["B", "L11"], ["W", "M11"], ["B", "O10"], ["W", "N10"], ["B", "P11"],
  ["W", "Q11"], ["B", "P12"], ["W", "N12"], ["B", "F11"], ["W", "F12"]
];

const reviewMoments = {
  60: {
    level: "ok",
    delta: "+1.4%",
    best: "J10",
    title: "最佳：J10",
    variation: ["J10 压住白棋出头", "H11 接住断点", "K11 扩大中腹厚势"],
    explain: "这手方向正确，黑棋没有贪吃边上小利，而是先把中腹形状走厚。后续可以根据白棋应手选择攻击或转入围空。"
  },
  73: {
    level: "mistake",
    delta: "-6.8%",
    best: "F10",
    title: "最佳：F10",
    variation: ["F10 补住中腹断点", "G10 白棋试探", "H9 黑棋顺势压迫", "J9 转身抢先"],
    explain: "这手急着围右边实地，但中腹断点还没处理，白棋可以先冲断再转身抢大场。黑棋看似得了几目，实际丢掉了全局主动权。"
  },
  78: {
    level: "blunder",
    delta: "-11.2%",
    best: "N12",
    title: "最佳：N12",
    variation: ["N12 先手封锁", "M11 白棋长", "O10 黑棋连回", "P12 保持攻击"],
    explain: "黑棋这里若继续追吃，会让白棋轻松弃子转身。先封锁 N12 才能把攻击变成实利和厚势。"
  }
};

let currentMove = 73;
let showCandidates = true;
let showCoords = true;
let playing = false;
let playTimer = null;
let studyLevel = "beginner";
let aiRewriteCount = 0;

const levelLessons = {
  beginner: {
    hint: "先懂规则，再看好坏",
    html: `
      <h3>新手先看这三件事</h3>
      <ul>
        <li>围棋轮流落子，黑先白后，棋子落在交叉点上。</li>
        <li>棋子没有“气”就会被提走；气就是上下左右相邻的空点。</li>
        <li>最后比较双方围住的地盘和吃掉的子，地盘更多的一方胜出。</li>
      </ul>
    `
  },
  intermediate: {
    hint: "看厚薄、先手和转换",
    html: `
      <h3>中级重点</h3>
      <ul>
        <li>不要只看吃子，要判断这手是否获得先手。</li>
        <li>厚势适合攻击和围大空，薄棋需要先补弱点。</li>
        <li>一手棋的价值常常来自转换：弃小利，换全局主动。</li>
      </ul>
    `
  },
  advanced: {
    hint: "结合引擎、棋理和战略类比",
    html: `
      <h3>高级重点</h3>
      <ul>
        <li>用胜率和目差判断损益，用变化图检查读秒盲区。</li>
        <li>把定式、手筋、死活、官子价值拆成可复用知识点。</li>
        <li>军事类比只做记忆辅助，最终仍以局面计算和棋理为准。</li>
      </ul>
    `
  }
};

const trainingLessons = {
  "厚薄判断": {
    title: "厚薄判断",
    body: "厚不是棋子多，而是不容易被攻击，并且能向外发挥力量。薄不是空少，而是断点多、气紧、被对方一冲就难受。",
    tactic: "孙子兵法讲“形人而我无形”，厚棋就是让自己形势稳定，让对方暴露弱点。",
    exercise: "练习：找出棋盘上哪一块棋最容易被攻击，再判断该补还是该转身抢大场。"
  },
  "补断点优先": {
    title: "补断点优先",
    body: "断点是连接中的漏洞。新手常见错误是急着围空，却让对方一断，自己的棋从整体变成两块弱棋。",
    tactic: "三十六计里的“围魏救赵”提醒我们，有时不必正面硬拼，先处理关键连接点，能让对方攻击落空。",
    exercise: "练习：把当前手改成 F10，观察右侧变化图，思考为什么先补一手反而更主动。"
  },
  "弃小取大": {
    title: "弃小取大",
    body: "围棋不是每个子都要救。小块棋若救了也只得几目，却丢掉先手和全局大场，就应该考虑弃掉。",
    tactic: "三十六计里的“李代桃僵”可作为记忆：舍弃局部小损失，换取整体更大的利益。",
    exercise: "练习：选一块被攻击的棋，问自己两个问题：救活值几目？脱先能抢到多少目或多少主动权？"
  }
};

function coordToPoint(coord) {
  const letters = "ABCDEFGHJKLMNOPQRST";
  const x = letters.indexOf(coord[0]);
  const y = 19 - Number(coord.slice(1));
  return {
    left: `${(x / 18) * 100}%`,
    top: `${(y / 18) * 100}%`
  };
}

function createStone(player, coord, isCurrent = false) {
  const stone = document.createElement("span");
  const point = coordToPoint(coord);
  stone.className = `stone ${player === "B" ? "black" : "white"}${isCurrent ? " current" : ""}`;
  stone.style.left = point.left;
  stone.style.top = point.top;
  stone.title = `${player} ${coord}`;
  return stone;
}

function createCandidate(coord, rank) {
  const dot = document.createElement("button");
  const point = coordToPoint(coord);
  dot.className = `candidate rank-${rank}`;
  dot.style.left = point.left;
  dot.style.top = point.top;
  dot.textContent = rank;
  dot.title = `候选 ${rank}: ${coord}`;
  dot.addEventListener("click", () => {
    variationTitle.textContent = rank === 1 ? `最佳：${coord}` : `候选 ${rank}：${coord}`;
  });
  return dot;
}

function createCoordLabel(coord) {
  const label = document.createElement("span");
  const point = coordToPoint(coord);
  label.className = "coord-label";
  label.style.left = point.left;
  label.style.top = point.top;
  label.textContent = coord;
  return label;
}

function renderBoard() {
  board.innerHTML = "";
  if (showCoords) {
    const letters = "ABCDEFGHJKLMNOPQRST";
    for (let y = 19; y >= 1; y -= 1) {
      for (let x = 0; x < 19; x += 1) {
        board.appendChild(createCoordLabel(`${letters[x]}${y}`));
      }
    }
  }
  moves.slice(0, currentMove).forEach(([player, coord], index) => {
    board.appendChild(createStone(player, coord, index + 1 === currentMove));
  });

  const moment = reviewMoments[currentMove] || reviewMoments[73];
  if (showCandidates) {
    [moment.best, "K10", "P10"].forEach((coord, index) => {
      board.appendChild(createCandidate(coord, index + 1));
    });
  }
}

function renderTimeline() {
  timeline.innerHTML = "";
  const total = 138;
  const points = [8, 18, 28, 38, 48, 60, 68, 73, 78, 91, 104, 119, 132];
  points.forEach((move) => {
    const point = document.createElement("button");
    const swing = move === 78 ? 22 : move === 73 ? 32 : move === 60 ? 58 : 42 + Math.sin(move) * 24;
    point.className = "timeline-point";
    if (move === 73 || move === 78) point.classList.add("blunder");
    if (move === currentMove) point.classList.add("active");
    point.style.left = `${(move / total) * 100}%`;
    point.style.bottom = `${Math.max(8, Math.min(95, swing))}%`;
    point.title = `第 ${move} 手`;
    point.addEventListener("click", () => {
      currentMove = move;
      render();
    });
    timeline.appendChild(point);
  });
}

function renderExplanation() {
  const moment = reviewMoments[currentMove] || reviewMoments[73];
  moveCounter.textContent = `${currentMove} / 138`;
  mistakeLevel.textContent = moment.level;
  winrateDelta.textContent = moment.delta;
  bestMove.textContent = moment.best;
  variationTitle.textContent = moment.title;
  if (studyLevel === "beginner") {
    plainExplain.textContent = `新手版：${moment.explain} 你可以先记住一句话：自己的棋有断点时，先补稳，才有资格去围空。`;
  } else if (studyLevel === "intermediate") {
    plainExplain.textContent = "中级版：当前手忽略了中腹断点与先手价值，导致白棋可借冲断获得转换。此处应以补强厚势为先，再利用外势压迫白棋薄棋。";
  } else {
    plainExplain.textContent = "高级版：该手 policy 方向偏局部，损失来自外势效率下降和中腹 aji 被白棋利用。最佳点 F10 兼具补强、限制白棋出头和保留右边扩张三重目的。";
  }
  variationList.innerHTML = "";
  moment.variation.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    variationList.appendChild(li);
  });
}

function renderLesson() {
  const lesson = levelLessons[studyLevel];
  levelHint.textContent = lesson.hint;
  lessonBox.innerHTML = lesson.html;
  levelTabs.forEach((button) => {
    button.classList.toggle("active", button.dataset.level === studyLevel);
  });
}

function render() {
  renderBoard();
  renderTimeline();
  renderExplanation();
  renderLesson();
}

prevMove.addEventListener("click", () => {
  currentMove = Math.max(1, currentMove - 1);
  render();
});

nextMove.addEventListener("click", () => {
  currentMove = Math.min(moves.length, currentMove + 1);
  render();
});

playToggle.addEventListener("click", () => {
  playing = !playing;
  playToggle.textContent = playing ? "暂停" : "自动播放";
  if (playing) {
    playTimer = window.setInterval(() => {
      currentMove = currentMove >= moves.length ? 1 : currentMove + 1;
      render();
    }, 900);
  } else {
    window.clearInterval(playTimer);
  }
});

toggleCandidates.addEventListener("change", (event) => {
  showCandidates = event.target.checked;
  renderBoard();
});

toggleHistory.addEventListener("change", (event) => {
  historyCard.hidden = !event.target.checked;
});

toggleCoords.addEventListener("change", (event) => {
  showCoords = event.target.checked;
  renderBoard();
});

levelTabs.forEach((button) => {
  button.addEventListener("click", () => {
    studyLevel = button.dataset.level;
    render();
  });
});

knowledgeList.addEventListener("click", (event) => {
  if (event.target.tagName !== "BUTTON") return;
  const article = event.target.closest("article");
  const topic = article.dataset.topic;
  const lesson = trainingLessons[topic];
  trainingTag.textContent = topic;
  trainingContent.innerHTML = `
    <h3>${lesson.title}</h3>
    <p>${lesson.body}</p>
    <p><strong>谋略类比：</strong>${lesson.tactic}</p>
    <p><strong>练习：</strong>${lesson.exercise}</p>
  `;
  document.querySelector("#trainingCard").scrollIntoView({ behavior: "smooth", block: "center" });
});

aiExplain.addEventListener("click", () => {
  aiRewriteCount += 1;
  const styles = [
    "AI 重讲：把棋盘想成一张地图。现在黑棋右边想圈地，但中腹道路没修好，白棋一冲就能切断交通线。先下 F10 就像先稳住补给线，再谈扩张。",
    "AI 重讲：这手的问题不是“不能围空”，而是时机不对。白棋还有冲断手段，黑棋若先补 F10，就能让右边和中腹同时变强。",
    "AI 重讲：用孙子兵法的说法，这里要先“立于不败之地”。F10 是防守中的进攻，补住弱点后，黑棋反而更容易攻击白棋。"
  ];
  plainExplain.textContent = styles[aiRewriteCount % styles.length];
});

render();
