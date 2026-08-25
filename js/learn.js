/* WordGram · 学习页逻辑（learn-X 专用）
   功能：
   1) 顺序 / 随机 / 仅生词 三种浏览模式
   2) 翻转卡片 + 真人发音
   3) ⭐ 收藏/取消生词
   4) 进度条 + 位置记忆 + 词表跳转
   5) 快捷键：空格/←/→/S
   6) 已学标记：浏览超过 3 秒自动标记 ✓ */

var allWords = [];        // 全部单词
var starOnly = false;     // 仅生词模式
var list = [];            // 当前播放列表（依模式不同）
var learnIndex = 0;
var isFlipped = false;

/* 已学标记计时器 */
var learnedTimer = null;       // 3 秒计时器
var LEARNED_MS = 3000;         // 阈值：3 秒
var learnedCurWord = null;     // 计时器针对的单词

document.addEventListener("DOMContentLoaded", function () {
  allWords = WG.getWords();
  if (!allWords.length) return;
  applyList();
  bindEvents();
});

function applyList() {
  starOnly = false; // 每次进入页面默认顺序模式
  list = allWords.slice();
  // 恢复学习位置
  var saved = null;
  try { saved = localStorage.getItem("wordgram_pos_" + WG.grade); } catch (e) {}
  if (saved !== null && Number(saved) < list.length) learnIndex = Number(saved);
  else learnIndex = 0;
  renderCard();
  renderJumpList();
  updateStarBadge();
  setModeUI("order");
}

function bindEvents() {
  // 模式切换
  document.querySelectorAll(".learn-mode").forEach(function (b) {
    b.onclick = function () { setMode(b.getAttribute("data-mode")); };
  });
  // 生词过滤开关
  var sw = document.getElementById("starOnly");
  if (sw) sw.onclick = toggleStarOnly;
  // 卡片翻转
  document.getElementById("flipCard").onclick = flipCard;
  // 星标
  var st = document.getElementById("cardStar");
  if (st) st.onclick = function (e) { e.stopPropagation(); toggleCurrentStar(); };
  // 词表 toggle
  var jt = document.getElementById("jumpToggle");
  if (jt) jt.onclick = function (e) { e.stopPropagation(); toggleJump(); };
  document.addEventListener("click", function () {
    var p = document.getElementById("jumpPanel"); if (p) p.style.display = "none";
  });
}

function setMode(mode) {
  if (mode === "order") { list = allWords.slice(); starOnly = false; }
  else if (mode === "random") { list = shuffle(allWords); starOnly = false; }
  else if (mode === "star") {
    var sw = allWords.filter(function (w) { return WG.isStarred(w.word); });
    if (!sw.length) { toast("生词本是空的，先去卡片上 ⭐ 收藏几个吧"); return; }
    list = sw; starOnly = true;
  }
  learnIndex = 0;
  setModeUI(mode);
  renderCard();
  renderJumpList();
  toast(mode === "order" ? "顺序模式" : mode === "random" ? "随机模式" : "仅生词模式 · " + list.length + " 个");
}

function setModeUI(mode) {
  document.querySelectorAll(".learn-mode").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-mode") === mode);
  });
  var sw = document.getElementById("starOnly");
  if (sw) sw.classList.toggle("on", starOnly);
}

function toggleStarOnly() {
  starOnly = !starOnly;
  if (starOnly) {
    list = allWords.filter(function (w) { return WG.isStarred(w.word); });
    if (!list.length) { starOnly = false; toast("生词本为空"); }
  } else {
    list = allWords.slice();
  }
  learnIndex = 0;
  setModeUI("order");
  renderCard();
  renderJumpList();
  updateStarBadge();
}

function currentWord() {
  return list[learnIndex] || { word: "", phonetic: "", pos: "", meaning: "", example: "", exampleCn: "" };
}

/* ---------- 已学标记：3 秒计时 ---------- */
function startLearnedTimer(word) {
  stopLearnedTimer();
  if (!word) return;
  learnedCurWord = word;
  learnedTimer = setTimeout(function () {
    if (learnedCurWord === word) {
      var added = WG.markLearned(word);
      if (added) {
        toast("✓ 已标记学习：" + word);
      }
    }
  }, LEARNED_MS);
}

function stopLearnedTimer() {
  if (learnedTimer) {
    clearTimeout(learnedTimer);
    learnedTimer = null;
  }
  learnedCurWord = null;
}

/* ---------- 卡片渲染 ---------- */
var lastAnimDir = "";  // 记录动画方向：next / prev / jump

