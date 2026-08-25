/* WordGram · 年级首页逻辑（index-X 专用）
   1) 词数/已学/生词统计（数字滚动动画）
   2) 高频词预览（前 12 个，交错入场）
   3) 入口卡片 3D 倾斜 */

document.addEventListener("DOMContentLoaded", function () {
  var words = WG.getWords();
  var total = document.getElementById("totalCount");
  if (total) animateNum(total, words.length, 900);

  // 已学数（基于 3 秒已学标记，永久存储）
  var learned = WG.getLearned().length;
  var el = document.getElementById("ms-learned");
  if (el) setTimeout(function () { animateNum(el, learned, 800); }, 180);

  // 生词数
  var stars = WG.getStars().length;
  var ms = document.getElementById("ms-stars");
  if (ms) setTimeout(function () { animateNum(ms, stars, 800); }, 300);
  var sc = document.getElementById("starCount");
  if (sc) sc.textContent = stars;

  // 词预览：前 12 词（交错入场 + 点击发音）
  var list = document.getElementById("previewList");
  if (list && words.length) {
    list.innerHTML = "";
    var show = words.slice(0, 12);
    show.forEach(function (w, i) {
      var b = document.createElement("button");
      b.className = "preview-pill";
      b.style.animationDelay = (i * 40 + 200) + "ms";
      b.innerHTML = '<b>' + w.word + '</b><span class="pill-zh">' + w.meaning + '</span>';
      b.title = w.phonetic + " · 点击发音";
      b.onclick = function (e) { e.preventDefault(); speak(w.word); };
      list.appendChild(b);
    });
  }

  // 入口卡片 3D 倾斜（触摸设备自动跳过）
  bindTilt(".entry-card", 5);
});
