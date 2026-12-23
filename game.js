/* 雨夜珊瑚虫 · 规则怪谈 引擎 */
(function() {
"use strict";

var LS_CLEARED = "hg_cleared_v1";
var LS_PERFECT = "hg_perfect_v1";
var LS_GENTLE = "hg_gentle_v1";

function LEVELS() { return window.HORROR_WEEKS || []; }

function pad2(x) { return x < 10 ? "0" + x : "" + x; }
function esc(s) {
  s = String(s == null ? "" : s);
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function dayStrFromSec(ts) {
  var d = new Date(ts * 1000);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function mondayOf(ts) {
  var d = new Date(ts * 1000);
  d.setHours(0, 0, 0, 0);
  var dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}
function getCleared() {
  try { var a = JSON.parse(localStorage.getItem(LS_CLEARED) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function setCleared(arr) {
  try { localStorage.setItem(LS_CLEARED, JSON.stringify(arr)); } catch (e) {}
}
function getPerfect() {
  try { return JSON.parse(localStorage.getItem(LS_PERFECT) || "{}") || {}; } catch (e) { return {}; }
}
function setPerfect(o) { try { localStorage.setItem(LS_PERFECT, JSON.stringify(o)); } catch (e) {} }
function getGentle() { try { return parseInt(localStorage.getItem(LS_GENTLE) || "0", 10) || 0; } catch (e) { return 0; } }
function addGentle(n) { try { localStorage.setItem(LS_GENTLE, String(getGentle() + n)); } catch (e) {} }

function isDev() { return window.GAME_MODE === "dev"; }
function isWeekUnlocked(w) {
  if (isDev()) return true;
  return getCleared().indexOf(w.idx) >= 0;
}
function canPlay(w) {
  if (isDev() || w.idx === 1) return true;
  var c = getCleared();
  return c.indexOf(w.idx) >= 0 || c.indexOf(w.idx - 1) >= 0;
}
function unlockedMondays() {
  var ls = LEVELS();
  var out = [];
  for (var i = 0; i < ls.length; i++) if (isWeekUnlocked(ls[i])) out.push(ls[i].monday);
  return out;
}

function installFilter() {
  if (isDev()) {
    window.GAME_FILTER_CONV = null;
    return;
  }
  window.GAME_FILTER_CONV = function(c) {
    var set = {};
    var um = unlockedMondays();
    for (var i = 0; i < um.length; i++) set[um[i]] = true;
    var copy = {};
    for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) copy[k] = c[k];
    var src = c.msgs || [];
    var out = [];
    for (var j = 0; j < src.length; j++) {
      if (set[mondayOf(src[j].t)]) out.push(src[j]);
    }
    copy.msgs = out;
    return copy;
  };
}

/* ---------------- WebAudio 音效引擎 ---------------- */
var AC = null, masterGain = null, rainGain = null, droneGain = null, muted = false;
function ensureAC() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return AC; }
  var Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  AC = new Ctx();
  masterGain = AC.createGain(); masterGain.gain.value = muted ? 0 : 1; masterGain.connect(AC.destination);
  // rain noise loop (brownish noise filtered)
  var len = AC.sampleRate * 5;
  var buf = AC.createBuffer(1, len, AC.sampleRate);
  var data = buf.getChannelData(0), last = 0;
  for (var i = 0; i < len; i++) {
    var white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
  var filt = AC.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 1100;
  rainGain = AC.createGain(); rainGain.gain.value = 0.06;
  src.connect(filt); filt.connect(rainGain); rainGain.connect(masterGain);
  src.start();
  // eerie low beating drone
  droneGain = AC.createGain(); droneGain.gain.value = 0.016; droneGain.connect(masterGain);
  [49, 50.3].forEach(function(f) {
    var o = AC.createOscillator(); o.type = "sine"; o.frequency.value = f;
    o.connect(droneGain); o.start();
  });
  return AC;
}
function setMuted(m) {
  muted = m;
  if (masterGain && AC) masterGain.gain.setTargetAtTime(muted ? 0 : 1, AC.currentTime, 0.05);
}
function setMood(act) {
  if (!AC || !rainGain || !droneGain) return;
  var t = AC.currentTime;
  rainGain.gain.setTargetAtTime(act >= 4 ? 0.095 : (act >= 3 ? 0.075 : 0.055), t, 0.8);
  droneGain.gain.setTargetAtTime(act >= 5 ? 0.032 : (act >= 3 ? 0.022 : 0.014), t, 0.8);
}
function tone(freq, type, startOff, dur, vol, endFreq) {
  if (!ensureAC() || muted) return;
  var t = AC.currentTime + (startOff || 0);
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol || 0.1, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(masterGain);
  o.start(t); o.stop(t + dur + 0.05);
}
function sfxQQ() {
  tone(1568, "sine", 0, 0.06, 0.09);
  tone(1568, "sine", 0.08, 0.06, 0.09);
  tone(1568, "sine", 0.16, 0.09, 0.1);
}
function sfxTick() { tone(720, "triangle", 0, 0.035, 0.05); }
function sfxOk() { tone(523.25, "triangle", 0, 0.18, 0.09); tone(659.25, "triangle", 0.09, 0.24, 0.09); }
function sfxScare() {
  tone(98, "sawtooth", 0, 0.65, 0.16, 38);
  tone(104, "sawtooth", 0.02, 0.65, 0.14, 41);
  tone(311, "square", 0, 0.25, 0.05, 120);
}
function sfxClear() {
  [523.25, 659.25, 783.99, 1046.5].forEach(function(f, i) { tone(f, "triangle", i * 0.13, 0.9, 0.09); });
}

/* ---------------- 全局状态 ---------------- */
var cur = {
  level: null, scenePos: 0, san: 3, scene: null,
  revealTimer: null, timerInt: null, gentleRun: 0,
  mode: "idle", // idle, play, map
  selected: {}, active: false
};
var floatBtn = null;

function ensureRoot() {
  var root = document.getElementById("hgRoot");
  if (root) return root;
  root = document.createElement("div");
  root.id = "hgRoot";
  root.style.display = "none";
  root.innerHTML =
    '<canvas id="hgRainCanvas"></canvas>' +
    '<div class="hg-topbar">' +
      '<div class="hg-brand">🌧 雨夜珊瑚虫 · 规则怪谈<span class="hg-badge" id="hgTopBadge">记忆回廊</span><span id="hgDevBadge"></span></div>' +
      '<div class="hg-topbar-right">' +
        '<div class="hg-san" id="hgSanBox" title="理智火苗：归零则本周记忆崩坏"><small>理智火苗</small>🔥🔥🔥</div>' +
        '<button class="hg-tb-btn" id="hgBtnSound">♪ 声音:开</button>' +
        '<button class="hg-tb-btn" id="hgBtnMap">📅 记忆周表</button>' +
        '<button class="hg-tb-btn" id="hgBtnDesk">🖥 去桌面看已解锁记录</button>' +
        '<button class="hg-tb-btn" id="hgBtnTitle">⏏ 返回登录页</button>' +
      '</div>' +
    '</div>' +
    '<div class="hg-main" id="hgMain">' +
      '<div class="hg-rules">' +
        '<div class="hg-rules-head" id="hgRuleHead">《深夜珊瑚虫使用守则》<small>点击规则可高亮对照 · 部分关卡附红字补充条款</small></div>' +
        '<div class="hg-rules-list" id="hgRuleList"></div>' +
        '<div class="hg-rednote" id="hgRedNote" style="display:none"></div>' +
      '</div>' +
      '<div class="hg-stage" id="hgStage"></div>' +
    '</div>' +
    '<div id="hgModalSlot"></div>';
  document.body.appendChild(root);
  document.getElementById("hgBtnSound").addEventListener("click", function() {
    setMuted(!muted);
    this.textContent = muted ? "♪ 声音:关" : "♪ 声音:开";
  });
  document.getElementById("hgBtnMap").addEventListener("click", function() { sfxTick(); openLevelMap(); });
  document.getElementById("hgBtnDesk").addEventListener("click", function() { sfxTick(); exitToDesktop(null); });
  document.getElementById("hgBtnTitle").addEventListener("click", function() {
    if (confirm("返回登录页？已解锁的周与关卡进度会自动保留。")) location.reload();
  });
  initRainCanvas();
  document.addEventListener("keydown", onKey);
  return root;
}

function initRainCanvas() {
  var cv = document.getElementById("hgRainCanvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var drops = [];
  function resize() {
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    drops = [];
    for (var i = 0; i < 95; i++) drops.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, l: 12 + Math.random() * 18, s: 7 + Math.random() * 7 });
  }
  resize();
  window.addEventListener("resize", resize);
  function loop() {
    if (document.getElementById("hgRoot") && document.getElementById("hgRoot").style.display !== "none") {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = "rgba(150, 190, 230, 0.28)"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.l);
        d.y += d.s; d.x -= 0.7;
        if (d.y > cv.height) { d.y = -d.l; d.x = Math.random() * cv.width; }
      }
      ctx.stroke();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function onKey(e) {
  var root = document.getElementById("hgRoot");
  if (!root || root.style.display === "none") return;
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (e.key === "Escape") {
    var slot = document.getElementById("hgModalSlot");
    if (slot && slot.querySelector("[data-map-modal]")) closeModal();
    return;
  }
  if (["1", "2", "3", "4"].indexOf(e.key) >= 0) {
    var slot = document.getElementById("hgModalSlot");
    if (slot && slot.children.length) return;
    var btns = document.querySelectorAll("#hgPanel .hg-choice-btn");
    var idx = parseInt(e.key, 10) - 1;
    if (btns[idx]) btns[idx].click();
  }
}

function updateTop() {
  var s = "";
  for (var i = 0; i < 3; i++) s += (i < cur.san ? "🔥" : "💧");
  var box = document.getElementById("hgSanBox");
  if (box) box.innerHTML = "<small>理智火苗</small>" + s;
  var db = document.getElementById("hgDevBadge");
  if (db) db.innerHTML = isDev() ? '<span class="hg-dev-badge">开发者模式 · 全部周与关卡已开放</span>' : "";
}

function closeModal() {
  var slot = document.getElementById("hgModalSlot");
  if (slot) slot.innerHTML = "";
}
function openModalHTML(html, dawn) {
  ensureRoot();
  var slot = document.getElementById("hgModalSlot");
  slot.innerHTML = '<div class="hg-center-ov' + (dawn ? " hg-ending-dawn" : "") + '" style="position:absolute;">' + html + '</div>';
}

/* ---------------- 进度与解锁 ---------------- */
function refreshXPData() {
  if (typeof window.refreshGameWeeks === "function") {
    try { window.refreshGameWeeks(); } catch (e) {}
  }
}

function weekRealStats(monday) {
  var convs = (window.CHAT_DATA && window.CHAT_DATA.conversations) || [];
  var c = convs[0];
  if (!c || !c.msgs) return { n: 0, imgs: 0, recalls: 0, night: 0, samples: [] };
  var y, m, d;
  var p = monday.split("-"); y = +p[0]; m = +p[1]; d = +p[2];
  var t0 = new Date(y, m - 1, d, 0, 0, 0, 0).getTime() / 1000, t1 = t0 + 7 * 86400;
  var n = 0, imgs = 0, recalls = 0, night = 0, samples = [];
  for (var i = 0; i < c.msgs.length; i++) {
    var x = c.msgs[i];
    if (x.t >= t0 && x.t < t1) {
      n++;
      if (x.imgs && x.imgs.length) imgs++;
      if (x.tip && x.tip.indexOf("撤回") >= 0) recalls++;
      var hr = new Date(x.t * 1000).getHours();
      if (hr < 5 || hr >= 23) night++;
      if (samples.length < 3 && x.text && x.text.length >= 2 && x.text.length <= 30 && x.text.indexOf("http") < 0 && !x.tip) {
        samples.push((x.d === 1 ? "你：" : "她：") + x.text.replace(/\n/g, " "));
      }
    }
  }
  return { n: n, imgs: imgs, recalls: recalls, night: night, samples: samples };
}

/* ---------------- 游戏流程 ---------------- */
function startPlay(opts) {
  opts = opts || {};
  window.GAME_AUDIO_LOCK = true;
  var ba = document.getElementById("bootMusicAudio");
  if (ba) { try { ba.pause(); } catch (e) {} }
  ensureAC();
  setMuted(false);
  var root = ensureRoot();
  root.style.display = "flex";
  window.GAME_MODE = window.GAME_MODE || "play";
  installFilter();
  if (window.GAME_MODE === "play") refreshXPData();

  if (opts.openMap || (isDev() && opts.openMap !== false && opts.fromDevBtn)) {
    cur.mode = "map";
    showIdleBackdrop();
    openLevelMap();
    return;
  }
  var target = opts.levelIdx || nextPlayableIdx();
  startLevel(target);
}

function nextPlayableIdx() {
  var ls = LEVELS();
  var c = getCleared();
  for (var i = 0; i < ls.length; i++) {
    if (c.indexOf(ls[i].idx) < 0 && canPlay(ls[i])) return ls[i].idx;
  }
  return 28;
}

function showIdleBackdrop() {
  var st = document.getElementById("hgStage");
  st.innerHTML = '<div style="flex:1;display:flex;align-items:center;justify-content:center;color:#6f8cab;font-size:14px;">从「记忆周表」选择已解锁的关卡挑战，或去桌面翻阅已解锁的聊天记录。</div>';
  document.getElementById("hgRuleList").innerHTML = '<div style="color:#6b5b3e;padding:10px;">选择一关后，这里会显示该周的《深夜守则》。</div>';
  document.getElementById("hgRedNote").style.display = "none";
  document.getElementById("hgTopBadge").textContent = "记忆回廊 · 已解锁 " + unlockedMondays().length + " / 28 周";
  document.getElementById("hgSanBox").style.display = "none";
}

function showLevelIntro(w) {
  var gentle = cur.gentleRun;
  var html = '<div class="hg-card-modal">' +
    '<div class="hg-muted">' + esc(w.actName) + " · 第 " + w.idx + " 关 / 共 28 关</div>" +
    '<h2>第 ' + w.idx + ' 周 · ' + esc(w.title) + '</h2>' +
    '<div class="hg-muted" style="margin-bottom:12px;">记忆区间：' + esc(w.startLabel) + ' — ' + esc(w.endLabel) + '（解锁后可在 XP 桌面与日历中翻阅这一整周完整记录）</div>';
  if (w.actIntro) html += '<p style="color:#ffd8a0;background:rgba(255,207,125,.08);padding:10px 12px;border-left:3px solid #d6a44e;">' + esc(w.actIntro) + '</p>';
  for (var i = 0; i < w.intro.length; i++) html += '<p>' + esc(w.intro[i]) + '</p>';
  var st = weekRealStats(w.monday);
  html += '<div class="hg-kv-strip">' +
    '<div class="hg-kv"><b>' + st.n + '</b>条本周消息</div>' +
    '<div class="hg-kv"><b>' + st.imgs + '</b>条含图记录</div>' +
    '<div class="hg-kv"><b>' + st.night + '</b>条深夜消息</div>' +
    '<div class="hg-kv"><b>' + st.recalls + '</b>次撤回提示</div>' +
    '</div>';
  html += '<p class="hg-muted">玩法提示：左侧纸页是该周守则（随时对照），右侧珊瑚虫QQ 会播放重构情景。答错扣 1 点理智火苗（共 3 点）；火苗归零则本关重来。限时题请在倒计时结束前作答。</p>' +
    '<div class="hg-modal-btns">' +
      '<button class="hg-next-btn" id="hgIntroStart">翻开守则 · 开始第 ' + w.idx + ' 周 ▶</button>' +
      '<button class="hg-tb-btn" id="hgIntroMap" style="padding:6px 14px;">返回记忆周表</button>' +
    '</div></div>';
  openModalHTML(html, false);
  document.getElementById("hgIntroStart").addEventListener("click", function() {
    closeModal();
    cur.level = w; cur.scenePos = 0; cur.san = 3; cur.gentleRun = gentle;
    document.getElementById("hgSanBox").style.display = "";
    updateTop();
    setMood(w.act);
    sfxTick();
    renderScene();
  });
  document.getElementById("hgIntroMap").addEventListener("click", function() { openLevelMap(); });
}

function startLevel(idx) {
  var ls = LEVELS(), w = null;
  for (var i = 0; i < ls.length; i++) if (ls[i].idx === idx) w = ls[i];
  if (!w) return;
  if (!canPlay(w)) { openLevelMap(); return; }
  cur.level = w; cur.scenePos = 0; cur.san = 3; cur.gentleRun = 0; cur.active = true; cur.mode = "play";
  var root = ensureRoot();
  root.style.display = "flex";
  closeModal();
  document.getElementById("hgSanBox").style.display = "";
  updateTop();
  setMood(w.act);
  document.getElementById("hgTopBadge").textContent = "第 " + w.idx + " / 28 周 · " + w.monday + " 记忆周";
  renderRulesPanel(w);
  showLevelIntro(w);
}

function renderRulesPanel(w) {
  var list = document.getElementById("hgRuleList");
  document.getElementById("hgRuleHead").innerHTML = "《第 " + w.idx + " 周 · 深夜守则》<small>点击规则可高亮对照 · " + esc(w.wkTitle) + "</small>";
  var html = "";
  for (var i = 0; i < w.rules.length; i++) {
    html += '<div class="hg-rule' + (i === 8 ? " r9" : "") + '" data-rule="' + (i + 1) + '"><b>【规则 ' + (i + 1) + "】</b>" + esc(w.rules[i]) + "</div>";
  }
  list.innerHTML = html;
  var items = list.querySelectorAll(".hg-rule");
  for (var j = 0; j < items.length; j++) {
    items[j].addEventListener("click", function() {
      for (var k = 0; k < items.length; k++) items[k].classList.remove("hl");
      this.classList.add("hl");
      sfxTick();
    });
  }
  var rn = document.getElementById("hgRedNote");
  if (w.redNote) { rn.style.display = ""; rn.textContent = w.redNote; } else rn.style.display = "none";
}

function buildQQShell(peerName, peerSub, weekLabel) {
  return '<div class="hg-qqwin" id="hgQQWin">' +
    '<div class="hg-qq-title"><span id="hgQQTitleTxt">💬 与 ' + esc(peerName) + ' 交谈中 - 珊瑚虫QQ</span><span class="hg-win-btns"><span>—</span><span>□</span><span>×</span></span></div>' +
    '<div class="hg-qq-peer">' +
      '<img src="avatars/3225326988.jpg" alt="" onerror="this.style.visibility=\'hidden\'">' +
      '<div><div class="hg-p-name" id="hgPeerName">' + esc(peerName) + '</div><div class="hg-p-sub" id="hgPeerSub">' + esc(peerSub || "状态：我在线上") + '</div></div>' +
      '<div class="hg-p-ip">珊瑚虫 IP 显示：已开启<br><span id="hgWeekTag">' + esc(weekLabel || "") + '</span></div>' +
    '</div>' +
    '<div class="hg-msglist" id="hgMsgList"></div>' +
    '<div class="hg-input-bar"><span>表情 &nbsp; 字体 &nbsp; <span class="hg-shake-btn" id="hgShakeBtn">窗口抖动</span> &nbsp; 截图</span><span>对话由下方守则判定决定（无需打字）</span></div>' +
  '</div>';
}

function bindShakeBtn() {
  var b = document.getElementById("hgShakeBtn");
  if (b) b.addEventListener("click", function() {
    var w = document.getElementById("hgQQWin");
    if (!w) return;
    sfxQQ();
    w.style.animation = "hgShake .38s ease";
    setTimeout(function() { w.style.animation = ""; }, 420);
  });
}

function fmtRich(s) {
  var out = esc(s);
  out = out.replace(/(https?:\/\/[^\s<]+)/g, '<span class="fake-url">$1</span>');
  return out;
}

function msgHTML(m, extraAttrs) {
  var who = m.who || "her";
  if (who === "sys") {
    return '<div class="hg-msg sys" ' + (extraAttrs || "") + '><div class="hg-m-body" style="max-width:95%;"><div class="hg-m-bub">' + fmtRich(m.text || "") + '</div></div></div>';
  }
  var ava = "";
  if (who === "me") ava = '<img class="hg-m-ava" src="avatars/251815992.jpg" onerror="this.style.visibility=\'hidden\'">';
  else if (who === "stranger") ava = '<div class="hg-m-ava" style="display:flex;align-items:center;justify-content:center;background:#ddd;color:#888;font-size:18px;">?</div>';
  else ava = '<img class="hg-m-ava" src="avatars/3225326988.jpg" onerror="this.style.visibility=\'hidden\'">';
  var name = m.name || (who === "me" ? (window.CHAT_DATA && window.CHAT_DATA.self && window.CHAT_DATA.self.name) || "我" : "Ema☆");
  var meta = esc(name) + (m.time ? " " + esc(m.time) : "") + (m.ip ? '<span class="hg-ip">[IP属地 ' + esc(m.ip) + ']</span>' : "");
  var inner = m.card ? '<span class="hg-card-box' + (m.card === "file" ? " hg-card-file" : "") + '">' + fmtRich(m.text || "") + '</span>' : fmtRich(m.text || "");
  return '<div class="hg-msg ' + (who === "me" ? "me" : "") + '" ' + (extraAttrs || "") + '>' + ava + '<div class="hg-m-body"><div class="hg-m-meta">' + meta + '</div><div class="hg-m-bub">' + inner + '</div></div></div>';
}

function clearTimers() {
  if (cur.revealTimer) { clearTimeout(cur.revealTimer); cur.revealTimer = null; }
  if (cur.timerInt) { clearInterval(cur.timerInt); cur.timerInt = null; }
}

function renderScene() {
  clearTimers();
  closeModal();
  var w = cur.level, sc = w.scenes[cur.scenePos];
  cur.scene = sc;
  updateTop();
  var st = document.getElementById("hgStage");
  var dots = "";
  for (var i = 0; i < w.scenes.length; i++) dots += '<span class="hg-dot' + (i === cur.scenePos ? " cur" : (i < cur.scenePos ? " done" : "")) + '"></span>';

  st.innerHTML =
    '<div class="hg-scene-bar"><span><b>' + esc(sc.title || "情景") + '</b> &nbsp;<span style="color:#7993b2;">情景 ' + (cur.scenePos + 1) + ' / ' + w.scenes.length + '</span></span><span style="display:flex;gap:12px;align-items:center;"><a href="javascript:void(0)" id="hgSkipAnim" style="color:#8ec1ff;font-size:11px;text-decoration:none;">跳过动画</a><span class="hg-dots">' + dots + '</span></span></div>' +
    buildQQShell("Ema☆", "QQ：3225326988 · 我在线上", w.startLabel + " ~ " + w.endLabel) +
    '<div class="hg-panel" id="hgPanel"><div class="hg-muted" style="color:#9ab5d3;font-size:12px;">正在接收本地缓存数据…</div></div>';
  bindShakeBtn();

  if (sc.kind === "anomaly") {
    renderAnomalyScene(sc);
  } else if (sc.kind === "timed") {
    renderTimedIntro(sc);
  } else {
    renderChoiceScene(sc);
  }
}

function renderChoiceScene(sc) {
  cur.afterRound = null;
  var listEl = document.getElementById("hgMsgList");
  listEl.innerHTML = "";
  var msgs = sc.msgs || [];
  var pos = 0, skipped = false, done = false;

  function showPromptNow() {
    if (done) return;
    done = true;
    if (cur.revealTimer) { clearTimeout(cur.revealTimer); cur.revealTimer = null; }
    // ensure all shown
    while (pos < msgs.length) { listEl.insertAdjacentHTML("beforeend", msgHTML(msgs[pos])); pos++; }
    listEl.scrollTop = listEl.scrollHeight;
    showChoicesPanel(document.getElementById("hgPanel"), sc, null);
  }

  var skipLink = document.getElementById("hgSkipAnim");
  if (skipLink) skipLink.addEventListener("click", showPromptNow);
  listEl.addEventListener("click", function() { if (!done) showPromptNow(); });

  function step() {
    if (done) return;
    if (pos >= msgs.length) { showPromptNow(); return; }
    var m = msgs[pos];
    if (m.who !== "me") sfxQQ(); else sfxTick();
    listEl.insertAdjacentHTML("beforeend", msgHTML(m));
    pos++;
    listEl.scrollTop = listEl.scrollHeight;
    cur.revealTimer = setTimeout(step, 360);
  }
  step();
}

function showChoicesPanel(panel, sc, secs) {
  var ch = (sc.choices || []).slice();
  // deterministic-ish shuffle per render so button position isn't memorized
  for (var i = ch.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = ch[i]; ch[i] = ch[j]; ch[j] = tmp;
  }
  var html = '<div class="hg-prompt">' + fmtRich(sc.prompt || "你会怎么做？") + '</div>';
  if (secs) {
    html += '<div class="hg-timer-label" id="hgTimerLbl">剩余时间 ' + secs.toFixed(1) + ' 秒</div><div class="hg-timer-wrap"><div class="hg-timer-bar" id="hgTimerBar"></div></div>';
  }
  html += '<div class="hg-choices">';
  for (var k = 0; k < ch.length; k++) {
    html += '<button class="hg-choice-btn" data-ci="' + k + '"><span class="hk">[' + (k + 1) + ']</span>' + esc(ch[k].t) + '</button>';
  }
  html += '</div><div id="hgFbSlot"></div>';
  panel.innerHTML = html;

  var answered = false;
  function choose(idx) {
    if (answered) return;
    answered = true;
    if (cur.timerInt) { clearInterval(cur.timerInt); cur.timerInt = null; }
    var btns = panel.querySelectorAll(".hg-choice-btn");
    for (var b = 0; b < btns.length; b++) btns[b].disabled = true;
    handleAnswer(sc, idx >= 0 ? ch[idx] : null, secs);
  }
  for (var k2 = 0; k2 < ch.length; k2++) {
    (function(idx) {
      panel.querySelector('[data-ci="' + idx + '"]').addEventListener("click", function() { choose(idx); });
    })(k2);
  }

  if (secs) {
    var left = secs, total = secs;
    cur.timerInt = setInterval(function() {
      left -= 0.1;
      var bar = document.getElementById("hgTimerBar"), lbl = document.getElementById("hgTimerLbl");
      if (bar) bar.style.width = Math.max(0, left * 100 / total) + "%";
      if (lbl) lbl.textContent = "剩余时间 " + Math.max(0, left).toFixed(1) + " 秒（超时扣理智）";
      if (left <= 0) { choose(-1); }
    }, 100);
  }
}

function handleAnswer(sc, choice, isTimed) {
  var ok = !!(choice && choice.ok);
  if (ok) sfxOk(); else sfxScare();
  if (!ok) {
    cur.san = Math.max(0, cur.san - 1);
    updateTop();
    var root = document.getElementById("hgRoot");
    root.classList.remove("hg-glitch"); void root.offsetWidth; root.classList.add("hg-glitch");
    setTimeout(function() { root.classList.remove("hg-glitch"); }, 500);
  } else if (sc.kindTag === "gentle") {
    cur.gentleRun++;
    addGentle(1);
  }

  var fbSlot = document.getElementById("hgFbSlot");
  if (!fbSlot) return;
  var text;
  if (!choice) {
    var rightTxt = "";
    for (var i = 0; i < (sc.choices || []).length; i++) if (sc.choices[i].ok) rightTxt = sc.choices[i].fb;
    text = "倒计时结束你仍未作答——犹豫本身就给了它靠近的机会。" + rightTxt;
  } else {
    text = choice.fb || "";
  }
  var dead = cur.san <= 0;
  var isTimedRounds = sc.kind === "timed";
  var nextLabel = dead ? "理智火苗已归零 · 查看结果" : (sc._lastRound ? "本周情景完成 ▶" : (isTimedRounds ? "下一波 ▶" : "继续 ▶"));
  fbSlot.innerHTML = '<div class="hg-fb-box ' + (ok ? "ok" : "bad") + '"><b>' + (ok ? "✔ 判断正确" : "✖ 理智受损（-1 火苗）") + '</b><br>' + esc(text) +
    '<div class="hg-fb-next"><button class="hg-next-btn" id="hgFbNext">' + nextLabel + '</button></div></div>';
  var skip = document.getElementById("hgSkipAnim");
  if (skip) skip.style.visibility = "hidden";
  document.getElementById("hgFbNext").addEventListener("click", function() {
    if (dead) { cur.afterRound = null; showGameOver(); return; }
    if (cur.afterRound) { var f = cur.afterRound; cur.afterRound = null; f(); }
    else advanceScene();
  });
}

function renderTimedIntro(sc) {
  var panel = document.getElementById("hgPanel");
  panel.innerHTML = '<div class="hg-prompt">' + esc(sc.intro || "限时值守开始") + '</div><button class="hg-next-btn" id="hgTimedGo">开始值守 ▶</button>';
  document.getElementById("hgTimedGo").addEventListener("click", function() { renderTimedRound(sc, 0); });
}

function renderTimedRound(sc, ridx) {
  clearTimers();
  var r = sc.rounds[ridx];
  var listEl = document.getElementById("hgMsgList");
  listEl.innerHTML = msgHTML({ who: r.who || "sys", name: r.name, text: r.text, time: r.clock }, "");
  listEl.scrollTop = listEl.scrollHeight;
  sfxQQ();
  var subSc = { kind: "choice", prompt: "[" + (r.clock || "") + "] " + (r.prompt || ""), choices: r.choices, kindTag: r.kindTag, _lastRound: (ridx === sc.rounds.length - 1) };
  cur.afterRound = (ridx + 1 < sc.rounds.length) ? function() { renderTimedRound(sc, ridx + 1); } : null;
  showChoicesPanel(document.getElementById("hgPanel"), subSc, r.secs || 9);
}

function renderAnomalyScene(sc) {
  cur.afterRound = null;
  var listEl = document.getElementById("hgMsgList");
  listEl.innerHTML = "";
  var items = sc.items || [];
  var targets = 0;
  for (var i = 0; i < items.length; i++) if (items[i].target) targets++;
  cur.selected = {};
  var selfNm = (window.CHAT_DATA && window.CHAT_DATA.self && window.CHAT_DATA.self.name) || "柯蕾特・アナスタシア";
  for (var j = 0; j < items.length; j++) {
    var it = items[j];
    var who = it.who ? it.who : ((it.name === "系统" || it.name === "伪造系统") ? "sys" : (it.name === selfNm ? "me" : "her"));
    var h = msgHTML({ who: who, name: it.name, time: it.time, ip: it.ip, text: it.text }, 'data-ai="' + j + '"');
    listEl.insertAdjacentHTML("beforeend", h);
  }
  var rows = listEl.querySelectorAll("[data-ai]");
  for (var k = 0; k < rows.length; k++) {
    rows[k].classList.add("anom-pick");
    rows[k].addEventListener("click", function() {
      var idx = this.getAttribute("data-ai");
      if (this.classList.contains("sel")) { this.classList.remove("sel"); delete cur.selected[idx]; }
      else { this.classList.add("sel"); cur.selected[idx] = true; sfxTick(); }
      updateAnomCount();
    });
  }
  var skip = document.getElementById("hgSkipAnim");
  if (skip) skip.style.visibility = "hidden";
  var panel = document.getElementById("hgPanel");
  panel.innerHTML = '<div class="hg-prompt">' + esc(sc.prompt || "找出异常消息并确认") + '</div>' +
    '<div class="hg-anom-actions"><span id="hgAnomCnt"></span><button class="hg-next-btn" id="hgAnomOk">确认排查</button><button class="hg-tb-btn" id="hgAnomClr">清空选择</button></div><div id="hgFbSlot"></div>';

  function updateAnomCount() {
    var c = 0; for (var key in cur.selected) if (cur.selected[key]) c++;
    var el = document.getElementById("hgAnomCnt");
    if (el) el.textContent = "已选中 " + c + " 条（正确目标共 " + targets + " 条）";
  }
  updateAnomCount();
  document.getElementById("hgAnomClr").addEventListener("click", function() {
    cur.selected = {};
    for (var i = 0; i < rows.length; i++) rows[i].classList.remove("sel");
    updateAnomCount();
  });
  var answered = false;
  document.getElementById("hgAnomOk").addEventListener("click", function() {
    if (answered) return;
    answered = true;
    var allRight = true, selCount = 0;
    for (var a = 0; a < items.length; a++) {
      var sel = !!cur.selected[a];
      if (sel) selCount++;
      var row = rows[a];
      if (items[a].target && sel) row.classList.add("anom-ok");
      else if (items[a].target && !sel) { row.classList.add("anom-wrong"); allRight = false; }
      else if (!items[a].target && sel) { row.classList.add("anom-wrong"); allRight = false; }
    }
    if (selCount !== targets) allRight = false;
    var correctWhys = [];
    for (var b = 0; b < items.length; b++) if (items[b].target) correctWhys.push("· " + items[b].why);
    var fakeChoice = allRight
      ? { ok: true, fb: "全部目标排查无误，正常记录没有被误伤！\n正确答案解析：\n" + correctWhys.join("\n") }
      : { ok: false, fb: "有异常漏掉了、或误伤了正常记录（已用绿框标出正确目标、红框标出误伤/遗漏处）。\n正确目标解析：\n" + correctWhys.join("\n") };
    handleAnswer({ kind: "choice", kindTag: null, choices: [] }, fakeChoice, false);
    document.getElementById("hgFbNext").textContent = cur.san <= 0 ? "理智火苗已归零 · 查看结果" : "继续 ▶";
  });
}

function advanceScene() {
  cur.scenePos++;
  if (cur.scenePos >= cur.level.scenes.length) onLevelCleared();
  else renderScene();
}

/* ---------------- 过关 / 失败 / 结局 ---------------- */
function onLevelCleared() {
  clearTimers();
  var w = cur.level;
  var c = getCleared();
  if (c.indexOf(w.idx) < 0) c.push(w.idx);
  c.sort(function(a, b) { return a - b; });
  setCleared(c);
  if (cur.san === 3) { var p = getPerfect(); p[w.idx] = true; setPerfect(p); }
  refreshXPData();
  sfxClear();

  if (w.idx === 28) { showFinalEnding(); return; }

  var st = weekRealStats(w.monday);
  var samplesHTML = st.samples.map(function(s) { return '<div style="padding:3px 0;color:#b9d3f2;">' + esc(s) + '</div>'; }).join("");
  var html = '<div class="hg-card-modal">' +
    '<div class="hg-muted">通关评价：' + (cur.san === 3 ? "✦ 完美无伤 · 理智火苗 3/3" : ("理智火苗剩余 " + cur.san + " / 3")) + '</div>' +
    '<h2>🔓 第 ' + w.idx + ' 周记忆已解锁</h2>' +
    '<p style="font-size:14px;color:#9fe8c4;">时间区间：' + esc(w.startLabel) + ' — ' + esc(w.endLabel) + '（' + w.monday + ' 起的一周）</p>' +
    '<p>这一周的真实聊天记录已经写入你桌面的珊瑚虫QQ 与「聊天记录日历」——包括全部对话、真实图片与引用。尚未解锁的周依然处于封存状态。</p>' +
    '<div class="hg-kv-strip">' +
      '<div class="hg-kv"><b>' + st.n + '</b>条已解锁消息</div>' +
      '<div class="hg-kv"><b>' + st.imgs + '</b>条带图消息</div>' +
      '<div class="hg-kv"><b>' + st.recalls + '</b>次撤回</div>' +
      '<div class="hg-kv"><b>' + unlockedMondays().length + ' / 28</b>累计解锁周数</div>' +
    '</div>';
  if (samplesHTML) html += '<div style="background:rgba(255,255,255,.04);border-left:3px solid #4d8bd6;padding:8px 12px;margin:10px 0;">' + samplesHTML + '</div>';
  var nextW = null;
  var ls = LEVELS();
  for (var i = 0; i < ls.length; i++) if (ls[i].idx === w.idx + 1) nextW = ls[i];
  html += '<div class="hg-modal-btns">' +
    '<button class="hg-next-btn" id="hgWinNext">▶ 进入下一关：第 ' + nextW.idx + ' 周 · ' + esc(nextW.title) + '</button>' +
    '<button class="hg-tb-btn" id="hgWinDesk" style="padding:8px 14px;">🖥 打开 XP 桌面翻阅本周</button>' +
    '<button class="hg-tb-btn" id="hgWinMap" style="padding:8px 14px;">📅 记忆周表</button>' +
  '</div></div>';
  openModalHTML(html, false);
  document.getElementById("hgWinNext").addEventListener("click", function() { startLevel(nextW.idx); });
  document.getElementById("hgWinDesk").addEventListener("click", function() { exitToDesktop(w.monday); });
  document.getElementById("hgWinMap").addEventListener("click", function() { openLevelMap(); });
}

function showGameOver() {
  var w = cur.level;
  var lines = [
    "屏幕右下角的时间开始倒着走。珊瑚虫QQ 里所有头像同时变成了灰色，只有她的头像还在闪——你点开它，里面只有一行字：「你不该点那条规则的。」",
    "显示器发出一声很轻的爆音，聊天窗口一行一行地消失。黑暗中有人把你的手指重新按回了键盘上。",
    "你听见旧机箱风扇重新启动的声音——雨林木风的开机画面再次亮起，只是这次时间又回到了本周的第一夜。"
  ];
  var pick = lines[w.idx % lines.length];
  var html = '<div class="hg-card-modal">' +
    '<div class="hg-muted">BAD END · 理智火苗熄灭</div>' +
    '<h2 style="color:#ff7b7b;">第 ' + w.idx + ' 周 · 记忆崩坏</h2>' +
    '<p>' + esc(pick) + '</p>' +
    '<p class="hg-muted">提示：左侧纸页上的规则都可以点击高亮对照。每个选项的解析都会写明对应第几条规则——看懂「为什么错」，比手快更重要。</p>' +
    '<div class="hg-modal-btns">' +
      '<button class="hg-next-btn" id="hgRetryLv">↻ 从第 ' + w.idx + ' 周重新开始（理智回满）</button>' +
      '<button class="hg-tb-btn" id="hgGoMap" style="padding:8px 14px;">📅 返回记忆周表</button>' +
    '</div></div>';
  openModalHTML(html, false);
  document.getElementById("hgRetryLv").addEventListener("click", function() { startLevel(w.idx); });
  document.getElementById("hgGoMap").addEventListener("click", function() { showIdleBackdrop(); openLevelMap(); });
}

function showFinalEnding() {
  var gentle = getGentle();
  var trueEnd = gentle >= 4;
  var html;
  if (trueEnd) {
    html = '<div class="hg-card-modal">' +
      '<div class="hg-muted">TRUE END · 真结局</div>' +
      '<h2 style="color:#fff0c9;">🌤 雨停了 · 珊瑚虫守望者</h2>' +
      '<p style="color:#fff;">你点击了「退出登录」，没有点那个红色的循环按钮。聊天窗口安静地合上了，像一本终于读完的书。</p>' +
      '<p style="color:#fff;">你回头看了一眼这 28 周的记录：3 月 14 日凌晨的「转生了()」，下午三点的集合，夜里听声辨位的猫，台风天停不下来的雨，还有那一行「消息已发出，但被对方拒收了」。它们没有变，变的是你——你终于不再试图替其中的任何一句话改写结局。</p>' +
      '<p style="color:#1f2f40;background:rgba(255,255,255,.72);padding:10px;border-radius:4px;">任务栏右下角的时钟跳了一下：06:00。雨林木风的清晨壁纸亮了起来，你听见窗外有鸟叫。把这一页轻轻合上吧——真正的聊天记录已经完整解锁，它只属于你，不再需要任何人替它守门。</p>' +
      '<div class="hg-modal-btns">' +
        '<button class="hg-next-btn" id="hgEndDesk">🖥 打开 XP 桌面 · 自由翻阅全部 28 周记录</button>' +
        '<button class="hg-tb-btn" id="hgEndMap" style="padding:8px 14px;">📅 查看关卡周表</button>' +
      '</div></div>';
  } else {
    html = '<div class="hg-card-modal">' +
      '<div class="hg-muted">NORMAL END · 通关结局</div>' +
      '<h2>📖 已读 · 停在这一页</h2>' +
      '<p>你合上了电脑，窗外的雨还在淅淅沥沥地下。虽然中途你曾因轻信或慌乱弄丢过几簇火苗，但你最终还是走完了全部 28 周。</p>' +
      '<p>聊天记录里没有怪物，只有两个人认真又笨拙地走近过、又错过。所有周的记录都已在你桌面的珊瑚虫QQ 里解锁，它们不会再被上锁了。</p>' +
      '<p class="hg-muted">（真结局提示：在标有「日常温柔回应」的情景里做出善意选择累计 4 次以上，并在终章做出正确选择，可开启真结局「雨停了」。你当前的温柔选择累计次数：' + gentle + '）</p>' +
      '<div class="hg-modal-btns">' +
        '<button class="hg-next-btn" id="hgEndDesk">🖥 打开 XP 桌面 · 自由翻阅全部记录</button>' +
        '<button class="hg-tb-btn" id="hgEndMap" style="padding:8px 14px;">📅 查看关卡周表</button>' +
      '</div></div>';
  }
  openModalHTML(html, trueEnd);
  if (trueEnd) {
    if (rainGain && AC) rainGain.gain.setTargetAtTime(0.01, AC.currentTime, 2.0);
    var ba = document.getElementById("bootMusicAudio");
    if (ba && typeof window.playBootMusic === "function") {
      // 真结局用清晨旋律轻轻响起（绕过 GAME_AUDIO_LOCK）
      window.GAME_AUDIO_LOCK = false;
      window.playBootMusic();
      setTimeout(function() { if (AC && !muted) window.GAME_AUDIO_LOCK = true; }, 31000);
    }
  }
  document.getElementById("hgEndDesk").addEventListener("click", function() { exitToDesktop(LEVELS()[0].monday); });
  document.getElementById("hgEndMap").addEventListener("click", function() { openLevelMap(); });
}

/* ---------------- 关卡周表 ---------------- */
function openLevelMap() {
  var ls = LEVELS(), c = getCleared(), pf = getPerfect();
  var actsOrder = [1, 2, 3, 4, 5, 6, 7];
  var html = '<div class="hg-card-modal" style="width:920px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;">' +
      '<h2 style="margin:0;">📅 记忆周表 · 规则怪谈关卡索引</h2>' +
      '<button class="hg-tb-btn" id="hgMapClose">关闭 ✕</button>' +
    '</div>' +
    '<p class="hg-muted" style="margin-top:8px;">规则：每通过一关，解锁对应那一周的完整聊天记录（在 XP 桌面的珊瑚虫QQ、聊天记录日历中均可翻阅）。' +
      (isDev() ? '<b style="color:#7dffcb;">当前为开发者模式：全部 28 周与全部关卡已开放。</b>' : '当前模式：游戏闯关模式（已解锁 ' + unlockedMondays().length + ' / 28 周）。') + '</p>';
  for (var a = 0; a < actsOrder.length; a++) {
    var actId = actsOrder[a];
    html += '<h3>' + esc((ls.filter(function(x){ return x.act === actId; })[0] || {}).actName || "") + '</h3>';
    html += '<div class="hg-map-grid">';
    for (var i = 0; i < ls.length; i++) {
      var w = ls[i];
      if (w.act !== actId) continue;
      var unl = isWeekUnlocked(w), play = canPlay(w);
      var cls = "hg-wcard" + (!play && !unl ? " locked" : (unl ? "" : " cur"));
      html += '<div class="' + cls + '" data-widx="' + w.idx + '">' +
        '<div class="w-no">第 ' + w.idx + ' 关 / 周</div>' +
        '<div class="w-t">' + (unl || play ? esc(w.title) : "？？？") + '</div>' +
        '<div class="w-d">' + esc(w.startLabel) + '–' + esc(w.endLabel) + '</div>' +
        '<div class="w-st">' + (unl ? ('✓ 已解锁' + (pf[w.idx] ? ' · 无伤✦' : '')) : (play ? '▶ 可挑战' : '🔒 未解锁')) + '</div>' +
        (unl ? '<span class="w-view" data-viewweek="' + w.monday + '">在 XP 桌面看本周 →</span>' : '') +
      '</div>';
    }
    html += '</div>';
  }
  html += '</div>';
  openModalHTML(html, false);
  var slot = document.getElementById("hgModalSlot");
  var ov = slot.firstChild; if (ov) ov.setAttribute("data-map-modal", "1");
  document.getElementById("hgMapClose").addEventListener("click", function() {
    closeModal();
    if (!cur.level || !cur.active) showIdleBackdrop();
  });
  var cards = slot.querySelectorAll("[data-widx]");
  for (var j = 0; j < cards.length; j++) {
    cards[j].addEventListener("click", function(e) {
      var vw = e.target.getAttribute && e.target.getAttribute("data-viewweek");
      if (vw) { e.stopPropagation(); exitToDesktop(vw); return; }
      var idx = parseInt(this.getAttribute("data-widx"), 10);
      var target = null, ls2 = LEVELS();
      for (var k = 0; k < ls2.length; k++) if (ls2[k].idx === idx) target = ls2[k];
      if (!target) return;
      if (!canPlay(target)) {
        sfxScare();
        this.style.transform = "translateX(-3px)";
        setTimeout(function(){ this.style.transform = ""; }, 150);
        return;
      }
      startLevel(idx);
    });
  }
}

/* ---------------- 桌面联动 ---------------- */
function showFloatBtn() {
  if (!floatBtn) {
    floatBtn = document.createElement("div");
    floatBtn.id = "hgFloatBtn";
    document.body.appendChild(floatBtn);
  }
  var nxt = nextPlayableIdx();
  floatBtn.innerHTML = '<span>🔥 怪谈 · 已解锁 ' + unlockedMondays().length + '/28 周</span>' +
    '<button id="hgFResume">' + (isDev() ? "关卡周表" : ("继续第 " + nxt + " 关")) + '</button>' +
    '<button id="hgFMap">周表</button>';
  document.getElementById("hgFResume").addEventListener("click", function() {
    if (floatBtn.parentNode) floatBtn.style.display = "none";
    var root = ensureRoot();
    root.style.display = "flex";
    if (isDev()) { showIdleBackdrop(); openLevelMap(); }
    else if (!cur.level || !cur.active || cur.level.idx !== nxt) startLevel(nxt);
  });
  document.getElementById("hgFMap").addEventListener("click", function() {
    if (floatBtn.parentNode) floatBtn.style.display = "none";
    var root = ensureRoot();
    root.style.display = "flex";
    if (!cur.level) showIdleBackdrop();
    openLevelMap();
  });
  floatBtn.style.display = "flex";
}

function exitToDesktop(monday) {
  clearTimers();
  closeModal();
  var root = ensureRoot();
  root.style.display = "none";
  if (rainGain && AC) rainGain.gain.setTargetAtTime(0.01, AC.currentTime, 0.4);
  if (typeof window.refreshGameWeeks === "function") {
    try { window.refreshGameWeeks(); } catch (e) {}
  }
  if (monday && typeof window.openWeekInChat === "function") {
    try { window.openWeekInChat(monday); } catch (e) {}
  } else if (typeof window.bootCoralQQ === "function") {
    try { window.bootCoralQQ(); } catch (e) {}
  }
  showFloatBtn();
}

function addDevDesktopIcon() {
  if (document.getElementById("hgDevDeskIcon")) return;
  var anchor = document.querySelector(".desk-icon");
  if (!anchor || !anchor.parentNode) return;
  var d = document.createElement("div");
  d.className = "desk-icon"; d.id = "hgDevDeskIcon";
  d.innerHTML = '<div class="ic">🔥</div><div class="lbl">规则怪谈<br>(开发者)</div>';
  d.style.cursor = "pointer";
  anchor.parentNode.insertBefore(d, anchor.nextSibling);
  d.addEventListener("click", function(e) {
    e.stopPropagation();
    startPlay({ openMap: true, fromDevBtn: true });
  });
}

window.HGGame = {
  installFilter: installFilter,
  unlockedMondays: unlockedMondays,
  startPlay: startPlay,
  startLevel: startLevel,
  openLevelMap: function() { ensureRoot().style.display = "flex"; openLevelMap(); },
  showFloatBtn: showFloatBtn,
  addDevDesktopIcon: addDevDesktopIcon,
  isWeekUnlocked: isWeekUnlocked,
  setDevIconAfterBoot: function() {
    var tries = 0;
    var t = setInterval(function() {
      addDevDesktopIcon();
      if (document.getElementById("hgDevDeskIcon") || ++tries > 20) clearInterval(t);
    }, 500);
  }
};
})();
