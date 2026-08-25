/* WordGram · 复习页逻辑（practice-X 专用）
   四种模式：cn2en / en2cn / spell / star（生词专项）*/

var words = [];          // 当前年级全部
var currentMode = null;
var questions = [];
var qIndex = 0, score = 0, wrongList = [];
var answered = false;

document.addEventListener("DOMContentLoaded", function () {
  words = WG.getWords();
  updateStarBadge();
});

function updateStarBadge() {
  var b = document.getElementById("starBadge");
  if (b) b.textContent = WG.getStars().length;
  // 生词专项按钮启用/禁用
  var btn = document.querySelector('.mode-card[data-mode="star"]');
  if (btn) {
    var has = WG.getStars().length > 0;
    btn.classList.toggle("disabled", !has);
    var meta = btn.querySelector(".mode-meta");
    if (meta) meta.textContent = has ? ("可用 · " + WG.getStars().length + " 个生词") : "生词本为空";
  }
}

/* ---------- 题目生成 ---------- */
function buildQuestions(mode) {
  var pool;
  if (mode === "star") {
    pool = shuffle(WG.getStarWords());
    if (!pool.length) return [];
  } else {
    pool = shuffle(words);
  }
  return pool.map(function (w) {
    if (mode === "cn2en" || (mode === "star" && currentMode === "star")) {
      // 生词专项也用 cn2en
      if (mode === "cn2en" || mode === "star") {
        var dis = shuffle(words.filter(function (x) { return x.word !== w.word; }))
                    .slice(0, 3).map(function (x) { return x.word; });
        return {
          type: "choice", prompt: w.meaning, sub: "选出对应的英文单词",
          answer: w.word, options: shuffle([w.word].concat(dis)), word: w
        };
      }
    }
    if (mode === "en2cn") {
      var dis2 = shuffle(words.filter(function (x) { return x.meaning !== w.meaning; }))
                   .slice(0, 3).map(function (x) { return x.meaning; });
      return {
        type: "choice", prompt: w.word, sub: w.phonetic + " · " + w.pos,
        answer: w.meaning, options: shuffle([w.meaning].concat(dis2)), word: w
      };
    }
    return { type: "spell", prompt: w.meaning, phonetic: w.phonetic, answer: w.word, word: w };
  });
}

function startPractice(mode) {
  if (mode === "star" && WG.getStars().length === 0) {
    toast("生词本为空，先去收藏几个吧");
    return;
  }
  currentMode = mode;
  questions = buildQuestions(mode);
  if (!questions.length) { toast("题目为空"); return; }
  qIndex = 0; score = 0; wrongList = []; answered = false;
  show("modeSelect", false);
  show("resultArea", false);
  show("quizArea", mode !== "spell");
  show("spellArea", mode === "spell");
  if (mode === "spell") renderSpell(); else renderQuiz();
}

function show(id, v) { document.getElementById(id).style.display = v ? "block" : "none"; }

function renderQuiz() {
  if (qIndex >= questions.length) { finish(); return; }
  answered = false;
  var q = questions[qIndex];
  document.getElementById("quizQuestion").textContent = q.prompt;
  document.getElementById("quizSub").textContent = q.sub;
  setFeedback("quizFeedback", "", "");
  document.getElementById("quizNextBtn").style.display = "none";
  var box = document.getElementById("quizOptions");
  box.innerHTML = "";
  q.options.forEach(function (opt) {
    var btn = document.createElement("button");
    btn.className = "quiz-opt";
    btn.textContent = opt;
    btn.onclick = function () { pickOption(btn, opt, q); };
    box.appendChild(btn);
  });
  updateScore("quizScore");
}

function pickOption(btnEl, opt, q) {
  if (answered) return;
  answered = true;
  document.querySelectorAll(".quiz-opt").forEach(function (b) {
    b.classList.add("disabled");
    if (b.textContent === q.answer) b.classList.add("correct");
  });
  if (opt === q.answer) {
    score++;
    setFeedback("quizFeedback", "✓ 回答正确！", "ok");
  } else {
    btnEl.classList.add("wrong");
    setFeedback("quizFeedback", "✗ 正确答案：" + q.answer, "no");
    wrongList.push({ prompt: q.prompt, yours: opt, answer: q.answer });
  }
  updateScore("quizScore");
  document.getElementById("quizNextBtn").style.display = "inline-block";
}

function nextQuestion() { qIndex++; renderQuiz(); }

function renderSpell() {
  if (qIndex >= questions.length) { finish(); return; }
  var q = questions[qIndex];
  document.getElementById("spellQuestion").textContent = q.prompt;
  document.getElementById("spellPhonetic").textContent = q.phonetic;
  var input = document.getElementById("spellInput");
  input.value = ""; input.disabled = false; input.focus();
  setFeedback("spellFeedback", "", "");
  updateScore("spellScore");
}

function submitSpell() {
  if (qIndex >= questions.length) return;
  var q = questions[qIndex];
  var input = document.getElementById("spellInput");
  var val = input.value.trim().toLowerCase();
  if (!val) { toast("请输入单词"); return; }
  input.disabled = true;
  if (val === q.answer.toLowerCase()) {
    score++;
    setFeedback("spellFeedback", "✓ 拼写正确！", "ok");
    speak(q.answer);
  } else {
    setFeedback("spellFeedback", "✗ 正确拼写：" + q.answer, "no");
    wrongList.push({ prompt: q.prompt, yours: val, answer: q.answer });
  }
  updateScore("spellScore");
  setTimeout(function () { qIndex++; renderSpell(); }, 1200);
}

function skipSpell() {
  if (qIndex >= questions.length) return;
  var q = questions[qIndex];
  wrongList.push({ prompt: q.prompt, yours: "（跳过）", answer: q.answer });
  setFeedback("spellFeedback", "已跳过 · 正确：" + q.answer, "no");
  setTimeout(function () { qIndex++; renderSpell(); }, 900);
}

function setFeedback(id, text, cls) {
  var el = document.getElementById(id);
  el.textContent = text;
  el.className = id + " " + cls;
}

function updateScore(scoreId) {
  document.getElementById(scoreId).textContent =
    "得分：" + score + " · 第 " + (qIndex + 1) + "/" + questions.length + " 题";
  document.getElementById("practiceProgress").textContent = (qIndex + 1) + " / " + questions.length;
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && document.activeElement && document.activeElement.id === "spellInput") {
    e.preventDefault(); submitSpell();
  }
});

function finish() {
  show("quizArea", false);
  show("spellArea", false);
  show("modeSelect", false);
  show("resultArea", true);
  var total = questions.length;
  var acc = total > 0 ? Math.round(score / total * 100) : 0;
  var emoji = acc < 60 ? "💪" : acc < 80 ? "👍" : acc < 100 ? "🌟" : "🏆";
  document.getElementById("resultEmoji").textContent = emoji;
  document.getElementById("resultScore").textContent = score + " / " + total;
  document.getElementById("resultAccuracy").textContent = "正确率 " + acc + "%";
  var box = document.getElementById("resultWrong");
  if (!wrongList.length) {
    box.innerHTML = ""; box.style.display = "none";
  } else {
    box.style.display = "block";
    var html = "<div style='font-weight:600;margin-bottom:6px;color:#f87171;'>错题回顾（" +
                wrongList.length + " 题）</div>";
    wrongList.forEach(function (w) {
      html += "<div class='result-wrong-item'>" +
                "<div>题目：" + w.prompt + "</div>" +
                "<div>你的答案：" + w.yours + " ｜ 正确：" + w.answer + "</div>" +
              "</div>";
    });
    box.innerHTML = html;
  }
}
