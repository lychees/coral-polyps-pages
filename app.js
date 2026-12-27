(function() {
"use strict";

var RAW = window.CHAT_DATA || { self: { uin: "251815992", name: "我" }, conversations: [] };
var SELF = RAW.self || { uin: "251815992", name: "我" };
if (!SELF.name) SELF.name = "我";
var LS_SENT = "coralqq_sent_" + SELF.uin;

var store = {};
function isTouchLike() { return (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) || window.innerWidth <= 760; }
try { store = JSON.parse(localStorage.getItem(LS_SENT) || "{}"); } catch (e) {}

var convMap = {}, allConvs = [], byDate = {};

function dayStr(t) {
  var d = new Date(t * 1000), m = d.getMonth() + 1, da = d.getDate();
  return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (da < 10 ? "0" + da : da);
}
function rebuildDateIndex() {
  byDate = {};
  for (var i = 0; i < allConvs.length; i++) {
    var c = allConvs[i];
    for (var j = 0; j < c.msgs.length; j++) {
      var ds = dayStr(c.msgs[j].t);
      var b = byDate[ds] || (byDate[ds] = {});
      b[c.id] = (b[c.id] || 0) + 1;
    }
  }
}
function indexConvs() {
  convMap = {}; allConvs = [];
  var seen = {};
  for (var i = 0; i < RAW.conversations.length; i++) {
    var c = RAW.conversations[i];
    if (seen[c.id]) continue;
    seen[c.id] = true;
    if (typeof window.GAME_FILTER_CONV === "function") {
      c = window.GAME_FILTER_CONV(c);
      if (!c) continue;
    }
    c.msgs.sort(function(a, b) { return a.t - b.t; });
    allConvs.push(c); convMap[c.id] = c;
  }
  if (!window.GAME_FILTER_CONV) for (var cid in store) {
    if (!convMap[cid]) continue;
    var cc = convMap[cid];
    for (var k = 0; k < store[cid].length; k++) {
      var m = store[cid][k];
      var dup = cc.msgs.some(function(x) { return x.t === m.t && x.text === m.text && x.d === m.d; });
      if (!dup) cc.msgs.push(m);
    }
    cc.msgs.sort(function(a, b) { return a.t - b.t; });
  }
  rebuildDateIndex();
}
indexConvs();

function saveSent(cid, msg) {
  (store[cid] || (store[cid] = [])).push(msg);
  try { localStorage.setItem(LS_SENT, JSON.stringify(store)); } catch (e) {}
}
function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function pad2(x) { return x < 10 ? "0" + x : "" + x; }
function fmtDate(t) { var d = new Date(t * 1000); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function fmtHM(t) { var d = new Date(t * 1000); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds()); }
function fmtFull(t) { return fmtDate(t) + " " + fmtHM(t); }

function fakeIP(str) {
  var h = hashStr(str);
  var segs = [[61, 135], [119, 75], [202, 96], [218, 28], [114, 23]];
  var nets = ["北京 网通", "上海 电信", "广东 电信", "江苏 电信", "浙江 电信", "四川 网通", "湖北 电信"];
  var s = segs[h % 5];
  return nets[h % nets.length] + " " + s[0] + "." + (s[1] + (h % 80)) + "." + ((h >> 5) % 254 + 1) + "." + ((h >> 9) % 254 + 1);
}
function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

function avatarSVG(name, kind, offline) {
  var h = hashStr(String(name));
  var bg = ["#ffcf6b", "#9fd8ff", "#b5f0b0", "#ffc2d9", "#d9c2ff", "#ffe49c", "#a8f0ea"][h % 7];
  var face = offline ? "#c8c8c8" : "#ffe070";
  if (kind === "group") {
    return '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="' + bg + '"/>' +
      '<circle cx="14" cy="15" r="6" fill="#ffd970" stroke="#8a6a00" stroke-width="1"/><circle cx="26" cy="15" r="6" fill="#ffd970" stroke="#8a6a00" stroke-width="1"/>' +
      '<ellipse cx="20" cy="28" rx="11" ry="7" fill="#5aa9e6" stroke="#2a5f99" stroke-width="1"/></svg>';
  }
  return '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="' + bg + '"/>' +
    '<ellipse cx="20" cy="23" rx="12" ry="13" fill="#2c2c2c"/>' +
    '<ellipse cx="20" cy="25" rx="8" ry="9" fill="' + face + '"/>' +
    '<circle cx="15" cy="16" r="3.5" fill="#fff"/><circle cx="25" cy="16" r="3.5" fill="#fff"/>' +
    '<circle cx="15.5" cy="16" r="1.8" fill="#222"/><circle cx="24.5" cy="16" r="1.8" fill="#222"/>' +
    '<path d="M17 20 Q20 23 23 20 Z" fill="#f6a21e"/></svg>';
}

function avatarHTML(name, kind, offline, url) {
  var inner = avatarSVG(name, kind, offline);
  if (url) return '<span class="ava-stack">' + inner + '<img class="real-ava" src="' + esc(url) + '" onerror="this.style.display=none"></span>';
  return inner;
}
function openImageWindow(src) {
  var body = document.createElement("div");
  body.className = "img-view-wrap";
  body.innerHTML = '<img class="iv-img" src="' + esc(src) + '" draggable="false">' +
    '<div class="iv-bar">' +
      '<button class="xp-btn" data-z="in" title="放大">＋</button>' +
      '<button class="xp-btn" data-z="out" title="缩小">－</button>' +
      '<span class="iv-pct" title="点击恢复适应窗口">100%</span>' +
      '<button class="xp-btn" data-z="fit" title="适应窗口">适应窗口</button>' +
      '<button class="xp-btn" data-z="orig" title="原始大小">1:1</button>' +
      '<span class="iv-tip">滚轮缩放 · 拖动平移 · 双击还原</span>' +
    '</div>';
  var api = createWindow({ id: "img_" + hashStr(src), title: "查看图片（滚轮缩放 / 拖动平移）", icon: "IMG", width: 860, height: 660, x: 150, y: 40, body: body });

  var img = body.querySelector(".iv-img");
  var pctEl = body.querySelector(".iv-pct");
  var scale = 1, tx = 0, ty = 0, nw = 0, nh = 0, fitMode = true;

  function apply() {
    img.style.transform = "translate(" + tx.toFixed(1) + "px, " + ty.toFixed(1) + "px) scale(" + scale + ")";
    pctEl.textContent = Math.round(scale * 100) + "%";
  }
  function fitToWindow() {
    var vw = body.clientWidth || 800, vh = body.clientHeight - 40 || 600;
    if (!nw || !nh) return;
    scale = Math.min(vw / nw, vh / nh, 1) * 0.98;
    tx = (vw - nw * scale) / 2;
    ty = (vh - nh * scale) / 2 - 10;
    fitMode = true;
    apply();
  }
  function zoomAt(factor, px, py) {
    if (!nw) return;
    var ns = Math.max(0.05, Math.min(12, scale * factor));
    var ix = (px - tx) / scale, iy = (py - ty) / scale;
    scale = ns;
    tx = px - ix * scale;
    ty = py - iy * scale;
    fitMode = false;
    apply();
  }
  function initImgSize() {
    if (!img.naturalWidth) return;
    nw = img.naturalWidth; nh = img.naturalHeight;
    img.style.width = nw + "px"; img.style.height = nh + "px";
    fitToWindow();
  }
  img.addEventListener("load", initImgSize);
  if (img.complete && img.naturalWidth) initImgSize();

  body.addEventListener("wheel", function(e) {
    e.preventDefault();
    var r = body.getBoundingClientRect();
    var factor = e.deltaY < 0 ? 1.15 : (1 / 1.15);
    zoomAt(factor, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  var drag = null;
  body.addEventListener("mousedown", function(e) {
    if (e.target.closest(".iv-bar")) return;
    e.preventDefault();
    drag = { sx: e.clientX, sy: e.clientY, tx: tx, ty: ty };
    body.style.cursor = "grabbing";
  });
  document.addEventListener("mousemove", function(e) {
    if (!drag || !document.body.contains(body)) return;
    tx = drag.tx + (e.clientX - drag.sx);
    ty = drag.ty + (e.clientY - drag.sy);
    fitMode = false;
    apply();
  });
  document.addEventListener("mouseup", function() {
    if (drag) { drag = null; body.style.cursor = "grab"; }
  });
  img.addEventListener("dblclick", function(e) {
    e.preventDefault();
    if (!fitMode) fitToWindow();
    else { fitMode = false; var r = body.getBoundingClientRect(); zoomAt(1 / scale, r.width / 2, r.height / 2); }
  });
  body.querySelector(".iv-bar").addEventListener("click", function(e) {
    var b = e.target.closest("button"); if (!b) return;
    var act = b.getAttribute("data-z"), r = body.getBoundingClientRect();
    if (act === "in") zoomAt(1.2, r.width / 2, r.height / 2 - 20);
    else if (act === "out") zoomAt(1 / 1.2, r.width / 2, r.height / 2 - 20);
    else if (act === "fit") fitToWindow();
    else if (act === "orig") { scale = 1; tx = (r.width - nw) / 2; ty = (r.height - 40 - nh) / 2; fitMode = false; apply(); }
  });
  pctEl.addEventListener("click", fitToWindow);
  body._getScale = function() { return scale; };
}

var AC = null, soundOn = true;
function playQQSound() {
  if (!soundOn) return;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    [0, 0.16, 0.32].forEach(function(off, i) {
      var o = AC.createOscillator(), g = AC.createGain(), now = AC.currentTime + off;
      o.type = "sine";
      o.frequency.setValueAtTime(i === 2 ? 1040 : 1320, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      o.connect(g); g.connect(AC.destination);
      o.start(now); o.stop(now + 0.14);
    });
  } catch (e) {}
}

// ---------- Window Manager ----------
var zTop = 10, openWins = {}, taskBtns = {};
function createWindow(opt) {
  var id = opt.id;
  if (openWins[id]) {
    var ex = openWins[id];
    if (ex.minimized) toggleMinimize(id);
    focusWin(id);
    if (opt.onReopen) opt.onReopen(ex);
    return ex;
  }
  var w = document.createElement("div");
  w.className = "win active";
  w.id = "win_" + id;
  w.style.width = (opt.width || 640) + "px";
  w.style.height = (opt.height || 480) + "px";
  w.style.left = Math.max(4, Math.min(window.innerWidth - (opt.width || 640) - 4, opt.x != null ? opt.x : 120 + (Object.keys(openWins).length % 6) * 26)) + "px";
  w.style.top = Math.max(0, Math.min(window.innerHeight - 120, opt.y != null ? opt.y : 30 + (Object.keys(openWins).length % 6) * 24)) + "px";
  w.innerHTML =
    '<div class="win-title">' +
      '<span class="wt-icon">' + (opt.icon || "🐧") + '</span>' +
      '<span class="wt-text">' + esc(opt.title || "窗口") + '</span>' +
      '<div class="win-btns">' +
        (opt.noMin ? '' : '<div class="wbtn min" title="最小化">_</div>') +
        (opt.noMax ? '' : '<div class="wbtn max" title="最大化">□</div>') +
        '<div class="wbtn close" title="关闭">×</div>' +
      '</div>' +
    '</div>' +
    '<div class="win-body"></div>' +
    (opt.status ? '<div class="win-status">' + esc(opt.status) + '</div>' : '') +
    '<div class="win-grip"></div>';
  document.getElementById("windowsLayer").appendChild(w);
  var bodyWrap = w.querySelector(".win-body");
  bodyWrap.style.overflow = opt.overflow || "hidden";
  bodyWrap.appendChild(opt.body);

  var api = {
    id: id, el: w, minimized: false, maximized: false, onClose: opt.onClose || null,
    setTitle: function(t) {
      w.querySelector(".wt-text").textContent = t;
      if (taskBtns[id]) taskBtns[id].querySelector(".tb-text").textContent = t;
    },
    shake: function() { w.classList.remove("shake"); void w.offsetWidth; w.classList.add("shake"); },
    close: function() { closeWin(id); }
  };
  openWins[id] = api;
  w.addEventListener("mousedown", function() { focusWin(id); });

  var tb = document.createElement("div");
  tb.className = "task-btn active";
  tb.innerHTML = '<span>' + (opt.icon || "🐧") + '</span><span class="tb-text">' + esc(opt.title) + '</span>';
  tb.addEventListener("click", function() {
    if (openWins[id].minimized) toggleMinimize(id);
    else if (isActive(id)) toggleMinimize(id);
    else focusWin(id);
  });
  document.getElementById("taskBtns").appendChild(tb);
  taskBtns[id] = tb;

  w.querySelector(".close").addEventListener("click", function(e) { e.stopPropagation(); closeWin(id); });
  var minB = w.querySelector(".min"), maxB = w.querySelector(".max");
  if (minB) minB.addEventListener("click", function(e) { e.stopPropagation(); toggleMinimize(id); });
  if (maxB) maxB.addEventListener("click", function(e) { e.stopPropagation(); toggleMaximize(id); });
  w.querySelector(".win-title").addEventListener("dblclick", function() { if (opt.noMax) return; toggleMaximize(id); });

  var titleEl = w.querySelector(".win-title");
  titleEl.addEventListener("mousedown", function(e) {
    if (e.target.classList.contains("wbtn") || api.maximized) return;
    var sx = e.clientX, sy = e.clientY, ox = w.offsetLeft, oy = w.offsetTop;
    function mv(ev) {
      var nx = Math.max(-w.offsetWidth + 120, Math.min(window.innerWidth - 120, ox + ev.clientX - sx));
      var ny = Math.max(0, Math.min(window.innerHeight - 70, oy + ev.clientY - sy));
      w.style.left = nx + "px"; w.style.top = ny + "px";
    }
    function up() { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); }
    document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
  });
  var grip = w.querySelector(".win-grip");
  grip.addEventListener("mousedown", function(e) {
    e.stopPropagation();
    var sx = e.clientX, sy = e.clientY, ow = w.offsetWidth, oh = w.offsetHeight;
    function mv(ev) {
      w.style.width = Math.max(360, ow + ev.clientX - sx) + "px";
      w.style.height = Math.max(280, oh + ev.clientY - sy) + "px";
    }
    function up() { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); }
    document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up);
  });
  function toggleMaximize(id2) {
    var a = openWins[id2], el = a.el;
    if (!a.maximized) {
      a._prev = { l: el.style.left, t: el.style.top, w: el.style.width, h: el.style.height };
      el.style.left = "0px"; el.style.top = "0px";
      el.style.width = window.innerWidth + "px";
      el.style.height = (window.innerHeight - 40) + "px";
      a.maximized = true;
    } else {
      el.style.left = a._prev.l; el.style.top = a._prev.t;
      el.style.width = a._prev.w; el.style.height = a._prev.h;
      a.maximized = false;
    }
  }
  focusWin(id);
  return api;
}
function isActive(id) { return openWins[id] && openWins[id].el.classList.contains("active") && !openWins[id].minimized; }
function focusWin(id) {
  var a = openWins[id];
  if (!a) return;
  Object.keys(openWins).forEach(function(k) { openWins[k].el.classList.remove("active"); openWins[k].el.classList.add("inactive"); });
  Object.keys(taskBtns).forEach(function(k) { taskBtns[k].classList.remove("active"); });
  a.el.classList.add("active"); a.el.classList.remove("inactive");
  if (taskBtns[id]) taskBtns[id].classList.add("active");
  a.el.style.zIndex = ++zTop;
}
function closeWin(id) {
  var a = openWins[id];
  if (!a) return;
  if (a.onClose) a.onClose();
  a.el.parentNode.removeChild(a.el);
  if (taskBtns[id]) { taskBtns[id].parentNode.removeChild(taskBtns[id]); delete taskBtns[id]; }
  delete openWins[id];
}
function toggleMinimize(id) {
  var a = openWins[id];
  a.minimized = !a.minimized;
  a.el.style.display = a.minimized ? "none" : "flex";
  if (taskBtns[id]) taskBtns[id].classList.toggle("active", !a.minimized);
  if (!a.minimized) focusWin(id);
}

// ---------- QQ Main Panel ----------
var qqState = { tab: "friends", filter: "", selId: null, status: "online", signature: localStorage.getItem("coralqq_sign") || "今天也是珊瑚虫的一天~" };
function onlineFor(c) { return c.kind === "group" ? true : (hashStr(c.id) % 10) < 8; }

function treeItemHTML(c) {
  var on = onlineFor(c);
  return '<div class="tree-item' + (on ? "" : " offline") + (qqState.selId === c.id ? " sel" : "") + '" data-cid="' + esc(c.id) + '" title="' + esc(c.title) + '">' +
    '<span class="ti-ava">' + avatarHTML(c.title, c.kind, !on, c.avatar) + '</span>' +
    '<span class="ti-name">' + esc(c.title) + '</span>' +
    (c.kind === "group" ? '<span class="ti-tag">[' + c.msgs.length + ']</span>' : '') + '</div>';
}
function contactTreeHTML() {
  if (qqState.tab === "recent") {
    var rec = allConvs.filter(function(c) { return c.msgs.length && c.title.toLowerCase().indexOf(qqState.filter.toLowerCase()) >= 0; });
    rec.sort(function(a, b) { return b.msgs[b.msgs.length - 1].t - a.msgs[a.msgs.length - 1].t; });
    var out = '<div class="tree-group" data-g="recent">' + (qqState._rc ? "▶" : "▼") + " 最近联系人 (" + rec.length + ')</div>';
    if (!qqState._rc) rec.slice(0, 150).forEach(function(c) { out += treeItemHTML(c); });
    return out;
  }
  var kind = qqState.tab === "groups" ? "group" : "friend";
  var list = allConvs.filter(function(c) { return c.kind === kind && c.title.toLowerCase().indexOf(qqState.filter.toLowerCase()) >= 0; });
  list.sort(function(a, b) {
    var oa = onlineFor(a) ? 0 : 1, ob = onlineFor(b) ? 0 : 1;
    return oa !== ob ? oa - ob : b.msgs.length - a.msgs.length;
  });
  var collapsed = qqState["col_" + kind] && !qqState.filter;
  var label = kind === "group" ? "群聊列表" : "我的好友";
  var html = '<div class="tree-group" data-g="' + kind + '">' + (collapsed ? "▶" : "▼") + " " + label + "(" + list.length + ")</div>";
  if (!collapsed) list.forEach(function(c) { html += treeItemHTML(c); });
  return html;
}

function openQQMain() {
  var body = document.createElement("div");
  body.className = "qq-main";
  body.innerHTML =
    '<div class="qq-top">' +
      '<div class="qq-top-row">' +
        '<div class="qq-ava" id="selfAva"></div>' +
        '<div class="qq-self-info">' +
          '<div class="qq-self-name" id="selfNameLine"></div>' +
          '<div class="qq-status">' +
            '<select id="statusSel">' +
              '<option value="online">我在线上</option><option value="away">Q我吧/离开</option>' +
              '<option value="busy">忙碌</option><option value="invisible">隐身</option>' +
            '</select>' +
            '<span style="font-size:11px;color:#0b3d75;">Q: ' + esc(SELF.uin) + '</span>' +
          '</div>' +
          '<div class="qq-weather">☀ 晴 26℃ / 18℃</div>' +
        '</div>' +
      '</div>' +
      '<div class="qq-sign"><input id="signInput" title="修改个性签名（失焦保存）" maxlength="60"></div>' +
    '</div>' +
    '<div class="qq-toolbar">' +
      '<button id="qqBtnSearch">查找消息</button>' +
      '<button id="qqBtnCal">日历索引</button>' +
      '<button id="qqBtnImport">导入记录</button>' +
      '<button id="qqBtnSound">声音:开</button>' +
      '<input type="file" id="importFile" accept=".json" style="display:none">' +
    '</div>' +
    '<div class="qq-tabs">' +
      '<div class="qq-tab active" data-t="friends">好友</div>' +
      '<div class="qq-tab" data-t="groups">群</div>' +
      '<div class="qq-tab" data-t="recent">最近</div>' +
    '</div>' +
    '<div class="qq-filter"><input type="text" placeholder="输入昵称或群号筛选..."></div>' +
    '<div class="qq-tree" id="qqTree"></div>' +
    '<div class="qq-bottom"><span class="coral-logo">珊瑚虫 QQ</span><span id="ipNote">显IP已开启</span></div>';

  var api = createWindow({
    id: "qq", title: "珊瑚虫QQ - " + SELF.name + "(" + SELF.uin + ")", icon: "🐧",
    width: 320, height: 650, x: window.innerWidth - 360, y: 24, body: body
  });

  function refreshTop() {
    body.querySelector("#selfAva").innerHTML = avatarHTML(SELF.name, "self", qqState.status === "invisible", SELF.avatar);
    var label = { online: "我在线上", away: "Q我吧", busy: "忙碌", invisible: "隐身（珊瑚虫可探知）" }[qqState.status];
    body.querySelector("#selfNameLine").textContent = SELF.name + " (" + label + ")";
  }
  refreshTop();
  body.querySelector("#signInput").value = qqState.signature;
  body.querySelector("#signInput").addEventListener("change", function() {
    qqState.signature = this.value;
    localStorage.setItem("coralqq_sign", this.value);
  });
  body.querySelector("#statusSel").addEventListener("change", function() {
    qqState.status = this.value; refreshTop();
  });
  function refreshTree() { body.querySelector("#qqTree").innerHTML = contactTreeHTML(); }
  refreshTree();
  api.refreshTree = refreshTree;

  body.querySelectorAll(".qq-tab").forEach(function(t) {
    t.addEventListener("click", function() {
      body.querySelectorAll(".qq-tab").forEach(function(x) { x.classList.remove("active"); });
      t.classList.add("active"); qqState.tab = t.dataset.t; refreshTree();
    });
  });
  body.querySelector(".qq-filter input").addEventListener("input", function() { qqState.filter = this.value; refreshTree(); });
  body.querySelector("#qqTree").addEventListener("click", function(e) {
    var grp = e.target.closest(".tree-group");
    if (grp) {
      var g = grp.dataset.g;
      if (g === "recent") qqState._rc = !qqState._rc; else qqState["col_" + g] = !qqState["col_" + g];
      refreshTree(); return;
    }
    var item = e.target.closest(".tree-item");
    if (item) {
      qqState.selId = item.dataset.cid;
      body.querySelectorAll(".tree-item").forEach(function(x) { x.classList.remove("sel"); });
      item.classList.add("sel");
      if (isTouchLike()) openChat(item.dataset.cid);
    }
  });
  body.querySelector("#qqTree").addEventListener("dblclick", function(e) {
    var item = e.target.closest(".tree-item");
    if (item) openChat(item.dataset.cid);
  });
  body.querySelector("#qqBtnSearch").addEventListener("click", function() { openSearch(); });
  body.querySelector("#qqBtnCal").addEventListener("click", function() { openCalendar(); });
  body.querySelector("#qqBtnSound").addEventListener("click", function() {
    soundOn = !soundOn; this.textContent = soundOn ? "声音:开" : "声音:关";
  });
  body.querySelector("#qqBtnImport").addEventListener("click", function() { body.querySelector("#importFile").click(); });
  body.querySelector("#importFile").addEventListener("change", function() {
    var f = this.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function() {
      try {
        var d = JSON.parse(r.result);
        if (!d.conversations) throw new Error("缺少 conversations 字段");
        RAW.conversations = d.conversations;
        store = {}; localStorage.removeItem(LS_SENT);
        indexConvs(); refreshTree();
        alert("已导入 " + d.conversations.length + " 个会话！点「日历」可按日期查看全部记录。");
      } catch (err) { alert("导入失败: " + err.message); }
    };
    r.readAsText(f);
  });
  return api;
}

// ---------- Chat Window ----------
var EMOJIS = ["😀","😁","😂","😃","😄","😅","😆","😉","😊","😋","😎","😍","😘","😜","😝","😛","😳","😒","😓","😔","😕","😖","😞","😟","😤","😢","😭","😰","😱","😲","😵","😡","😠","😷","🤒","🤕","🤢","🤧","🙁","☹","🙄","😏","🤔","😐","😑","😶","😯","🙃","😸","😹","😻","🙈","🙉","🙊","💩","👍","👎","👏","🙌","🤝","🙏","💪","❤","💔","💯","✨"];
var chatStates = {}; // cid -> {api, from, to, showIp, autoReply, color, size, pendingReply}

function renderTextWithEmoji(t) {
  var s = esc(t);
  var ec = (window.CHAT_DATA && window.CHAT_DATA.emojiCodes) || {};
  var keys = Object.keys(ec);
  if (!keys.length) return s;
  keys.sort(function(a, b) { return b.length - a.length; });
  var pat = keys.map(function(k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|");
  var re = new RegExp(pat, "g");
  return s.replace(re, function(m) {
    var u = ec[m];
    return u ? '<img class="qq-sys-emo" src="' + esc(u) + '" title="' + esc(m) + '" alt="' + esc(m) + '">' : m;
  });
}

function safeBiliUrl(u) {
  if (!u || typeof u !== "string") return null;
  u = u.trim();
  return (u.indexOf("https://www.bilibili.com/") === 0 || u.indexOf("https://b23.tv/") === 0) ? u : null;
}
function getMsgBiliUrl(m) {
  var u = safeBiliUrl(m.biliUrl);
  if (u) return u;
  var t = m.text || "";
  var mB23 = t.match(/b23\.tv\/([A-Za-z0-9]{5,12})/);
  if (mB23) return "https://b23.tv/" + mB23[1];
  var mBV = t.match(/BV[0-9A-Za-z]{10}/);
  if (mBV && (t.indexOf("bilibili") >= 0 || t.indexOf("小程序") >= 0)) {
    return "https://www.bilibili.com/video/" + mBV[0];
  }
  return null;
}
function placeholderBubbleHtml(m, i, opts) {
  var kindLabel = { gap: "覆盖空洞待补", failed_forward: "失败合并卡待补", expired_file: "过期文件留档" }[m.placeholderKind] || "待补占位";
  var imgsHtml = m.imgs && m.imgs.length ? '<div class="cc-imgs">' + m.imgs.map(function(p) {
    return '<img onload="if(this.naturalWidth>0){this.style.display=\'\';}" onerror="this.style.display=\'none\';" data-img="' + esc(p) + '" loading="lazy" src="' + esc(p) + '" title="点击查看大图（滚轮缩放）">';
  }).join('') + '</div>' : '';
  return '<div class="cc-msg cc-placeholder' + (opts.flashTs === m.t && opts.flashIdx === i ? " flash" : "") + '" data-idx="' + i + '" data-ph-key="' + esc(m.placeholderKey || "") + '">' +
    '<div class="cc-ph-head"><span class="cc-ph-tag">' + kindLabel + '</span><span>占位标记（非聊天原话） · ' + fmtFull(m.t) + '</span></div>' +
    '<div class="cc-ph-text">' + esc(m.text || "") + '</div>' + imgsHtml + '</div>';
}

function buildMsgsHtml(c, from, to, st, opts) {
  opts = opts || {};
  var html = "", lastDay = null;
  for (var i = from; i < to; i++) {
    var m = c.msgs[i];
    var ds = fmtDate(m.t);
    if (ds !== lastDay) {
      html += '<div class="cc-date-banner"><span>—— ' + ds + ' ——</span></div>';
      lastDay = ds;
    }
    if (m.placeholder) {
      html += placeholderBubbleHtml(m, i, opts);
      continue;
    }
    if (m.sys) {
      html += '<div style="text-align:center;color:#888;font-size:11px;padding:3px;">' + esc(m.text) + '</div>';
      continue;
    }
    if (m.tip && !(m.text || (m.imgs && m.imgs.length))) {
      html += '<div class="cc-sys-tip" style="text-align:center;color:#888;font-size:11px;padding:3px 0;">' + esc(m.tip) + '</div>';
      continue;
    }
    var isMe = m.d === 1;
    var colorStyle = (m.c && isMe) ? ' style="color:' + m.c + ';font-size:' + (m.sz || 12) + 'px"' : '';
    var isStickerTag = (m.text || "").trim() === "[动画表情]" && m.imgs && m.imgs.length;
    var tipHtml = m.tip ? '<div style="text-align:center;color:#888;font-size:11px;padding:2px 0;">── ' + esc(m.tip) + ' ──</div>' : '';
    var quotesHtml = "";
    if (m.quotes && m.quotes.length) {
      quotesHtml = m.quotes.map(function(q) {
        var qtxt = q.text ? '<div class="cc-quote-txt">' + renderTextWithEmoji(q.text) + '</div>' : '';
        var qimgs = (q.imgs && q.imgs.length) ? '<div class="cc-quote-imgs">' + q.imgs.map(function(p) {
          return '<img src="' + esc(p) + '" data-img="' + esc(p) + '" loading="lazy" alt="" title="点击查看图片">';
        }).join('') + '</div>' : '';
        return '<div class="cc-quote">' + qtxt + qimgs + '</div>';
      }).join('');
    }
    var textHtml = (m.text ? '<div class="cc-text' + (isStickerTag ? " sticker-ph" : "") + '"' + colorStyle + '>' + renderTextWithEmoji(m.text) + '</div>' : '') + tipHtml;
    var biliUrl = getMsgBiliUrl(m);
    var biliHtml = biliUrl ? '<div class="cc-bili-bar"><a class="cc-bili-url" href="' + esc(biliUrl) + '" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" title="在新标签页打开 B 站视频">▶ B站视频链接 ↗</a><span class="cc-bili-href">' + esc(biliUrl) + '</span></div>' : '';
    var imgHtml = m.imgs && m.imgs.length ? '<div class="cc-imgs">' + m.imgs.map(function(p) {
      var rel = isStickerTag
        ? ' onload="if(this.naturalWidth>0){var box=this.closest(\'.cc-msg\');if(box){var t=box.querySelector(\'.sticker-ph\');if(t)t.style.display=\'none\';}}"'
        : ' onload="if(this.naturalWidth>0){this.style.display=\'\';}"';
      return '<img' + rel + ' onerror="this.style.display=\'none\';var box=this.closest(\'.cc-msg\');if(box){var t=box.querySelector(\'.sticker-ph\');if(t)t.style.display=\'\';}" data-img="' + esc(p) + '" loading="lazy" src="' + esc(p) + '">';
    }).join('') + '</div>' : '';
    html += '<div class="cc-msg' + (opts.flashTs === m.t && opts.flashIdx === i ? " flash" : "") + '" data-idx="' + i + '">' +
      '<div class="cc-meta"><span class="' + (isMe ? "nm-me" : "nm-other") + '">' + esc(m.f || (isMe ? SELF.name : c.title)) + '</span>' +
      (st.showIp && !isMe ? '<span class="cc-ip">[' + esc(fakeIP(m.f || c.title)) + ']</span>' : '') +
      '<span class="tm">' + fmtHM(m.t) + '</span></div>' +
      quotesHtml + textHtml + biliHtml + imgHtml + '</div>';
  }
  return html;
}

function loadMoreBarHtml(c, st) {
  var s = '<div class="cc-load-more">';
  if (st.from > 0) s += '<a data-act="earlier">↑ 加载更早的消息（前面还有 ' + st.from + ' 条，每次加载 200 条）</a>';
  else s += '<span style="color:#999;font-size:11px;">—— 已到达本机记录开头（共 ' + c.msgs.length + ' 条） ——</span>';
  if (st.to < c.msgs.length) s += ' <a data-act="bottom" style="margin-left:12px;">↓ 回到最新</a>';
  s += '</div>';
  return s;
}

function hideLoadedStickerLabels(root) {
  if (!root) return;
  var imgs = root.querySelectorAll('.cc-imgs img');
  for (var i = 0; i < imgs.length; i++) {
    var im = imgs[i];
    if (im.complete && im.naturalWidth > 0) {
      var box = im.closest('.cc-msg');
      if (box) {
        var t = box.querySelector('.sticker-ph');
        if (t) t.style.display = 'none';
      }
    }
  }
}

function renderChatMessages(cid, opts) {
  opts = opts || {};
  var c = convMap[cid]; if (!c) return;
  var st = chatStates[cid]; if (!st) return;
  var area = st.body.querySelector(".cc-msg-area");
  if (!area) return;
  var oldTop = area.scrollTop, oldH = area.scrollHeight;
  st.from = Math.max(0, st.from);
  st.to = Math.min(c.msgs.length, st.to);
  if (st.to - st.from > 3000) st.from = st.to - 3000;

  var html = loadMoreBarHtml(c, st) + buildMsgsHtml(c, st.from, st.to, st, opts);
  if (c.msgs.length === 0) {
    html = '<div style="margin-top:60px;text-align:center;color:#666;line-height:2;">' +
      '<div style="font-size:14px;color:#0066cc;font-weight:bold;">与 ' + esc(c.title) + ' 的本地消息记录为空</div>' +
      '电脑版 nt_msg.db 里目前只有她的会话条目，没有消息正文。<br>' +
      '在手机 QQ「设置 → 通用 → 聊天记录设置 → 迁移聊天记录到电脑」<br>只选择她（3225326988）迁移过来后，运行 <b>export_peer.py</b><br>重新同步，这里就会显示你们真实的聊天记录。</div>';
  }
  area.innerHTML = html;
  hideLoadedStickerLabels(area);
  if (opts.toBottom) area.scrollTop = area.scrollHeight;
  else if (opts.keepPos) area.scrollTop = oldTop + (area.scrollHeight - oldH);
}

function loadEarlierMessages(cid, st) {
  var c = convMap[cid]; if (!c || st.from <= 0) return;
  var area = st.body.querySelector(".cc-msg-area"); if (!area) return;
  var newFrom = Math.max(0, st.from - 200);
  var oldFrom = st.from;

  if (st.to - newFrom > 3000) {
    st.from = newFrom;
    st.to = newFrom + 3000;
    renderChatMessages(cid, {});
    var el = area.querySelector('.cc-msg[data-idx="' + oldFrom + '"]');
    if (el) area.scrollTop = el.offsetTop - area.offsetTop - 40;
    return;
  }

  var oldH = area.scrollHeight, oldTop = area.scrollTop;
  var fragHost = document.createElement("div");
  fragHost.innerHTML = buildMsgsHtml(c, newFrom, oldFrom, st, {});
  var oldBar = area.querySelector(".cc-load-more");
  if (oldBar) area.removeChild(oldBar);
  var frag = document.createDocumentFragment();
  while (fragHost.firstChild) frag.appendChild(fragHost.firstChild);
  area.insertBefore(frag, area.firstChild);
  st.from = newFrom;
  area.insertAdjacentHTML("afterbegin", loadMoreBarHtml(c, st));
  hideLoadedStickerLabels(area);
  area.scrollTop = oldTop + (area.scrollHeight - oldH);
}

function openChat(cid, opts) {
  opts = opts || {};
  var c = convMap[cid]; if (!c) return;
  var wid = "chat_" + cid;
  if (openWins[wid]) {
    var ex = openWins[wid];
    if (ex.minimized) toggleMinimize(wid);
    focusWin(wid);
    if (opts.date) jumpChatDate(cid, opts.date);
    if (opts.msgT != null) jumpChatToT(cid, opts.msgT);
    return ex;
  }
  var cOn = onlineFor(c);
  var body = document.createElement("div");
  body.className = "cchat";
  var nowT = Math.floor(Date.now() / 1000);
  var range = { from: Math.max(0, c.msgs.length - 60), to: c.msgs.length };

  body.innerHTML =
    '<div class="cchat" style="height:100%">' +
    '<div class="cc-main">' +
      '<div class="cc-left">' +
        '<div class="cc-msg-area"></div>' +
      '</div>' +
      '<div class="cc-side">' +
        '<div class="ava-box">' + avatarHTML(c.title, c.kind, !cOn, c.avatar) + '</div>' +
        '<div style="font-weight:bold;color:#00408a;word-break:break-all;">' + esc(c.title) + '</div>' +
        '<div style="margin-top:4px;">' + (c.kind === "group" ? "群号: " : "QQ: ") + esc(cid.replace(/^(c2c_|grp_)/, "")) + '</div>' +
        '<div style="margin-top:4px;font-size:10px;color:#555;">' + esc(c.kind === "group" ? "群聊 (" + c.msgs.length + " 条)" : "IP: " + fakeIP(c.title)) + '</div>' +
        '<div style="margin-top:8px;font-size:11px;">' +
          '<label><input type="checkbox" id="ipToggle" checked> 显示IP(珊瑚虫)</label><br>' +
          '<label style="margin-top:4px;display:block;"><input type="checkbox" id="autoReplyCb" checked> 对方语录回复</label>' +
        '</div>' +
        '<div style="margin-top:10px;"><button class="xp-btn" style="font-size:11px;padding:2px 8px;" id="jumpLatest">回最新</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="cc-input-tools">' +
      '<button data-tool="emoji" title="插入表情" class="xp-btn" style="font-size:11px;padding:2px 7px;">😊 表情</button>' +
      '<button data-tool="font" title="切换字体颜色" class="xp-btn" style="font-size:11px;padding:2px 7px;">字体</button>' +
      '<button data-tool="shake" title="窗口抖动" class="xp-btn" style="font-size:11px;padding:2px 7px;">抖动</button>' +
      '<input type="date" class="xp-input" id="jumpDateIn" style="margin-left:4px;font-size:11px;padding:1px;" title="跳转到日期">' +
      '<button data-tool="godate" title="跳转到该日期" class="xp-btn" style="font-size:11px;padding:2px 6px;">跳转</button>' +
    '</div>' +
    '<textarea class="cc-input" id="msgInput" placeholder="在这里输入消息，Enter 发送 / Shift+Enter 换行..."></textarea>' +
    '<div class="cc-bottom">' +
      '<span style="color:#555;">珊瑚虫版 · Enter 发送</span>' +
      '<span><button class="xp-btn" id="btnCloseChat" style="margin-right:6px;">关闭</button>' +
      '<button class="xp-btn" id="btnSend" style="padding:3px 18px;font-weight:bold;background:linear-gradient(#fff,#cfe6ff);">发送</button></span>' +
    '</div>' +
    '<div class="cc-emoji-panel" style="display:none" id="emojiPanel"></div>' +
    '</div>';

  var st = {
    from: range.from, to: range.to, showIp: true, autoReply: true,
    color: "#000000", size: 12, cid: cid, body: body, replyTimer: null, typingEl: null
  };
  chatStates[cid] = st;

  var api = createWindow({
    id: wid, title: "与 " + c.title + " 交谈中 - 珊瑚虫QQ", icon: c.kind === "group" ? "👥" : "💬",
    width: 740, height: 540,
    x: Math.max(40, 180 + (Object.keys(openWins).length % 5) * 30),
    y: Math.max(20, 60 + (Object.keys(openWins).length % 5) * 26),
    body: body,
    onClose: function() { clearTimeout(st.replyTimer); delete chatStates[cid]; }
  });
  st.api = api;

  renderChatMessages(cid, { toBottom: true });
  var area = body.querySelector(".cc-msg-area");
  var scrollTick = false;
  area.addEventListener("scroll", function() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function() { scrollTick = false; hideLoadedStickerLabels(area); });
  }, { passive: true });

  // load earlier on click
  area.addEventListener("click", function(e) {
    var imgEl = e.target.getAttribute && e.target.getAttribute("data-img");
    if (imgEl) { openImageWindow(imgEl); return; }
    var actEl = e.target.closest ? e.target.closest("[data-act]") : null;
    if (actEl) {
      var act = actEl.getAttribute("data-act");
      if (act === "earlier") loadEarlierMessages(cid, st);
      else if (act === "bottom") {
        st.from = Math.max(0, c.msgs.length - 60);
        st.to = c.msgs.length;
        renderChatMessages(cid, { toBottom: true });
      }
    }
  });

  // emoji panel
  var ep = body.querySelector("#emojiPanel");
  ep.innerHTML = EMOJIS.map(function(e) { return '<span>' + e + '</span>'; }).join("");
  ep.addEventListener("click", function(e) {
    if (e.target.tagName === "SPAN") {
      var inp = body.querySelector("#msgInput");
      inp.value += e.target.textContent;
      inp.focus();
    }
  });

  body.querySelectorAll("[data-tool]").forEach(function(b) {
    b.addEventListener("click", function() {
      var t = b.getAttribute("data-tool");
      if (t === "emoji") ep.style.display = ep.style.display === "none" ? "block" : "none";
      else if (t === "font") {
        var colors = ["#000000", "#0055cc", "#cc0000", "#8800aa", "#008844", "#ff6600"];
        st.colorIdx = ((st.colorIdx || 0) + 1) % colors.length;
        st.color = colors[st.colorIdx];
        st.size = st.colorIdx % 2 ? 13 : 12;
        b.style.color = st.color;
        st.body.querySelector("#msgInput").style.color = st.color;
      } else if (t === "shake") {
        api.shake();
        var sysm = { id: "sys" + nowT, t: Math.floor(Date.now() / 1000), d: 1, f: SELF.name, sys: true, text: "你 向 " + (c.kind === "group" ? "群" : "对方") + " 发送了一个窗口抖动。(珊瑚虫特色)" };
        c.msgs.push(sysm);
        saveSent(cid, sysm);
        st.to = c.msgs.length;
        renderChatMessages(cid, { toBottom: true });
      } else if (t === "godate") {
        var dv = body.querySelector("#jumpDateIn").value;
        if (dv) jumpChatDate(cid, dv);
      }
    });
  });

  body.querySelector("#ipToggle").addEventListener("change", function() {
    st.showIp = this.checked; renderChatMessages(cid, {});
  });
  body.querySelector("#autoReplyCb").addEventListener("change", function() {
    st.autoReply = this.checked;
  });
  body.querySelector("#jumpLatest").addEventListener("click", function() {
    st.from = Math.max(0, c.msgs.length - 60); st.to = c.msgs.length;
    renderChatMessages(cid, { toBottom: true });
  });

  function sendMsg() {
    var inp = body.querySelector("#msgInput");
    var txt = inp.value.replace(/\s+$/, "");
    if (!txt.trim()) return;
    var t = Math.floor(Date.now() / 1000);
    var m = { id: "u" + t + Math.random(), t: t, d: 1, f: SELF.name, text: txt, c: st.color !== "#000000" ? st.color : undefined, sz: st.size };
    c.msgs.push(m);
    saveSent(cid, m);
    inp.value = "";
    ep.style.display = "none";
    st.from = Math.max(0, c.msgs.length - 60); st.to = c.msgs.length;
    renderChatMessages(cid, { toBottom: true });
    if (openWins["qq"] && openWins["qq"].refreshTree) openWins["qq"].refreshTree();

    // auto-reply from history
    if (st.autoReply && c.kind !== "system") {
      clearTimeout(st.replyTimer);
      st.replyTimer = setTimeout(function() {
        var pool = c.msgs.filter(function(x) { return !x.placeholder && x.d === 0 && x.text && x.text.length >= 2 && x.text.length < 60 && !x.text.startsWith("http"); });
        if (!pool.length) return;
        var pick = pool[hashStr(txt + String(Date.now())) % pool.length];
        var reply = { id: "r" + Date.now(), t: Math.floor(Date.now() / 1000), d: 0, f: pick.f || c.title, text: pick.text };
        c.msgs.push(reply);
        if (openWins[wid] && isActive(wid)) {
          st.from = Math.max(0, c.msgs.length - 60); st.to = c.msgs.length;
          renderChatMessages(cid, { toBottom: true });
        } else if (api) {
          api.setTitle("【新消息】" + c.title + " - 珊瑚虫QQ");
        }
        playQQSound();
        blinkTray();
      }, 900 + Math.random() * 1600);
    }
  }
  body.querySelector("#btnSend").addEventListener("click", sendMsg);
  body.querySelector("#btnCloseChat").addEventListener("click", function() { closeWin(wid); });
  body.querySelector("#msgInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  });

  if (opts.date) jumpChatDate(cid, opts.date);
  if (opts.msgT != null) jumpChatToT(cid, opts.msgT);
  return api;
}

function jumpChatDate(cid, dateStr) {
  var c = convMap[cid]; if (!c) return;
  var st = chatStates[cid]; if (!st) return;
  var i;
  for (i = 0; i < c.msgs.length; i++) {
    if (dayStr(c.msgs[i].t) >= dateStr) break;
  }
  if (i >= c.msgs.length) {
    // after last: show last messages of that day? show around last message
    st.from = Math.max(0, c.msgs.length - 80); st.to = c.msgs.length;
    renderChatMessages(cid, { toBottom: true });
    return;
  }
  var j = i;
  while (j < c.msgs.length && dayStr(c.msgs[j].t) === dayStr(c.msgs[i].t)) j++;
  st.from = Math.max(0, i - 2);
  st.to = Math.min(c.msgs.length, Math.max(j + 2, st.from + 60));
  var area = st.body.querySelector(".cc-msg-area");
  renderChatMessages(cid, {});
  // scroll to first message of the date
  var firstIdx = st.from;
  for (var k = st.from; k < st.to; k++) if (dayStr(c.msgs[k].t) >= dateStr) { firstIdx = k; break; }
  var el = area.querySelector('.cc-msg[data-idx="' + firstIdx + '"]');
  if (el) { area.scrollTop = el.offsetTop - area.offsetTop - 50; el.classList.add("flash"); }
}

function jumpChatToT(cid, ts) {
  var c = convMap[cid]; if (!c) return;
  var st = chatStates[cid]; if (!st) return;
  var idx = -1;
  for (var i = 0; i < c.msgs.length; i++) if (c.msgs[i].t >= ts) { idx = i; break; }
  if (idx < 0) idx = c.msgs.length - 1;
  st.from = Math.max(0, idx - 40); st.to = Math.min(c.msgs.length, idx + 80);
  renderChatMessages(cid, {});
  var area = st.body.querySelector(".cc-msg-area");
  var el = area.querySelector('.cc-msg[data-idx="' + idx + '"]');
  if (el) { area.scrollTop = el.offsetTop - area.offsetTop - 80; el.classList.add("flash"); setTimeout(function() { el.classList.remove("flash"); }, 3000); }
}

// tray blink
var blinkInt = null;
function blinkTray() {
  var tq = document.getElementById("trayQQ");
  if (blinkInt) return;
  var on = false;
  blinkInt = setInterval(function() {
    on = !on;
    tq.style.opacity = on ? "0.25" : "1";
  }, 400);
  setTimeout(function() {
    clearInterval(blinkInt); blinkInt = null; tq.style.opacity = "1";
  }, 6000);
}
document.getElementById("trayQQ").addEventListener("click", function() { openQQMain(); });

// ---------- Calendar Index ----------
var calState = { ym: null, selected: null };
function openCalendar() {
  var body = document.createElement("div");
  body.className = "cal-wrap";
  body.innerHTML =
    '<div class="cal-head">' +
      '<button class="xp-btn" id="calPrev">◀ 上月</button>' +
      '<input type="month" class="xp-input" id="calMonthPick">' +
      '<button class="xp-btn" id="calNext">下月 ▶</button>' +
      '<button class="xp-btn" id="calLatest">跳到最新</button>' +
      '<span id="calSpanInfo" style="margin-left:8px;color:#234;font-size:11px;"></span>' +
    '</div>' +
    '<div class="cal-body">' +
      '<div class="cal-left"><div id="calTitle" style="font-weight:bold;color:#003c7e;font-size:13px;text-align:center;"></div><div class="cal-grid" id="calGrid"></div></div>' +
      '<div class="cal-right" id="calDetail"><div style="color:#777;margin-top:20px;text-align:center;">在左侧点击蓝色日期，查看当天的聊天记录<br>蓝色越深表示当天消息越多</div></div>' +
    '</div>';

  createWindow({
    id: "calendar", title: "聊天记录日历索引 - 珊瑚虫QQ", icon: "📅",
    width: 900, height: 560, x: 100, y: 60, body: body
  });

  var days = Object.keys(byDate).sort();
  if (days.length) {
    body.querySelector("#calSpanInfo").textContent = "范围: " + days[0] + " ~ " + days[days.length - 1] + "（活跃 " + days.length + " 天）";
  }
  if (!calState.ym) {
    var latest = days.length ? days[days.length - 1] : dayStr(Math.floor(Date.now() / 1000));
    calState.ym = latest.slice(0, 7);
    if (!calState.selected) calState.selected = latest;
  }

  function renderGrid() {
    body.querySelector("#calMonthPick").value = calState.ym;
    var parts = calState.ym.split("-"), y = +parts[0], m = +parts[1];
    body.querySelector("#calTitle").textContent = y + " 年 " + m + " 月";
    var first = new Date(y, m - 1, 1);
    var startDow = (first.getDay() + 6) % 7; // Monday first
    var dim = new Date(y, m, 0).getDate();
    var html = "";
    ["一", "二", "三", "四", "五", "六", "日"].forEach(function(d) { html += '<div class="cal-dow">' + d + '</div>'; });
    for (var b = 0; b < startDow; b++) html += '<div class="cal-day empty"></div>';
    var maxCnt = 1;
    for (var d = 1; d <= dim; d++) {
      var ds = y + "-" + pad2(m) + "-" + pad2(d);
      var cnt = 0;
      if (byDate[ds]) for (var k in byDate[ds]) cnt += byDate[ds][k];
      if (cnt > maxCnt) maxCnt = cnt;
    }
    for (var d = 1; d <= dim; d++) {
      var ds = y + "-" + pad2(m) + "-" + pad2(d);
      var cnt = 0;
      if (byDate[ds]) for (var k in byDate[ds]) cnt += byDate[ds][k];
      var cls = "cal-day" + (cnt ? " has-msg" : "") + (calState.selected === ds ? " sel" : "");
      var bgStyle = "";
      if (cnt && !(calState.selected === ds)) {
        var alpha = 0.18 + 0.72 * Math.sqrt(cnt / maxCnt);
        bgStyle = ' style="background:rgba(43,125,233,' + alpha.toFixed(2) + ');color:' + (alpha > 0.55 ? "#fff" : "#003c7e") + '"';
      }
      html += '<div class="' + cls + '"' + bgStyle + ' data-day="' + ds + '">' + d + (cnt ? '<span class="cnt">' + cnt + '条</span>' : "") + '</div>';
    }
    body.querySelector("#calGrid").innerHTML = html;
    renderDayDetail();
  }

  function renderDayDetail() {
    var ds = calState.selected, box = body.querySelector("#calDetail");
    if (!ds) { box.innerHTML = '<div style="color:#777;margin-top:20px;text-align:center;">点击一个有消息的日期查看详情</div>'; return; }
    var map = byDate[ds];
    if (!map) { box.innerHTML = '<div class="cal-day-head">' + ds + '</div><div style="color:#888;">这一天没有聊天记录。</div>'; return; }
    var list = Object.keys(map).map(function(cid) {
      var c = convMap[cid];
      if (!c) return null;
      var dmsgs = c.msgs.filter(function(m) { return dayStr(m.t) === ds && !m.sys && !m.placeholder; });
      return { c: c, cnt: map[cid], first: dmsgs[0], last: dmsgs[dmsgs.length - 1] };
    }).filter(Boolean).sort(function(a, b) { return b.cnt - a.cnt; });
    var tot = 0; list.forEach(function(x) { tot += x.cnt; });
    var html = '<div class="cal-day-head">' + ds + ' · 共 ' + tot + ' 条消息，涉及 ' + list.length + ' 个会话</div>';
    list.forEach(function(x) {
      var sample = (x.first ? x.first.text : "").replace(/\s+/g, " ").slice(0, 70);
      html += '<div class="cal-conv-item" data-cid="' + esc(x.c.id) + '">' +
        '<div class="ci-top"><span>' + (x.c.kind === "group" ? "👥 " : "👤 ") + esc(x.c.title) + '</span><span>' + x.cnt + ' 条</span></div>' +
        '<div class="ci-sample">' + (x.first ? fmtHM(x.first.t) : "") + " ~ " + (x.last ? fmtHM(x.last.t) : "") + " ｜ " + esc(sample) + '</div>' +
        '</div>';
    });
    box.innerHTML = html;
  }

  body.querySelector("#calGrid").addEventListener("click", function(e) {
    var cell = e.target.closest(".cal-day");
    if (cell && cell.dataset.day) {
      calState.selected = cell.dataset.day;
      renderGrid();
    }
  });
  body.querySelector("#calDetail").addEventListener("click", function(e) {
    var it = e.target.closest(".cal-conv-item");
    if (it && calState.selected) openChat(it.dataset.cid, { date: calState.selected });
  });
  function shiftMonth(delta) {
    var p = calState.ym.split("-"), y = +p[0], m = +p[1] + delta;
    while (m < 1) { m += 12; y--; }
    while (m > 12) { m -= 12; y++; }
    calState.ym = y + "-" + pad2(m);
    renderGrid();
  }
  body.querySelector("#calPrev").addEventListener("click", function() { shiftMonth(-1); });
  body.querySelector("#calNext").addEventListener("click", function() { shiftMonth(1); });
  body.querySelector("#calMonthPick").addEventListener("change", function() {
    if (this.value) { calState.ym = this.value; renderGrid(); }
  });
  body.querySelector("#calLatest").addEventListener("click", function() {
    var days2 = Object.keys(byDate).sort();
    if (!days2.length) return;
    calState.ym = days2[days2.length - 1].slice(0, 7);
    calState.selected = days2[days2.length - 1];
    renderGrid();
  });
  renderGrid();
}

// ---------- Search ----------
function openSearch(presetKw) {
  var body = document.createElement("div");
  body.className = "search-wrap";
  body.innerHTML =
    '<div class="search-bar">' +
      '<input type="text" class="xp-input" id="srchInput" style="flex:1;padding:3px 6px;" placeholder="输入关键词，搜索全部聊天内容...">' +
      '<select class="xp-input" id="srchKind"><option value="all">全部会话</option><option value="friend">仅私聊</option><option value="group">仅群聊</option></select>' +
      '<button class="xp-btn" id="srchGo" style="padding:3px 14px;">搜索</button>' +
    '</div>' +
    '<div id="srchStat" style="font-size:11px;color:#333;margin-bottom:4px;"></div>' +
    '<div class="search-res" id="srchRes"></div>';

  createWindow({
    id: "search", title: "查找聊天记录 - 珊瑚虫QQ", icon: "🔍",
    width: 760, height: 540, x: 120, y: 80, body: body
  });

  function run() {
    var kw = body.querySelector("#srchInput").value.trim();
    var kind = body.querySelector("#srchKind").value;
    var res = [], total = 0;
    if (kw) {
      var kwl = kw.toLowerCase();
      outer:
      for (var i = 0; i < allConvs.length; i++) {
        var c = allConvs[i];
        if (kind !== "all" && c.kind !== kind) continue;
        for (var j = c.msgs.length - 1; j >= 0; j--) {
          var m = c.msgs[j];
          if (!m.sys && !m.placeholder && ((m.text && m.text.toLowerCase().indexOf(kwl) >= 0) || (kw === "[图片]" && m.imgs && m.imgs.length))) {
            total++;
            if (res.length < 300) res.push({ c: c, m: m });
            if (total >= 5000) break outer;
          }
        }
      }
    }
    body.querySelector("#srchStat").textContent = kw ? "共找到 " + total + " 条包含「" + kw + "」的消息（最多显示 300 条，点击结果跳转）" : "输入关键词开始搜索";
    var html = "";
    var kwRe = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    res.forEach(function(r) {
      var txt0 = r.m.text || (r.m.imgs && r.m.imgs.length ? "[图片]" : ""); var snippet = txt0.length > 120 ? txt0.slice(0, 120) + "…" : txt0;
      html += '<div class="sr-item" data-cid="' + esc(r.c.id) + '" data-t="' + r.m.t + '">' +
        '<div class="sr-meta">[' + esc(r.c.title) + '] ' + esc(r.m.f || "") + ' · ' + fmtFull(r.m.t) + '</div>' +
        '<div class="sr-text">' + esc(snippet).replace(kwRe, function(m0) { return "<mark>" + m0 + "</mark>"; }) + '</div></div>';
    });
    body.querySelector("#srchRes").innerHTML = html || '<div style="padding:16px;color:#888;text-align:center;">' + (kw ? "没有找到匹配内容" : "试试搜索你在乎的词句 😊") + '</div>';
  }
  body.querySelector("#srchGo").addEventListener("click", run);
  body.querySelector("#srchInput").addEventListener("keydown", function(e) { if (e.key === "Enter") run(); });
  body.querySelector("#srchRes").addEventListener("click", function(e) {
    var it = e.target.closest(".sr-item");
    if (it) openChat(it.dataset.cid, { msgT: +it.dataset.t });
  });
  if (presetKw) { body.querySelector("#srchInput").value = presetKw; run(); }
}

// ---------- About ----------
function openAbout() {
  var body = document.createElement("div");
  body.className = "about-box";
  var total = allConvs.reduce(function(s, c) { return s + c.msgs.length; }, 0);
  var fcount = allConvs.filter(function(c) { return c.kind === "friend"; }).length;
  var gcount = allConvs.filter(function(c) { return c.kind === "group"; }).length;
  body.innerHTML =
    '<div style="display:flex;align-items:center;gap:14px;margin-bottom:10px;">' +
      '<div style="width:64px;height:64px;">' + avatarSVG(SELF.name, "self", false) + '</div>' +
      '<div><div style="font-size:18px;font-weight:bold;color:#ff5b26;">珊瑚虫 QQ 2007 · 雨林木风 XP 怀旧版</div>' +
      '<div style="color:#555;">账号 ' + esc(SELF.uin) + '（' + esc(SELF.name) + '）</div></div>' +
    '</div>' +
    '<b>当前已加载聊天数据：</b><br>' +
    '私聊会话：' + fcount + ' 个　群聊会话：' + gcount + ' 个　总消息数：' + total + ' 条<br><br>' +
    '<b>玩法指南：</b><br>' +
    '· 双击好友/群打开聊天窗口，Enter 发送消息（对方的回复取自你们真实历史语录）<br>' +
    '· 「抖动」「表情」「字体」按钮都是可用的，右侧面板可开关显示 IP<br>' +
    '· 桌面「聊天记录日历」或开始菜单可按日期索引，点日期再点会话直接跳到那一天<br>' +
    '· 主面板「导入」可加载模拟器同步脚本生成的完整 chat.json（含更早年份）<br>' +
    '· 拖动标题栏移动窗口，右下角拖动调整大小，任务栏点击最小化/还原<br><br>' +
    '<span style="color:#888;font-size:11px;">网页离线运行，你新发的消息只保存在本机浏览器 localStorage 中。</span>';
  createWindow({ id: "about", title: "关于 珊瑚虫QQ / 我的电脑", icon: "ℹ️", width: 480, height: 420, x: 220, y: 120, body: body });
}

// ---------- Desktop / Start Menu / Clock / Shutdown ----------
function handleOpenAction(k) {
  if (k === "qq") openQQMain();
  else if (k === "calendar") openCalendar();
  else if (k === "search") openSearch();
  else if (k === "about") openAbout();
  else if (k === "hero" && window.RetroApps) window.RetroApps.openHero();
  else if (k === "ie" && window.RetroApps) window.RetroApps.openIE();
}
document.querySelectorAll("[data-open]").forEach(function(el) {
  if (el.classList.contains("desk-icon")) {
    el.addEventListener("dblclick", function() { handleOpenAction(el.dataset.open); });
    el.addEventListener("click", function(e) {
      e.stopPropagation();
      document.querySelectorAll(".desk-icon").forEach(function(x) { x.classList.remove("selected"); });
      el.classList.add("selected");
      if (isTouchLike()) handleOpenAction(el.dataset.open);
    });
  } else {
    el.addEventListener("click", function() { handleOpenAction(el.dataset.open); document.getElementById("startMenu").style.display = "none"; });
  }
});

document.getElementById("startBtn").addEventListener("click", function(e) {
  e.stopPropagation();
  var sm = document.getElementById("startMenu");
  sm.style.display = sm.style.display === "block" ? "none" : "block";
});
document.addEventListener("click", function(e) {
  document.getElementById("startMenu").style.display = "none";
  document.getElementById("desktopMenu").style.display = "none";
});
document.getElementById("wallpaper").addEventListener("contextmenu", function(e) {
  e.preventDefault();
  var m = document.getElementById("desktopMenu");
  m.style.display = "block";
  m.style.left = Math.min(window.innerWidth - 160, e.clientX) + "px";
  m.style.top = Math.min(window.innerHeight - 140, e.clientY) + "px";
});
document.getElementById("dmRefresh").addEventListener("click", function() { document.getElementById("desktopMenu").style.display = "none"; });
document.getElementById("dmCal").addEventListener("click", function() { openCalendar(); });
document.getElementById("dmSearch").addEventListener("click", function() { openSearch(); });
document.getElementById("dmAbout").addEventListener("click", function() { openAbout(); });

function tickClock() {
  var d = new Date();
  document.getElementById("clock").textContent = pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}
tickClock(); setInterval(tickClock, 15000);

document.getElementById("btnShutdown").addEventListener("click", function(e) {
  e.stopPropagation();
  document.getElementById("startMenu").style.display = "none";
  var ov = document.getElementById("shutdownOverlay");
  ov.style.display = "flex";
  document.getElementById("shutdownMsg").textContent = "Windows 正在关机...";
});
document.getElementById("shutdownCancel").addEventListener("click", function() {
  document.getElementById("shutdownOverlay").style.display = "none";
});

// startup: open main panel, calendar, and a featured chat window
var _booted = false;
function bootCoralQQ() {
  if (_booted) return;
  _booted = true;
  openQQMain();
  openCalendar();
  var topFriend = allConvs.filter(function(c) { return c.kind === "friend" && c.msgs.length > 3; })[0] || allConvs[0];
  if (topFriend) {
    setTimeout(function() { openChat(topFriend.id); }, 250);
  }
}
window.bootCoralQQ = bootCoralQQ;
window.XPWindowManager = { create: createWindow, close: closeWin, focus: focusWin };
window.refreshGameWeeks = function() {
  indexConvs();
  if (openWins["calendar"]) closeWin("calendar");
  for (var cid in chatStates) {
    if (!convMap[cid]) continue;
    var st = chatStates[cid];
    st.to = convMap[cid].msgs.length;
    st.from = Math.max(0, st.to - 80);
    renderChatMessages(cid, { toBottom: true });
  }
  if (openWins["qq"] && openWins["qq"].refreshTree) openWins["qq"].refreshTree();
};
window.openWeekInChat = function(monday) {
  var c = allConvs[0];
  if (c) openChat(c.id, { date: monday });
};
window.jumpToAlbumChat = function(ts, matchStem) {
  var c = allConvs[0];
  if (!c) return;
  var stem = (matchStem || "").toLowerCase();
  var idx = -1, bestDiff = 1e15;
  for (var i = 0; i < c.msgs.length; i++) {
    var m = c.msgs[i];
    if (!m.imgs || !m.imgs.length) continue;
    var hit = false;
    if (stem) {
      for (var k = 0; k < m.imgs.length; k++) {
        if (String(m.imgs[k]).toLowerCase().indexOf(stem) >= 0) { hit = true; break; }
      }
    } else {
      hit = Math.abs(m.t - ts) <= 2;
    }
    if (hit) {
      var diff = Math.abs(m.t - ts);
      if (diff < bestDiff) { bestDiff = diff; idx = i; if (diff === 0) break; }
    }
  }
  if (idx < 0) {
    for (var j = 0; j < c.msgs.length; j++) if (c.msgs[j].t >= ts) { idx = j; break; }
  }
  if (idx < 0) idx = Math.max(0, c.msgs.length - 1);
  var targetT = c.msgs[idx].t;
  openChat(c.id, {});
  var st = chatStates[c.id];
  if (!st) return;
  function place(flashIt) {
    var pos = -1;
    for (var q = 0; q < c.msgs.length; q++) if (c.msgs[q].t === targetT && c.msgs[q].imgs && c.msgs[q].imgs.length) { pos = q; break; }
    if (pos < 0) pos = idx;
    st.from = Math.max(0, pos - 12);
    st.to = Math.min(c.msgs.length, pos + 40);
    renderChatMessages(c.id, {});
    var area = st.body.querySelector(".cc-msg-area");
    if (!area) return;
    var el = area.querySelector('.cc-msg[data-idx="' + pos + '"]');
    if (el) {
      area.scrollTop = Math.max(0, el.offsetTop - area.offsetTop - Math.max(20, (area.clientHeight - el.offsetHeight) / 2));
      if (flashIt) {
        var olds = area.querySelectorAll(".flash");
        for (var oi = 0; oi < olds.length; oi++) olds[oi].classList.remove("flash");
        el.classList.add("flash");
        el.style.outline = "3px solid #ff9900";
        el.style.outlineOffset = "2px";
        el.style.backgroundColor = "#fff4cc";
      }
    }
  }
  if (window.__jumpFlashTimer) clearTimeout(window.__jumpFlashTimer);
  place(true);
  setTimeout(function() { place(true); }, 700);
  setTimeout(function() { place(true); }, 1600);
  window.__jumpFlashTimer = setTimeout(function() {
    var area2 = st.body && st.body.querySelector(".cc-msg-area");
    if (area2) {
      var fl = area2.querySelectorAll(".flash");
      for (var k = 0; k < fl.length; k++) {
        fl[k].classList.remove("flash"); fl[k].style.outline = ""; fl[k].style.backgroundColor = "";
      }
    }
  }, 3600);
};
window.jumpToVideoChat = function(ts, bvid) {
  var c = allConvs[0];
  if (!c || !c.msgs.length) return;
  ts = +ts || 0;
  bvid = bvid || "";
  var idx = -1, bestScore = -1;
  for (var i = 0; i < c.msgs.length; i++) {
    var m = c.msgs[i];
    var dt = Math.abs(m.t - ts);
    if (dt > 15) continue;
    var score = 1000 - dt * 10;
    if (m.t === ts) score += 5000;
    if (bvid && String(m.text || "").indexOf(bvid) >= 0) score += 300;
    if (m.text && m.text.length > 0) score += 50;
    if (score > bestScore) { bestScore = score; idx = i; }
  }
  if (idx < 0) {
    for (var j = 0; j < c.msgs.length; j++) if (c.msgs[j].t >= ts) { idx = j; break; }
  }
  if (idx < 0) idx = c.msgs.length - 1;
  var targetT = c.msgs[idx].t;
  openChat(c.id, {});
  var wid = "chat_" + c.id;
  if (openWins[wid] && openWins[wid].minimized) toggleMinimize(wid);
  focusWin(wid);
  var st = chatStates[c.id];
  if (!st) return;
  function place(flashIt) {
    var pos = -1;
    for (var q = 0; q < c.msgs.length; q++) {
      var m = c.msgs[q];
      if (m.t === targetT && (!bvid || String(m.text || "").indexOf(bvid) >= 0)) { pos = q; break; }
      if (m.t === targetT && pos < 0) pos = q;
    }
    if (pos < 0) pos = idx;
    st.from = Math.max(0, pos - 12);
    st.to = Math.min(c.msgs.length, pos + 40);
    renderChatMessages(c.id, {});
    var area = st.body.querySelector(".cc-msg-area");
    if (!area) return;
    var el = area.querySelector('.cc-msg[data-idx="' + pos + '"]');
    if (el) {
      area.scrollTop = Math.max(0, el.offsetTop - area.offsetTop - Math.max(20, (area.clientHeight - el.offsetHeight) / 2));
      if (flashIt) {
        var olds = area.querySelectorAll(".flash");
        for (var oi = 0; oi < olds.length; oi++) olds[oi].classList.remove("flash");
        el.classList.add("flash");
        el.style.outline = "3px solid #ff9900";
        el.style.outlineOffset = "2px";
        el.style.backgroundColor = "#fff4cc";
      }
    }
  }
  if (window.__jumpFlashTimer) clearTimeout(window.__jumpFlashTimer);
  place(true);
  setTimeout(function() { place(true); }, 700);
  setTimeout(function() { place(true); }, 1600);
  window.__jumpFlashTimer = setTimeout(function() {
    var area2 = st.body && st.body.querySelector(".cc-msg-area");
    if (area2) {
      var fl = area2.querySelectorAll(".flash");
      for (var k = 0; k < fl.length; k++) {
        fl[k].classList.remove("flash"); fl[k].style.outline = ""; fl[k].style.backgroundColor = "";
      }
    }
  }, 4200);
};
if (!window.APP_DEFER_BOOT) {
  if (document.readyState === "complete" || document.readyState === "interactive") {
    bootCoralQQ();
  } else {
    window.addEventListener("load", bootCoralQQ);
  }
}
})();