function playWordAnim() {
  var els = [
    document.getElementById("learnWord"),
    document.getElementById("learnPhonetic"),
    document.getElementById("learnPos")
  ];
  var cls = "anim-word";
  if (lastAnimDir === "next") cls = "anim-word-right";
  else if (lastAnimDir === "prev") cls = "anim-word-left";
  lastAnimDir = "";
  els.forEach(function (el, i) {
    if (!el) return;
    el.classList.remove("anim-word", "anim-word-left", "anim-word-right");
    void el.offsetWidth; // 强制 reflow 以重播动画
    el.style.animationDelay = (i * 0.05) + "s";
    el.classList.add(cls);
  });
}

function renderCard() {
  if (!list.length) {
    document.getElementById("learnWord").textContent = "—";
    document.getElementById("learnMeaning").textContent = "生词本为空";
    return;
  }
  var w = currentWord();
  isFlipped = false;
  document.getElementById("flipInner").classList.remove("flipped");

  document.getElementById("learnWord").textContent = w.word;
  document.getElementById("learnPhonetic").textContent = w.phonetic;
  document.getElementById("learnPos").textContent = w.pos;
  document.getElementById("learnMeaning").textContent = w.meaning;
  document.getElementById("learnExample").textContent = w.example;
  document.getElementById("learnExampleCn").textContent = w.exampleCn;
  // 换词动画
  playWordAnim();

  var total = list.length;
  document.getElementById("learnProgress").textContent = (learnIndex + 1) + " / " + total;
  document.getElementById("learnBarFill").style.width = ((learnIndex + 1) / total * 100) + "%";
  // 位置记忆（仅顺序模式记忆）
  if (!starOnly) {
    try { localStorage.setItem("wordgram_pos_" + WG.grade, String(learnIndex)); } catch (e) {}
  }
  // 星标状态
  updateStarIcon();
  // 词表当前项高亮
  document.querySelectorAll(".jump-item").forEach(function (el) {
    el.classList.toggle("cur", Number(el.getAttribute("data-i")) === learnIndex);
  });
  // 已学标记：开启 3 秒计时（已学过的不再重复提示）
  startLearnedTimer(w.word);
}

function renderJumpList() {
  var box = document.getElementById("jumpList");
  if (!box) return;
  box.innerHTML = "";
  list.forEach(function (w, i) {
    var b = document.createElement("button");
    b.className = "jump-item" + (i === learnIndex ? " cur" : "");
    b.setAttribute("data-i", i);
    b.textContent = (i + 1) + ". " + w.word;
    b.onclick = function (e) {
      e.stopPropagation();
      learnIndex = i;
      renderCard();
      var p = document.getElementById("jumpPanel"); if (p) p.style.display = "none";
    };
    box.appendChild(b);
  });
}

function updateStarIcon() {
  var s = document.getElementById("cardStar");
  if (!s) return;
  var starred = WG.isStarred(currentWord().word);
  s.classList.toggle("starred", starred);
  s.textContent = starred ? "★" : "☆";
  s.title = starred ? "已收藏，点击取消" : "点击收藏到生词本";
}

function toggleCurrentStar() {
  var w = currentWord();
  if (!w.word) return;
  var added = WG.toggleStar(w.word);
  updateStarIcon();
  updateStarBadge();
  toast(added ? "已收藏 ⭐" : "已取消收藏");
}

function updateStarBadge() {
  var b = document.getElementById("starCount");
  if (b) b.textContent = WG.getStars().length;
}

function toggleJump() {
  var p = document.getElementById("jumpPanel");
  p.style.display = (p.style.display === "none") ? "block" : "none";
}

function flipCard() {
  if (!list.length) return;
  isFlipped = !isFlipped;
  document.getElementById("flipInner").classList.toggle("flipped", isFlipped);
}

function nextWord() {
  if (!list.length) return;
  lastAnimDir = "next";
  learnIndex = (learnIndex + 1) % list.length;
  renderCard();
}
function prevWord() {
  if (!list.length) return;
  lastAnimDir = "prev";
  learnIndex = (learnIndex - 1 + list.length) % list.length;
  renderCard();
}

document.addEventListener("keydown", function (e) {
  if (!list.length) return;
  // 排除输入框
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === " ") { e.preventDefault(); flipCard(); }
  else if (e.key === "ArrowRight") { nextWord(); }
  else if (e.key === "ArrowLeft") { prevWord(); }
  else if (e.key.toLowerCase() === "s") { speak(currentWord().word); }
});

/* 页面隐藏/离开时停止计时（防止后台误标记） */
document.addEventListener("visibilitychange", function () {
  if (document.hidden) stopLearnedTimer();
  else {
    // 回到页面时重新计时当前词
    if (list.length) startLearnedTimer(currentWord().word);
  }
});
window.addEventListener("pagehide", stopLearnedTimer);
