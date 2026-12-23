/* 特典相册 UI（两组：两人 Cos / Ema 画作）— 数据从解密后的 CHAT_DATA.bonusAlbums 或本地 BONUS_ALBUMS 读取 */
(function() {
  "use strict";

  var CSS = `
.hg-alb-ov { position: fixed; inset: 0; z-index: 170000; background: rgba(4, 10, 18, .86); display: flex; align-items: center; justify-content: center; padding: 14px; font-family: Tahoma, "宋体", SimSun, sans-serif; user-select: none; }
.hg-alb-win { width: 940px; max-width: 96vw; max-height: 92vh; max-height: 92dvh; background: #101f33; border: 2px solid #3d77ba; border-radius: 8px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 80px rgba(0,0,0,.75); color: #e4eefb; }
.hg-alb-title { height: 36px; flex: none; background: linear-gradient(to bottom, #2c86e8, #0e53ba); color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; font-size: 14px; font-weight: bold; }
.hg-alb-x { background: rgba(200,30,40,.9); border: 1px solid rgba(255,255,255,.5); color: #fff; border-radius: 3px; width: 28px; height: 24px; cursor: pointer; font-size: 14px; line-height: 1; }
.hg-alb-tabs { display: flex; gap: 8px; align-items: center; padding: 10px 14px 6px; flex-wrap: wrap; }
.hg-alb-tab { background: #1b3554; color: #cfe4ff; border: 1px solid #3b6594; border-radius: 5px 5px 0 0; padding: 8px 16px; font-size: 13.5px; font-weight: bold; cursor: pointer; font-family: inherit; }
.hg-alb-tab.on { background: #2d609e; color: #fff; border-color: #7db4ef; box-shadow: inset 0 2px 0 #ffcf6b; }
.hg-alb-devtag { margin-left: auto; font-size: 11.5px; color: #7dffcb; background: rgba(20,110,80,.28); border: 1px solid #2f8f6c; padding: 3px 9px; border-radius: 10px; }
.hg-alb-desc { padding: 4px 14px 8px; font-size: 12px; color: #a9c3e2; line-height: 1.65; }
.hg-alb-wfilter { display: flex; gap: 6px; flex-wrap: wrap; padding: 0 14px 10px; border-bottom: 1px solid #24405f; }
.hg-alb-wchip { background: #152b46; color: #b8d4f2; border: 1px solid #31567f; border-radius: 12px; padding: 4px 11px; font-size: 11.5px; cursor: pointer; font-family: inherit; }
.hg-alb-wchip.on { background: #2c6cb0; color: #fff; border-color: #86bff5; }
.hg-alb-grid { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px 14px; display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); grid-auto-rows: 230px; gap: 11px; align-content: start; background: #0c192b; }
.hg-alb-card { background: #162b46; border: 1px solid #2f557f; border-radius: 6px; overflow: hidden; cursor: pointer; transition: border-color .12s, transform .12s; display: flex; flex-direction: column; }
.hg-alb-card:hover { border-color: #8cc6ff; transform: translateY(-1px); }
.hg-alb-thumb { flex: none; height: 148px; background: #081321; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
.hg-alb-thumb img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.hg-alb-zoombtn { position: absolute; right: 6px; bottom: 6px; background: rgba(8, 22, 42, .85); color: #ffe1a0; border: 1px solid rgba(255,220,140,.6); border-radius: 4px; font-size: 11px; padding: 3px 7px; cursor: pointer; line-height: 1.4; }
.hg-alb-wtag { position: absolute; left: 6px; top: 6px; background: rgba(10, 30, 60, .85); color: #ffd98c; font-size: 10.5px; padding: 2px 6px; border-radius: 3px; }
.hg-alb-by { position: absolute; right: 6px; top: 6px; font-size: 10.5px; padding: 2px 6px; border-radius: 3px; background: rgba(20,90,160,.88); color: #fff; }
.hg-alb-by.me { background: rgba(25,120,70,.9); }
.hg-alb-cap { flex: none; padding: 7px 9px; font-size: 12px; color: #dcebfb; line-height: 1.45; min-height: 34px; }
.hg-alb-dt { flex: none; font-size: 10.5px; color: #8ea9c9; padding: 0 9px 7px; }
.hg-alb-card.locked { cursor: default; background: #0d1a2b; border-style: dashed; border-color: #2a4362; }
.hg-alb-card.locked:hover { transform: none; border-color: #3b628e; }
.hg-alb-lockbox { flex: none; height: 135px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #5e7899; font-size: 12px; background: repeating-linear-gradient(45deg, #0e1b2e, #0e1b2e 10px, #112036 10px, #112036 20px); }
.hg-alb-lockbox .ic { font-size: 30px; opacity: .75; }
.hg-alb-chal { flex: none; margin: 0 9px 9px; padding: 6px 8px; background: #1d3d61; color: #cfe6ff; border: 1px solid #4977ab; border-radius: 4px; font-size: 11.5px; cursor: pointer; font-family: inherit; }
.hg-alb-chal:hover { background: #2b588b; }
.hg-alb-foot { padding: 7px 14px; background: #0a1626; border-top: 1px solid #233d5c; font-size: 11.5px; color: #86a1c2; display: flex; justify-content: space-between; }

.hg-alb-light { position: fixed; inset: 0; z-index: 176000; background: rgba(2, 6, 12, .94); display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: Tahoma, "宋体", SimSun, sans-serif; }
.hg-alb-ltop { position: absolute; top: 10px; left: 0; right: 0; display: flex; justify-content: space-between; align-items: center; padding: 0 14px; color: #cfe2fa; font-size: 13px; z-index: 3; }
.hg-alb-lclose { width: 40px; height: 40px; border-radius: 50%; background: rgba(40,60,90,.85); border: 1px solid #6b93c2; color: #fff; font-size: 18px; cursor: pointer; }
.hg-alb-stage { flex: 1; width: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; min-height: 0; }
.hg-alb-limg { max-width: 88vw; max-height: 72vh; max-height: 72dvh; object-fit: contain; transition: transform .1s ease; user-select: none; -webkit-user-drag: none; }
.hg-alb-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 46px; height: 60px; background: rgba(20,40,70,.75); border: 1px solid #5782b3; color: #fff; font-size: 22px; border-radius: 6px; cursor: pointer; z-index: 2; }
.hg-alb-nav.prev { left: 10px; }
.hg-alb-nav.next { right: 10px; }
.hg-alb-lbot { width: 100%; background: rgba(10,22,38,.9); border-top: 1px solid #294a72; padding: 10px 14px 12px; text-align: center; color: #e2efff; font-size: 13px; line-height: 1.5; }
.hg-alb-lbtns { display: flex; gap: 8px; justify-content: center; margin-top: 8px; }
.hg-alb-zbtn { background: #1c3a5e; color: #e4f0ff; border: 1px solid #4b7db3; border-radius: 4px; padding: 6px 12px; font-size: 12px; cursor: pointer; min-width: 44px; }

@media (max-width: 760px) {
  .hg-alb-ov { padding: 5px; }
  .hg-alb-win { max-width: 100vw; max-height: 96dvh; width: 100%; border-radius: 6px; }
  .hg-alb-title { font-size: 13px; height: 40px; }
  .hg-alb-x { width: 34px; height: 30px; font-size: 16px; }
  .hg-alb-tabs { padding: 8px 9px 5px; gap: 6px; }
  .hg-alb-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hg-alb-tab { padding: 7px 4px; font-size: 11px; line-height: 1.3; text-align: center; white-space: normal; }
  .hg-alb-devtag { grid-column: 1 / -1; }
  .hg-alb-devtag { margin-left: 0; width: 100%; text-align: center; font-size: 11px; }
  .hg-alb-desc { font-size: 11.5px; padding: 3px 10px 6px; }
  .hg-alb-wfilter { padding: 0 10px 8px; gap: 5px; }
  .hg-alb-wchip { padding: 5px 10px; font-size: 11px; }
  .hg-alb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 198px; gap: 8px; padding: 8px; }
  .hg-alb-thumb { height: 120px; }
  .hg-alb-lockbox { height: 110px; font-size: 11px; }
  .hg-alb-cap { font-size: 11.5px; padding: 6px 7px 3px; min-height: 30px; }
  .hg-alb-dt { padding: 0 7px 6px; font-size: 10px; }
  .hg-alb-chal { font-size: 11px; padding: 7px 4px; margin: 0 7px 8px; }
  .hg-alb-limg { max-width: 92vw; max-height: 64dvh; }
  .hg-alb-nav { width: 38px; height: 50px; font-size: 18px; }
  .hg-alb-nav.prev { left: 5px; } .hg-alb-nav.next { right: 5px; }
  .hg-alb-lbot { font-size: 12px; }
}
`;

  var curTab = "cos", curWeekFilter = 0, viewList = [], lightIdx = 0, zoom = 1;
  var STYLE_ID = "hgBonusStyle";

  function esc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function albums() {
    if (window.CHAT_DATA && window.CHAT_DATA.bonusAlbums) return window.CHAT_DATA.bonusAlbums;
    return window.BONUS_ALBUMS || { cos: { items: [] }, art: { items: [] } };
  }
  function isDev() {
    return (window.HGGame && window.HGGame.isDevMode) ? window.HGGame.isDevMode() : (window.GAME_MODE === "dev");
  }
  function clearedList() {
    if (window.HGGame && window.HGGame.getClearedList) return window.HGGame.getClearedList();
    try { return JSON.parse(localStorage.getItem("hg_cleared_v1") || "[]"); } catch (e) { return []; }
  }
  function isItemUnlocked(it) {
    if (isDev()) return true;
    return clearedList().indexOf(it.week) >= 0;
  }
  function dropsForWeek(wIdx) {
    var a = albums(), out = { cos: 0, sticker: 0, art: 0, total: 0 };
    for (var k in a) {
      var arr = (a[k] && a[k].items) || [];
      var n = 0;
      for (var i = 0; i < arr.length; i++) if (arr[i].week === wIdx) n++;
      out[k] = n;
      out.total += n;
    }
    return out;
  }

  function closeAlbum() {
    var el = document.getElementById("hgAlbOverlay");
    if (el) el.style.display = "none";
    closeLight();
  }

  function renderModal() {
    var ov = document.getElementById("hgAlbOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "hgAlbOverlay";
      ov.className = "hg-alb-ov";
      ov.style.display = "none";
      document.body.appendChild(ov);
    }
    var a = albums();
    var cntMap = {};
    var tabKeys = ["cos", "sticker", "art"];
    for (var ek in a) if (tabKeys.indexOf(ek) < 0) tabKeys.push(ek);
    var activeTabs = [];
    for (var tki = 0; tki < tabKeys.length; tki++) {
      var k0 = tabKeys[tki];
      if (!a[k0] || !(a[k0].items || []).length) continue;
      var arr0 = a[k0].items || [], unl0 = 0;
      for (var i0 = 0; i0 < arr0.length; i0++) if (isItemUnlocked(arr0[i0])) unl0++;
      cntMap[k0] = { unl: unl0, total: arr0.length };
      activeTabs.push(k0);
    }
    if (!a[curTab] || activeTabs.indexOf(curTab) < 0) curTab = activeTabs[0] || "cos";
    var alb = a[curTab] || { title: "", desc: "", rangeLabel: "", items: [] };
    var items = alb.items || [];

    // weeks present in this album
    var weeks = [];
    items.forEach(function(it) { if (weeks.indexOf(it.week) < 0) weeks.push(it.week); });
    weeks.sort(function(x, y) { return x - y; });

    var tabHtml = activeTabs.map(function(k) {
      var al = a[k] || {}, cm = cntMap[k] || { unl: 0, total: 0 };
      return '<button class="hg-alb-tab' + (curTab === k ? " on" : "") + '" data-atab="' + esc(k) + '">' + esc(al.icon || "🎁") + ' ' + esc(al.title || k) + '（' + cm.unl + '/' + cm.total + '）</button>';
    }).join("");

    var wfHtml = '<button class="hg-alb-wchip' + (curWeekFilter === 0 ? " on" : "") + '" data-wf="0">全部周</button>';
    weeks.forEach(function(w) {
      var wUnl = isDev() || clearedList().indexOf(w) >= 0;
      wfHtml += '<button class="hg-alb-wchip' + (curWeekFilter === w ? " on" : "") + '" data-wf="' + w + '">第 ' + w + ' 周' + (wUnl ? " ✓" : "") + '</button>';
    });

    var shown = items.filter(function(it) { return !curWeekFilter || it.week === curWeekFilter; });
    viewList = shown.filter(function(it) { return isItemUnlocked(it); });

    var gridHtml = "";
    shown.forEach(function(it) {
      if (isItemUnlocked(it)) {
        var vIdx = viewList.indexOf(it);
        var dShort = (it.date || "").slice(5).replace("-", "/");
        gridHtml += '<div class="hg-alb-card" data-vidx="' + vIdx + '" title="点击跳转到聊天中发这张图的位置">' +
          '<div class="hg-alb-thumb"><img src="' + esc(it.src) + '" loading="lazy" alt="">' +
          '<span class="hg-alb-wtag">第' + it.week + '周</span>' +
          '<span class="hg-alb-by' + (it.byD === 1 ? " me" : "") + '">' + (it.byD === 1 ? "我发" : "Ema发") + '</span>' +
          '<span class="hg-alb-zoombtn" data-zoom="' + vIdx + '" title="放大预览">🔍</span></div>' +
          '<div class="hg-alb-cap">' + esc(it.caption || "特典") + '</div>' +
          '<div class="hg-alb-dt">' + esc(it.date) + '</div>' +
          '</div>';
      } else {
        var wLabel = "第 " + it.week + " 周";
        gridHtml += '<div class="hg-alb-card locked">' +
          '<div class="hg-alb-lockbox"><span class="ic">🔒</span><span>' + wLabel + ' 特典</span></div>' +
          '<div class="hg-alb-cap">未解锁 · 通关第 ' + it.week + ' 关解锁</div>' +
          '<button class="hg-alb-chal" data-golevel="' + it.week + '">▶ 去挑战第 ' + it.week + ' 关</button>' +
          '</div>';
      }
    });
    if (!shown.length) gridHtml = '<div style="grid-column:1/-1;text-align:center;color:#7f9bc0;padding:30px;">这组相册在收录范围内暂时还没有收录条目。</div>';

    ov.innerHTML = '<div class="hg-alb-win">' +
      '<div class="hg-alb-title"><span>🎁 特典相册 · 标签分类收藏</span><button class="hg-alb-x" id="hgAlbClose">✕</button></div>' +
      '<div class="hg-alb-tabs">' + tabHtml + (isDev() ? '<span class="hg-alb-devtag">开发者模式 · 默认全部解锁</span>' : '') + '</div>' +
      '<div class="hg-alb-desc"><b>' + esc(alb.title || "") + '</b>：' + esc(alb.desc || "") + '<br>收录范围：' + esc(alb.rangeLabel || "前两个月") + ' ｜ 每张照片/画作随它所在那一周的关卡（第 W 关）通关而解锁。</div>' +
      '<div class="hg-alb-wfilter">' + wfHtml + '</div>' +
      '<div class="hg-alb-grid">' + gridHtml + '</div>' +
      '<div class="hg-alb-foot"><span>点击已解锁卡片跳到聊天原位置 · 点卡片右下角 🔍 放大预览</span><span>共 ' + items.length + ' 项 · 已解锁 ' + (cntMap[curTab] ? cntMap[curTab].unl : 0) + ' 项</span></div>' +
      '</div>';

    document.getElementById("hgAlbClose").addEventListener("click", closeAlbum);
    var tabs = ov.querySelectorAll("[data-atab]");
    for (var t = 0; t < tabs.length; t++) tabs[t].addEventListener("click", function() {
      curTab = this.getAttribute("data-atab"); curWeekFilter = 0; renderModal();
    });
    var chips = ov.querySelectorAll("[data-wf]");
    for (var c = 0; c < chips.length; c++) chips[c].addEventListener("click", function() {
      curWeekFilter = parseInt(this.getAttribute("data-wf"), 10) || 0; renderModal();
    });
    function goChat(it) {
      closeAlbum();
      var hr = document.getElementById("hgRoot");
      if (hr && hr.style.display !== "none" && window.HGGame && window.HGGame.hideOverlayForChat) {
        window.HGGame.hideOverlayForChat();
      }
      var stem = it.match_stem || String(it.src || "").split("/").pop().split(".")[0];
      if (window.jumpToAlbumChat) window.jumpToAlbumChat(it.t, stem);
    }
    var cards = ov.querySelectorAll("[data-vidx]");
    for (var k = 0; k < cards.length; k++) cards[k].addEventListener("click", function(e) {
      var it = viewList[parseInt(this.getAttribute("data-vidx"), 10)];
      if (it) goChat(it);
    });
    var zbtns = ov.querySelectorAll("[data-zoom]");
    for (var z = 0; z < zbtns.length; z++) zbtns[z].addEventListener("click", function(e) {
      e.stopPropagation();
      openLight(parseInt(this.getAttribute("data-zoom"), 10));
    });
    var chals = ov.querySelectorAll("[data-golevel]");
    for (var g = 0; g < chals.length; g++) chals[g].addEventListener("click", function() {
      var lvIdx = parseInt(this.getAttribute("data-golevel"), 10);
      closeAlbum();
      if (window.HGGame && window.HGGame.playLevel) window.HGGame.playLevel(lvIdx);
    });
  }

  function openLight(idx) {
    if (!viewList.length) return;
    lightIdx = Math.max(0, Math.min(viewList.length - 1, idx));
    zoom = 1;
    var l = document.getElementById("hgAlbLight");
    if (!l) {
      l = document.createElement("div");
      l.id = "hgAlbLight";
      l.className = "hg-alb-light";
      document.body.appendChild(l);
    }
    l.style.display = "flex";
    l.innerHTML =
      '<div class="hg-alb-ltop"><span id="hgAlbLCount"></span><button class="hg-alb-lclose" id="hgAlbLClose">✕</button></div>' +
      '<div class="hg-alb-stage" id="hgAlbStage">' +
        '<button class="hg-alb-nav prev" id="hgAlbPrev">‹</button>' +
        '<img class="hg-alb-limg" id="hgAlbLImg" draggable="false">' +
        '<button class="hg-alb-nav next" id="hgAlbNext">›</button>' +
      '</div>' +
      '<div class="hg-alb-lbot"><div id="hgAlbLCap"></div><div class="hg-alb-lbtns">' +
        '<button class="hg-alb-zbtn" id="hgAlbZOut">－</button><button class="hg-alb-zbtn" id="hgAlbZPct" style="min-width:68px;">100%</button><button class="hg-alb-zbtn" id="hgAlbZIn">＋</button><button class="hg-alb-zbtn" id="hgAlbZReset">适应</button><button class="hg-alb-zbtn" id="hgAlbLJumpBtn" style="background:#215d9e;border-color:#8bc6ff;font-weight:bold;">💬 定位到聊天</button>' +
      '</div></div>';
    document.getElementById("hgAlbLClose").addEventListener("click", closeLight);
    document.getElementById("hgAlbPrev").addEventListener("click", function() { stepLight(-1); });
    document.getElementById("hgAlbNext").addEventListener("click", function() { stepLight(1); });
    document.getElementById("hgAlbZIn").addEventListener("click", function() { setZoom(zoom * 1.25); });
    document.getElementById("hgAlbZOut").addEventListener("click", function() { setZoom(zoom / 1.25); });
    document.getElementById("hgAlbZReset").addEventListener("click", function() { setZoom(1); });
    document.getElementById("hgAlbZPct").addEventListener("click", function() { setZoom(1); });
    document.getElementById("hgAlbLJumpBtn").addEventListener("click", function() {
      var it = viewList[lightIdx];
      if (!it) return;
      closeAlbum();
      var hr = document.getElementById("hgRoot");
      if (hr && hr.style.display !== "none" && window.HGGame && window.HGGame.hideOverlayForChat) {
        window.HGGame.hideOverlayForChat();
      }
      var stem = it.match_stem || String(it.src || "").split("/").pop().split(".")[0];
      if (window.jumpToAlbumChat) window.jumpToAlbumChat(it.t, stem);
    });
    document.getElementById("hgAlbStage").addEventListener("wheel", function(e) {
      e.preventDefault();
      setZoom(zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
    }, { passive: false });
    updateLightImg();
  }

  function closeLight() {
    var l = document.getElementById("hgAlbLight");
    if (l) l.style.display = "none";
  }
  function stepLight(d) {
    if (!viewList.length) return;
    lightIdx = (lightIdx + d + viewList.length) % viewList.length;
    zoom = 1;
    updateLightImg();
  }
  function setZoom(z) {
    zoom = Math.max(0.4, Math.min(4.5, z));
    updateLightImg();
  }
  function updateLightImg() {
    var it = viewList[lightIdx];
    if (!it) return;
    var im = document.getElementById("hgAlbLImg");
    if (!im) return;
    im.src = it.src;
    im.style.transform = "scale(" + zoom.toFixed(3) + ")";
    var cnt = document.getElementById("hgAlbLCount");
    if (cnt) cnt.textContent = "第 " + it.week + " 周 · " + (lightIdx + 1) + " / " + viewList.length;
    var cap = document.getElementById("hgAlbLCap");
    if (cap) cap.textContent = (it.byD === 1 ? "来源：" + it.by : "Ema☆") + " ｜ " + it.date + " ｜ " + (it.caption || "");
    var pct = document.getElementById("hgAlbZPct");
    if (pct) pct.textContent = Math.round(zoom * 100) + "%";
  }

  document.addEventListener("keydown", function(e) {
    var l = document.getElementById("hgAlbLight");
    if (l && l.style.display !== "none") {
      if (e.key === "Escape") closeLight();
      else if (e.key === "ArrowLeft") stepLight(-1);
      else if (e.key === "ArrowRight") stepLight(1);
      return;
    }
    var ov = document.getElementById("hgAlbOverlay");
    if (ov && ov.style.display !== "none" && e.key === "Escape") closeAlbum();
  });

  function ensureDeskIcon() {
    if (document.getElementById("hgBonusDeskIcon")) return;
    var wrap = document.getElementById("deskIcons") || document.querySelector(".desk-icon");
    var parent = document.getElementById("deskIcons") || (wrap && wrap.parentNode);
    if (!parent) return;
    var d = document.createElement("div");
    d.className = "desk-icon";
    d.id = "hgBonusDeskIcon";
    d.innerHTML = '<div class="ic">🎁</div><div class="lbl">特典相册</div>';
    d.style.cursor = "pointer";
    d.addEventListener("click", function(e) {
      e.stopPropagation();
      parent.querySelectorAll(".desk-icon").forEach(function(x) { x.classList.remove("selected"); });
      d.classList.add("selected");
      window.HGBonus.open();
    });
    d.addEventListener("dblclick", function(e) {
      e.stopPropagation();
      window.HGBonus.open();
    });
    parent.appendChild(d);
  }

  window.HGBonus = {
    open: function(which) {
      if (which && albums()[which]) curTab = which;
      curWeekFilter = 0;
      if (!document.getElementById(STYLE_ID)) {
        var st = document.createElement("style");
        st.id = STYLE_ID; st.textContent = CSS;
        document.head.appendChild(st);
      }
      renderModal();
      var ov = document.getElementById("hgAlbOverlay");
      ov.style.display = "flex";
    },
    close: closeAlbum,
    dropsForWeek: dropsForWeek,
    isItemUnlocked: isItemUnlocked
  };

  // inject CSS early & place desktop icon once desktop exists
  var st = document.createElement("style");
  st.id = STYLE_ID; st.textContent = CSS;
  document.head.appendChild(st);
  var tries = 0;
  var iv = setInterval(function() {
    ensureDeskIcon();
    if (document.getElementById("hgBonusDeskIcon") || ++tries > 60) clearInterval(iv);
  }, 500);
})();
