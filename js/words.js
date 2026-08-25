/* WordGram · 词表页逻辑（words-X 专用）
   功能：
   1) 展示当前年级全部单词
   2) 搜索（英文/中文/音标模糊匹配）
   3) 筛选：全部 / 已学 / 未学 / 生词
   4) 点击单词弹出详情弹窗（含发音、收藏、标记为未学习）
   5) 统计条实时刷新 */

var wordsAll = [];      // 当前年级全部单词
var wordsFiltered = []; // 筛选后的列表
var wordsTab = "all";   // all | learned | unlearned | star
var wordsQuery = "";    // 搜索关键词

document.addEventListener("DOMContentLoaded", function () {
  wordsAll = WG.getWords();
  if (!wordsAll.length) return;
  refreshStats();
  applyFilter();
  bindWordsEvents();
  // 首次加载：统计数字滚动动画
  setTimeout(function () {
    var t = document.getElementById("wsTotal");
    if (t) animateNum(t, wordsAll.length, 800);
    var l = document.getElementById("wsLearned");
    if (l) animateNum(l, WG.getLearned().length, 750);
  }, 120);
});

/* ---------- 统计 ---------- */
function refreshStats() {
  var total = wordsAll.length;
  var learned = WG.getLearned().length;
  var stars = WG.getStars().length;
  var t = document.getElementById("wsTotal");
  if (t) t.textContent = total;
  var l = document.getElementById("wsLearned");
  if (l) l.textContent = learned;
  var s = document.getElementById("wsStar");
  if (s) s.textContent = stars;
  // 更新 filter tab 上的计数
  var tl = document.getElementById("tabLearnedCount");
  if (tl) tl.textContent = learned;
  var tu = document.getElementById("tabUnlearnedCount");
  if (tu) tu.textContent = total - learned;
  var ts = document.getElementById("tabStarCount");
  if (ts) ts.textContent = stars;
}

/* ---------- 筛选 + 搜索 ---------- */
function applyFilter() {
  var learnedSet = {};
  WG.getLearned().forEach(function (w) { learnedSet[w] = true; });
  var starSet = {};
  WG.getStars().forEach(function (w) { starSet[w] = true; });

  var q = wordsQuery.trim().toLowerCase();
  wordsFiltered = wordsAll.filter(function (w) {
    if (wordsTab === "learned" && !learnedSet[w.word]) return false;
    if (wordsTab === "unlearned" && learnedSet[w.word]) return false;
    if (wordsTab === "star" && !starSet[w.word]) return false;
    if (q) {
      var hay = (w.word + " " + w.meaning + " " + (w.phonetic || "")).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
  renderWords();
}

function renderWords() {
  var grid = document.getElementById("wordsGrid");
  if (!grid) return;
  var empty = document.getElementById("wordsEmpty");
  grid.innerHTML = "";
  if (!wordsFiltered.length) {
    if (empty) empty.style.display = "block";
    return;
  }
  if (empty) empty.style.display = "none";

  wordsFiltered.forEach(function (w, i) {
    var learned = WG.isLearned(w.word);
    var starred = WG.isStarred(w.word);
    var row = document.createElement("button");
    row.className = "word-row" + (learned ? " learned" : "");
    // 交错入场动画（上限 0.36s，避免长列表等待）
    row.style.animationDelay = Math.min(i * 12, 360) + "ms";
    row.innerHTML =
      '<span class="wr-num">' + (wordsAll.indexOf(w) + 1) + '</span>' +
      '<span class="wr-main">' +
        '<span class="wr-word">' + w.word +
          (learned ? '<span class="learned-dot" title="已学习">✓</span>' : "") +
          (starred ? '<span style="color:#f59e0b;font-size:13px;" title="已收藏生词">★</span>' : "") +
        '</span>' +
        '<span class="wr-zh">' + w.meaning + '</span>' +
      '</span>' +
      '<span class="wr-speak" title="点击发音">🔊</span>';
    row.onclick = function () { openWordModal(w); };
    grid.appendChild(row);
  });
}

/* ---------- 事件绑定 ---------- */
function bindWordsEvents() {
  // 搜索
  var inp = document.getElementById("wordsSearch");
  if (inp) {
    inp.addEventListener("input", function () {
      wordsQuery = this.value;
      applyFilter();
    });
  }
  // 筛选 tabs
  document.querySelectorAll(".words-tab").forEach(function (tab) {
    tab.onclick = function () {
      wordsTab = tab.getAttribute("data-tab");
      document.querySelectorAll(".words-tab").forEach(function (t2) {
        t2.classList.toggle("active", t2 === tab);
      });
      applyFilter();
    };
  });
}

/* ---------- 单词详情弹窗 ---------- */
var modalCurWord = null; // 当前弹窗展示的单词

function openWordModal(w) {
  modalCurWord = w;
  var learned = WG.isLearned(w.word);
  var starred = WG.isStarred(w.word);

  var badge = document.getElementById("modalBadge");
  badge.className = "modal-badge" + (learned ? "" : " unlearned");
  badge.textContent = learned ? "✓ 已学习" : "未学习";

  document.getElementById("modalWord").textContent = w.word;
  document.getElementById("modalPhonetic").textContent = w.phonetic;
  document.getElementById("modalPos").textContent = w.pos;
  document.getElementById("modalMeaning").textContent = w.meaning;
  document.getElementById("modalExample").textContent = w.example;
  document.getElementById("modalExampleCn").textContent = w.exampleCn;

  var starBtn = document.getElementById("modalStar");
  starBtn.className = "modal-star-toggle" + (starred ? " starred" : "");
  starBtn.textContent = starred ? "★" : "☆";
  starBtn.title = starred ? "取消收藏" : "收藏到生词本";

  // "标记为未学习"按钮：已学时显示，未学时隐藏
  var unlearnBtn = document.getElementById("modalUnlearnBtn");
  if (learned) {
    unlearnBtn.style.display = "";
    unlearnBtn.textContent = "↺ 标记为未学习";
  } else {
    unlearnBtn.style.display = "none";
  }

  var mask = document.getElementById("wordModal");
  mask.classList.add("show");
  // 防止背景滚动
  document.body.style.overflow = "hidden";
}

function closeWordModal() {
  var mask = document.getElementById("wordModal");
  if (!mask) return;
  mask.classList.remove("show");
  document.body.style.overflow = "";
}

/* 弹窗内：发音按钮 */
function modalSpeak() {
  if (modalCurWord) speak(modalCurWord.word);
}

/* 弹窗内：收藏/取消收藏 */
function modalToggleStar() {
  if (!modalCurWord) return;
  var added = WG.toggleStar(modalCurWord.word);
  toast(added ? "已收藏 ⭐" : "已取消收藏");
  // 刷新弹窗星标 + 列表
  refreshStats();
  applyFilter();
  if (document.getElementById("wordModal").classList.contains("show")) {
    openWordModal(modalCurWord); // 重新渲染弹窗（保持打开）
  }
}

/* 弹窗内：标记为未学习 */
function modalUnlearn() {
  if (!modalCurWord) return;
  var ok = WG.unmarkLearned(modalCurWord.word);
  if (ok) {
    toast("已标记为未学习 ↺");
    refreshStats();
    applyFilter();
    closeWordModal();
  }
}

/* 点击遮罩关闭 */
document.addEventListener("click", function (e) {
  var mask = document.getElementById("wordModal");
  if (mask && mask.classList.contains("show") && e.target === mask) {
    closeWordModal();
  }
});
/* Esc 关闭 */
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    var mask = document.getElementById("wordModal");
    if (mask && mask.classList.contains("show")) closeWordModal();
  }
});
