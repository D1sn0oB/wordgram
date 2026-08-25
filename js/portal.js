/* WordGram · 总站介绍页逻辑
   1) 词数填充（数字滚动动画）
   2) 年级卡片 3D 倾斜跟随
   3) 年级记忆：有上次选择时自动跳转（stay=1 时停留）
*/
(function () {
  /* 年级记忆：立即检查（不等 DOM 渲染，避免闪屏） */
  var jumped = false;
  try {
    var saved = localStorage.getItem("wordgram_last_grade");
    if (saved === "7" || saved === "8" || saved === "9") {
      // URL 带 stay=1 时停留在总站（用户手动点了"返回总站"）
      var stay = /[?&]stay=1/.test(location.search);
      if (!stay) {
        jumped = true;
        location.replace("index-" + saved + ".html");
      }
    }
  } catch (e) {}

  if (jumped) return; // 跳转中，无需渲染

  document.addEventListener("DOMContentLoaded", function () {
    [7, 8, 9].forEach(function (g, i) {
      var n = WG.wordCount(g);
      var el = document.getElementById("cnt" + g);
      if (el) {
        // 交错延迟，卡片依次滚动
        setTimeout(function () { animateNum(el, n, 850); }, 150 + i * 130);
      }
    });
    var total = WG.wordCount(7) + WG.wordCount(8) + WG.wordCount(9);
    var t = document.getElementById("statTotal");
    if (t) setTimeout(function () { animateNum(t, total, 1100); }, 550);

    // 年级大卡片：3D 倾斜跟随（触摸设备自动跳过）
    bindTilt(".grade-card", 7);

    // 若因 stay=1 停留，在 hero 下方显示提示条
    if (/[?&]stay=1/.test(location.search)) {
      var hero = document.querySelector(".hero");
      if (hero) {
        var tip = document.createElement("div");
        tip.className = "hero-remember-tip";
        try {
          var sv = localStorage.getItem("wordgram_last_grade");
          if (sv === "7" || sv === "8" || sv === "9") {
            tip.innerHTML = '已记住你上次选择的年级：<a href="index-' + sv + '.html">返回 →</a>';
            tip.querySelector("a").textContent = ["", "初一", "初二", "初三"][sv] + " · 点此返回 →";
          }
        } catch (e) {}
        hero.appendChild(tip);
      }
    }
  });
})();
