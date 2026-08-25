/**
 * WordGram · 公共脚本
 * 1) 顶栏：左上角年级选择器（作业帮式下拉）
 * 2) 顶栏：中间导航 当前页高亮
 * 3) 顶栏：右侧图标按钮
 * 4) WG：年级上下文 + 生词本 + 已学标记
 * 5) speak()、toast()、shuffle() 工具
 * 6) 年级记忆：portal 自动跳转上次年级
 */

var WG = {
  grade: null,   // 7/8/9，首页/about 为 null
  themeMap: { 7: "theme-7", 8: "theme-8", 9: "theme-9" },

  init: function () {
    this.grade = document.body.getAttribute("data-grade");
    // 主题 body class
    if (this.grade && this.themeMap[this.grade]) {
      document.body.classList.add(this.themeMap[this.grade]);
    }
    // 年级记忆：进入任何年级页面都记住该年级
    if (this.grade) {
      try { localStorage.setItem("wordgram_last_grade", String(this.grade)); } catch (e) {}
    }
    this._renderSwitcher();
    this._highlightNav();
  },

  /* ---------- 顶栏渲染：年级选择器 ---------- */
  _renderSwitcher: function () {
    var host = document.getElementById("gradeSwitcher");
    if (!host) return;
    var cur = this.grade;
    var curName = this.gradeName(cur);
    host.innerHTML =
      '<div class="grade-avatar">👨‍🎓</div>' +
      '<div class="grade-info">' +
        '<div class="grade-label">' + (curName || "选择年级") + '</div>' +
        '<div class="grade-sub">' + (cur ? "WordGram · 当前年级" : "WordGram · 全站") + '</div>' +
      '</div>' +
      '<div class="grade-arrow">▾</div>';

    var menu = document.getElementById("gradeDropdown");
    if (!menu) return;
    var options = [
      { g: 7, name: "初一", meta: "七年级 · 191 词", page: "index-7.html" },
      { g: 8, name: "初二", meta: "八年级 · 206 词", page: "index-8.html" },
      { g: 9, name: "初三", meta: "九年级 · 203 词", page: "index-9.html" }
    ];
    var html = "";
    options.forEach(function (o) {
      html +=
        '<button class="grade-option' + (o.g == cur ? " current" : "") + '" data-g="' + o.g + '">' +
          '<div class="opt-icon g' + o.g + '">初</div>' +
          '<div class="opt-info">' +
            '<div class="opt-name">' + o.name + '</div>' +
            '<div class="opt-meta">' + o.meta + '</div>' +
          '</div>' +
          '<div class="opt-check">✓</div>' +
        '</button>';
    });
    // 入口：总站（带 stay=1，用户主动回总站时不触发自动跳转）
    html =
      '<a class="grade-option" href="portal.html?stay=1">' +
        '<div class="opt-icon" style="background:linear-gradient(135deg,#666,#999);">全</div>' +
        '<div class="opt-info"><div class="opt-name">总站首页</div><div class="opt-meta">选择 / 介绍</div></div>' +
      '</a>' + html;
    menu.innerHTML = html;

    // 切换
    var self = this;
    host.onclick = function (e) { e.stopPropagation(); self._toggleDropdown(); };
    menu.querySelectorAll(".grade-option[data-g]").forEach(function (btn) {
      btn.onclick = function () {
        var g = btn.getAttribute("data-g");
        var target = g == 7 ? "index-7.html" : g == 8 ? "index-8.html" : "index-9.html";
        // 记忆选择的年级
        try { localStorage.setItem("wordgram_last_grade", String(g)); } catch (e) {}
        // 同站跳转保持当前页面（同 grade 站内的 nav 切页）
        if (self.grade && Number(g) == Number(self.grade)) {
          self._closeDropdown();
          return;
        }
        location.href = target;
      };
    });
    // 点击外部关闭
    document.addEventListener("click", function () { self._closeDropdown(); });
  },

  _toggleDropdown: function () {
    document.getElementById("gradeSwitcher").classList.toggle("open");
    document.getElementById("gradeDropdown").classList.toggle("open");
  },
  _closeDropdown: function () {
    var s = document.getElementById("gradeSwitcher");
    var m = document.getElementById("gradeDropdown");
    if (s) s.classList.remove("open");
    if (m) m.classList.remove("open");
  },

  /* ---------- 顶栏渲染：导航高亮 ---------- */
  _highlightNav: function () {
    var page = document.body.getAttribute("data-page") || "";
    var btns = document.querySelectorAll(".nav-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-page") === page);
    }
  },

  gradeName: function (g) {
    return { 7: "初一", 8: "初二", 9: "初三" }[g || this.grade] || "";
  },

  /* ---------- 单词数据 ---------- */
  getWords: function () {
    if (!this.grade) return [];
    var arr = window["WORDS_G" + this.grade];
    return arr ? arr.slice() : [];
  },
  wordCount: function (g) {
    var arr = window["WORDS_G" + g];
    return arr ? arr.length : 0;
  },

  /* ---------- 生词本 ---------- */
  _starKey: function () { return "wordgram_star_" + this.grade; },
  getStars: function () {
    try { var v = JSON.parse(localStorage.getItem(this._starKey()) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  },
  isStarred: function (word) { return this.getStars().indexOf(word) !== -1; },
  toggleStar: function (word) {
    var stars = this.getStars();
    var i = stars.indexOf(word);
    if (i === -1) stars.push(word); else stars.splice(i, 1);
    try { localStorage.setItem(this._starKey(), JSON.stringify(stars)); } catch (e) {}
    return i === -1;
  },
  getStarWords: function () {
    var stars = this.getStars();
    return this.getWords().filter(function (w) { return stars.indexOf(w.word) !== -1; });
  },

  /* ---------- 已学标记（永久存储） ---------- */
  _learnedKey: function (g) { return "wordgram_learned_" + (g || this.grade); },
  getLearned: function (g) {
    try { var v = JSON.parse(localStorage.getItem(this._learnedKey(g)) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  },
  isLearned: function (word, g) {
    return this.getLearned(g).indexOf(word) !== -1;
  },
  markLearned: function (word) {
    if (!word) return false;
    var learned = this.getLearned();
    if (learned.indexOf(word) !== -1) return false; // 已标记
    learned.push(word);
    try { localStorage.setItem(this._learnedKey(), JSON.stringify(learned)); } catch (e) {}
    return true;
  },
  unmarkLearned: function (word) {
    var learned = this.getLearned();
    var i = learned.indexOf(word);
    if (i === -1) return false; // 本来就未标记
    learned.splice(i, 1);
    try { localStorage.setItem(this._learnedKey(), JSON.stringify(learned)); } catch (e) {}
    return true;
  },
  learnedCount: function (g) { return this.getLearned(g).length; }
};

document.addEventListener("DOMContentLoaded", function () { WG.init(); });

/* ---------- 年级记忆：portal 页自动跳转上次年级 ---------- */
function checkGradeMemory() {
  var saved = null;
  try { saved = localStorage.getItem("wordgram_last_grade"); } catch (e) {}
  if (saved && (saved === "7" || saved === "8" || saved === "9")) {
    var target = "index-" + saved + ".html";
    // 仅在 portal 页面才自动跳转
    var page = document.body.getAttribute("data-page");
    if (page === "portal") {
      location.replace(target);
      return true;
    }
  }
  return false;
}

/* ---------- 发音 ---------- */
function speak(text) {
  if (!("speechSynthesis" in window)) { toast("当前浏览器不支持语音朗读"); return; }
  try {
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- 轻提示 ---------- */
function toast(msg, ms) {
  var t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast"; t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(function () { t.classList.remove("show"); }, ms || 1800);
}

/* ---------- 工具 ---------- */
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

/* ================= 动效系统 ================= */

/* ---------- 顶栏滚动态：页面滚动后收紧加深 ---------- */
(function () {
  var pending = false;
  function onScroll() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      var bar = document.querySelector(".topbar");
      if (bar) bar.classList.toggle("scrolled", window.scrollY > 12);
      pending = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
})();

/* ---------- 数字滚动动画（countUp） ---------- */
function animateNum(el, target, dur) {
  if (!el) return;
  target = Number(target) || 0;
  dur = dur || 900;
  var start = null;
  var from = 0;
  // 减少动态效果偏好时直接显示
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = target;
    return;
  }
  function step(ts) {
    if (!start) start = ts;
    var p = Math.min((ts - start) / dur, 1);
    var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
    el.textContent = Math.round(from + (target - from) * eased);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- 3D 倾斜跟随（仅鼠标设备，触摸不干扰） ---------- */
function bindTilt(selector, maxDeg) {
  if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  maxDeg = maxDeg || 6;
  document.querySelectorAll(selector).forEach(function (card) {
    card.style.transition = "transform 0.25s cubic-bezier(.2,.8,.2,1)";
    card.style.willChange = "transform";
    card.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;   // -0.5 ~ 0.5
      var py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transition = "transform 0.08s ease-out";
      card.style.transform =
        "perspective(800px) rotateX(" + (-py * maxDeg * 2).toFixed(2) + "deg)" +
        " rotateY(" + (px * maxDeg * 2).toFixed(2) + "deg)" +
        " translateY(-4px)";
    });
    card.addEventListener("pointerleave", function () {
      card.style.transition = "transform 0.35s cubic-bezier(.2,.8,.2,1)";
      card.style.transform = "";
    });
  });
}

/* ---------- 元素入场动画重播（用于换词等场景） ---------- */
function replayAnim(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // 强制 reflow
  el.classList.add(cls);
}
