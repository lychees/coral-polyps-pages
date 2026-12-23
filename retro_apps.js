/* 雨林木风 XP 附加怀旧应用：豪杰超级解霸 3000 + Internet Explorer 6 */
(function() {
  "use strict";

  function esc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function pad2(x) { x = Math.max(0, Math.floor(x || 0)); return (x < 10 ? "0" : "") + x; }
  function fmtTime(sec) { return pad2(Math.floor(sec / 60)) + ":" + pad2(Math.floor(sec % 60)); }

  function mediaData() {
    if (window.CHAT_DATA && window.CHAT_DATA.musicTracks) return window.CHAT_DATA;
    if (window.RETRO_MEDIA_DATA) return window.RETRO_MEDIA_DATA;
    return { musicTracks: [], biliFavorites: [] };
  }

  function createWin(opt) {
    if (window.XPWindowManager && window.XPWindowManager.create) return window.XPWindowManager.create(opt);
    return null;
  }

  /* ==================== 豪杰超级解霸 3000 ==================== */
  var heroAudio = null, heroCurIdx = 0, heroLoopMode = "list";
  var heroBgmWeek = 0, heroLastBgmTrack = -1;
  var heroUI = null, heroWinApi = null, heroToastEl = null;

  function heroTracks() { return mediaData().musicTracks || []; }

  function ensureHeroAudio() {
    if (heroAudio) return heroAudio;
    heroAudio = document.createElement("audio");
    heroAudio.preload = "auto";
    heroAudio.volume = 0.8;
    function fireUI() { if (heroUI) { try { heroUI(); } catch (e) {} } }
    heroAudio.addEventListener("play", fireUI);
    heroAudio.addEventListener("playing", fireUI);
    heroAudio.addEventListener("pause", fireUI);
    heroAudio.addEventListener("ended", function() {
      var tracks = heroTracks();
      if (heroLoopMode === "one") { heroAudio.currentTime = 0; heroAudio.play(); }
      else if (heroLoopMode === "shuffle" && tracks.length) { heroPlayTrack(Math.floor(Math.random() * tracks.length), true); }
      else if (tracks.length) {
        if (heroCurIdx + 1 < tracks.length) heroPlayTrack(heroCurIdx + 1, true);
        else heroPlayTrack(0, false);
      }
      fireUI();
    });
    heroAudio.addEventListener("loadedmetadata", fireUI);
    heroAudio.addEventListener("timeupdate", fireUI);
    heroAudio.addEventListener("error", fireUI);
    return heroAudio;
  }

  function heroTryPauseBootMusic() {
    var ba = document.getElementById("bootMusicAudio");
    if (ba && !ba.paused) { try { ba.pause(); } catch (e) {} }
  }

  function heroPlayTrack(i, autoplay) {
    var tracks = heroTracks();
    if (!tracks.length) return;
    var a = ensureHeroAudio();
    heroCurIdx = ((i % tracks.length) + tracks.length) % tracks.length;
    a.loop = (heroLoopMode === "one");
    a.src = tracks[heroCurIdx].url;
    a.load();
    if (autoplay !== false) {
      heroTryPauseBootMusic();
      var p = a.play();
      if (p && p.catch) p.catch(function() {});
    }
    if (heroUI) heroUI();
  }

  function weeklyCandidates(weekIdx) {
    var tracks = heroTracks(), out = [];
    for (var i = 0; i < tracks.length; i++) {
      var ws = tracks[i].weeks || [];
      if (ws.indexOf(weekIdx) >= 0) out.push(i);
    }
    return out;
  }

  function hideHeroToast() {
    if (heroToastEl && heroToastEl.parentNode) heroToastEl.parentNode.removeChild(heroToastEl);
    heroToastEl = null;
  }

  function showHeroToast(weekIdx, track) {
    hideHeroToast();
    var d = document.createElement("div");
    d.id = "heroBgmToast";
    d.style.cssText = "position:fixed;right:12px;bottom:50px;width:276px;max-width:calc(100vw - 24px);z-index:100000;background:#ece9d8;border:1px solid #0b5cb8;box-shadow:2px 3px 10px rgba(0,0,0,.45);font-family:'宋体',SimSun,sans-serif;font-size:12px;color:#222;border-radius:4px 4px 0 0;overflow:hidden;";
    d.innerHTML =
      '<div style="background:linear-gradient(90deg,#0058ee,#3a93ff);color:#fff;padding:4px 8px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;">' +
        '<span>📀 超级解霸 · 第 ' + weekIdx + ' 周随机 BGM</span>' +
        '<span id="hbtHide" title="收起提示（音乐继续播放）" style="cursor:pointer;padding:0 4px;">✕</span></div>' +
      '<div style="padding:8px 10px;line-height:1.5;">' +
        '<div style="font-weight:bold;color:#0046b8;word-break:break-word;">♪ ' + esc(track.title || "") + '</div>' +
        '<div style="color:#666;font-size:11px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(track.artist || "") + '</div>' +
        '<div style="color:#888;font-size:10.5px;margin-top:3px;">本周聊天出现过的曲目 · 单曲循环 · 音量 42%</div>' +
        '<div style="margin-top:7px;display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button class="xp-btn" id="hbtOpen" style="font-size:11px;padding:2px 8px;">打开解霸</button>' +
          '<button class="xp-btn" id="hbtRe" style="font-size:11px;padding:2px 8px;">🎲 换一首</button>' +
          '<button class="xp-btn" id="hbtStop" style="font-size:11px;padding:2px 8px;">停止 BGM</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    heroToastEl = d;
    d.querySelector("#hbtHide").addEventListener("click", function(e) { e.stopPropagation(); hideHeroToast(); });
    d.querySelector("#hbtOpen").addEventListener("click", function(e) { e.stopPropagation(); openHero({ autoplay: false }); });
    d.querySelector("#hbtRe").addEventListener("click", function(e) { e.stopPropagation(); startWeeklyBgm(weekIdx, true); });
    d.querySelector("#hbtStop").addEventListener("click", function(e) {
      e.stopPropagation();
      heroBgmWeek = 0;
      if (heroAudio) { try { heroAudio.pause(); } catch (err) {} }
      hideHeroToast();
    });
  }

  function startWeeklyBgm(weekIdx, forceReroll) {
    weekIdx = parseInt(weekIdx, 10) || 0;
    if (!weekIdx) return null;
    var cands = weeklyCandidates(weekIdx);
    if (!cands.length) {
      if (heroBgmWeek && heroAudio) { try { heroAudio.pause(); } catch (e) {} }
      heroBgmWeek = 0;
      hideHeroToast();
      return null;
    }
    var ti = cands[Math.floor(Math.random() * cands.length)];
    if (cands.length > 1) {
      for (var k = 0; k < 8 && (ti === heroLastBgmTrack || (forceReroll && ti === heroCurIdx)); k++) {
        ti = cands[Math.floor(Math.random() * cands.length)];
      }
    }
    heroLastBgmTrack = ti;
    heroBgmWeek = weekIdx;
    heroLoopMode = "one";
    var a = ensureHeroAudio();
    a.volume = 0.42;
    heroPlayTrack(ti, true);
    showHeroToast(weekIdx, heroTracks()[ti]);
    return { week: weekIdx, index: ti, title: heroTracks()[ti].title };
  }

  function stopWeeklyBgm() {
    heroBgmWeek = 0;
    if (heroAudio) { try { heroAudio.pause(); } catch (e) {} }
    hideHeroToast();
  }

  function openHero(opts) {
    opts = opts || {};
    var tracks = heroTracks();
    var a = ensureHeroAudio();
    if (heroUI && heroWinApi) {
      if (window.XPWindowManager && window.XPWindowManager.create) window.XPWindowManager.create({ id: "hero" });
      if (opts.trackIdx != null) heroPlayTrack(opts.trackIdx, true);
      return heroWinApi;
    }
    var body = document.createElement("div");
    body.className = "hero-body";

    if (!tracks.length) {
      body.innerHTML = '<div style="color:#ffcf4a;padding:30px;text-align:center;">暂未载入音乐歌单数据（本地请确认 media_data.js 已加载）</div>';
      heroWinApi = createWin({ id: "hero", title: "豪杰超级解霸 3000", icon: "📀", width: 480, height: 300, body: body });
      return heroWinApi;
    }

    var initVol = Math.round(a.volume * 100);
    body.innerHTML =
      '<div class="hero-banner"><div class="hero-logo">豪杰超级解霸<small>HERO SUPER VCD PLAYER 3000 · YLMF</small></div><div class="hero-cd" id="heroCD"></div></div>' +
      '<div class="hero-screen">' +
        '<div class="hero-lcd-top"><span id="heroTrkLabel">TRK 01/' + pad2(tracks.length) + '</span><span><i class="hero-led-dot" id="heroLed"></i><span id="heroStateTxt">就绪</span></span></div>' +
        '<div class="hero-marquee-wrap"><span class="hero-marquee" id="heroMarq"></span></div>' +
        '<div class="hero-artist" id="heroArtist"></div>' +
        '<div class="hero-lcd-bottom"><div class="hero-time"><span id="heroCurT">00:00</span><small>/ <span id="heroTotT">00:00</span></small></div><canvas class="hero-eq" id="heroEQ" width="180" height="34"></canvas></div>' +
      '</div>' +
      '<input type="range" class="hero-seek" id="heroSeek" min="0" max="1000" value="0" title="播放进度拖动">'
      + '<div class="hero-vol-row"><span>🔊 音量</span><input type="range" class="hero-vol" id="heroVol" min="0" max="100" value="' + initVol + '"><span id="heroVolTxt" style="width:30px;text-align:right;">' + initVol + '</span></div>' +
      '<div class="hero-pad">' +
        '<button class="hero-btn" id="hPrev" title="上一首"><span class="bic">⏮</span>上一曲</button>' +
        '<button class="hero-btn accent" id="hPlay" title="播放"><span class="bic">▶</span>播放</button>' +
        '<button class="hero-btn" id="hPause" title="暂停"><span class="bic">⏸</span>暂停</button>' +
        '<button class="hero-btn" id="hStop" title="停止"><span class="bic">■</span>停止</button>' +
        '<button class="hero-btn" id="hNext" title="下一首"><span class="bic">⏭</span>下一曲</button>' +
        '<button class="hero-btn" id="hListT" title="显示或隐藏曲目清单"><span class="bic">☰</span>曲库</button>' +
      '</div>' +
      '<div class="hero-vol-row" style="justify-content:space-between;margin-top:-2px;">' +
        '<button class="xp-btn" id="hLoop" style="font-size:11px;padding:2px 10px;">循环：列表循环</button>' +
        '<button class="xp-btn" id="hMute" style="font-size:11px;padding:2px 10px;">静音：关</button>' +
        '<span style="color:#9fb1c4;font-size:11px;">单击条目播放 · 共 ' + tracks.length + ' 首</span>' +
      '</div>' +
      '<div class="hero-list-wrap" id="heroListWrap"></div>';

    var seeking = false, eqRAF = null, bars = [];
    for (var b = 0; b < 26; b++) bars.push(2 + Math.random() * 4);

    var listWrap = body.querySelector("#heroListWrap");
    listWrap.innerHTML = tracks.map(function(t, i) {
      return '<div class="hero-trk" data-ti="' + i + '">' +
        '<span class="tno">' + pad2(i + 1) + '</span>' +
        '<span class="tt">' + esc(t.title) + '</span>' +
        '<span class="tsrc">' + esc(t.source || "B站") + '</span></div>';
    }).join("");
    var rowEls = listWrap.querySelectorAll(".hero-trk");
    for (var r = 0; r < rowEls.length; r++) {
      rowEls[r].addEventListener("click", (function(ti) {
        return function() {
          heroBgmWeek = 0; hideHeroToast();
          if (ti === heroCurIdx && !a.paused) a.pause();
          else if (ti === heroCurIdx && a.paused && a.src && a.currentTime > 0) { heroTryPauseBootMusic(); a.play(); }
          else heroPlayTrack(ti, true);
        };
      })(parseInt(rowEls[r].getAttribute("data-ti"), 10)));
    }

    function updateListUI() {
      for (var i = 0; i < rowEls.length; i++) {
        var on = (i === heroCurIdx);
        rowEls[i].className = "hero-trk" + (on ? " on" : "");
        var tno = rowEls[i].querySelector(".tno");
        if (tno) tno.textContent = (on && !a.paused) ? "▶" : pad2(i + 1);
        var tt = rowEls[i].querySelector(".tt");
        if (tt && i === heroCurIdx && a.duration && isFinite(a.duration)) {
          tracks[i].durStr = fmtTime(a.duration);
          tt.innerHTML = esc(tracks[i].title) + ' <span style="color:#7dc992;font-size:10px;">(' + tracks[i].durStr + ')</span>';
        }
      }
    }

    function updateLCD() {
      if (!document.body.contains(body)) return;
      var t = tracks[heroCurIdx] || {};
      body.querySelector("#heroTrkLabel").textContent = "TRK " + pad2(heroCurIdx + 1) + "/" + pad2(tracks.length);
      var marq = (t.title || "") + "   -   " + (t.artist || "") + "      ★      ";
      body.querySelector("#heroMarq").textContent = marq + marq;
      body.querySelector("#heroArtist").textContent = (t.artist || "") + "  ｜  " + (t.note || "");
      body.querySelector("#heroCurT").textContent = fmtTime(a.currentTime || 0);
      var tot = (a.duration && isFinite(a.duration)) ? a.duration : 0;
      body.querySelector("#heroTotT").textContent = tot ? fmtTime(tot) : "--:--";
      body.querySelector("#heroCD").className = "hero-cd" + (!a.paused ? " spinning" : "");
      var led = body.querySelector("#heroLed"), st = body.querySelector("#heroStateTxt");
      if (led && st) {
        if (a.error) { led.className = "hero-led-dot"; st.textContent = "音频载入失败"; }
        else if (!a.paused) { led.className = "hero-led-dot play"; st.textContent = heroBgmWeek ? ("本周 BGM 播放中") : "播放中"; }
        else { led.className = "hero-led-dot pause"; st.textContent = a.currentTime > 0 ? "已暂停" : "就绪"; }
      }
      if (!seeking && a.duration && isFinite(a.duration)) {
        body.querySelector("#heroSeek").value = Math.round(a.currentTime * 1000 / a.duration);
      }
      updateListUI();
    }

    heroUI = function() {
      if (!document.body.contains(body)) { heroUI = null; return; }
      updateLCD();
      var lb = body.querySelector("#hLoop");
      if (lb) lb.textContent = "循环：" + (heroLoopMode === "list" ? "列表循环" : (heroLoopMode === "one" ? "单曲循环" : "随机播放"));
    };

    function clearManualBgm() { heroBgmWeek = 0; hideHeroToast(); }

    body.querySelector("#hPrev").addEventListener("click", function() { clearManualBgm(); heroPlayTrack(heroCurIdx - 1, true); });
    body.querySelector("#hNext").addEventListener("click", function() { clearManualBgm(); heroPlayTrack(heroCurIdx + 1, true); });
    body.querySelector("#hPlay").addEventListener("click", function() {
      if (a.src && a.currentTime > 0 && a.paused) { heroTryPauseBootMusic(); a.play(); updateLCD(); }
      else heroPlayTrack(heroCurIdx, true);
    });
    body.querySelector("#hPause").addEventListener("click", function() { a.pause(); });
    body.querySelector("#hStop").addEventListener("click", function() { clearManualBgm(); a.pause(); a.currentTime = 0; updateLCD(); });
    body.querySelector("#hListT").addEventListener("click", function() {
      listWrap.style.display = listWrap.style.display === "none" ? "" : "none";
    });
    body.querySelector("#hLoop").addEventListener("click", function() {
      heroLoopMode = heroLoopMode === "list" ? "one" : (heroLoopMode === "one" ? "shuffle" : "list");
      a.loop = (heroLoopMode === "one");
      heroUI();
    });
    body.querySelector("#hMute").addEventListener("click", function() {
      a.muted = !a.muted;
      this.textContent = "静音：" + (a.muted ? "开" : "关");
    });
    body.querySelector("#heroSeek").addEventListener("input", function() {
      seeking = true;
      if (a.duration && isFinite(a.duration)) body.querySelector("#heroCurT").textContent = fmtTime(a.duration * this.value / 1000);
    });
    body.querySelector("#heroSeek").addEventListener("change", function() {
      if (a.duration && isFinite(a.duration)) a.currentTime = a.duration * this.value / 1000;
      seeking = false;
    });
    body.querySelector("#heroVol").addEventListener("input", function() {
      a.volume = this.value / 100;
      body.querySelector("#heroVolTxt").textContent = this.value;
      a.muted = false; body.querySelector("#hMute").textContent = "静音：关";
    });

    // Spectrum EQ animation
    var cv = body.querySelector("#heroEQ"), ctx = cv.getContext("2d");
    function loopEQ() {
      if (!document.body.contains(cv)) { eqRAF = null; return; }
      ctx.clearRect(0, 0, cv.width, cv.height);
      var active = !a.paused && !a.ended, n = bars.length, bw = cv.width / n;
      for (var i = 0; i < n; i++) {
        if (active) bars[i] = Math.max(3, Math.min(30, bars[i] * 0.7 + Math.random() * 14));
        else bars[i] = Math.max(2, bars[i] * 0.85);
        ctx.fillStyle = bars[i] > 22 ? "#ffcf4a" : "#3dff7c";
        ctx.fillRect(i * bw + 1, cv.height - bars[i], Math.max(2, bw - 2), bars[i]);
      }
      eqRAF = requestAnimationFrame(loopEQ);
    }
    eqRAF = requestAnimationFrame(loopEQ);

    window.HeroPlayTrackAt = function(i) { clearManualBgm(); heroPlayTrack(typeof i === "number" ? i : heroCurIdx, true); };

    var api = createWin({
      id: "hero", title: "豪杰超级解霸 3000 - 雨林木风音乐版", icon: "📀",
      width: 560, height: 650, x: 140, y: 50, body: body,
      status: "豪杰超级解霸 · 支持列表/单曲/随机循环与每周随机 BGM",
      onClose: function() {
        heroUI = null; heroWinApi = null;
        window.HeroPlayTrackAt = null;
        if (!heroBgmWeek) { try { a.pause(); } catch (e) {} }
      }
    });
    heroWinApi = api;

    if (opts.trackIdx != null) {
      heroPlayTrack(opts.trackIdx, true);
    } else if (a.src && !a.paused) {
      heroUI();
    } else if (a.src && a.currentTime > 0) {
      heroTryPauseBootMusic();
      var p0 = a.play();
      if (p0 && p0.catch) p0.catch(function() {});
      heroUI();
    } else {
      heroPlayTrack(heroCurIdx, true);
    }
    return api;
  }

  /* ==================== Internet Explorer 6 ==================== */
  var IE_ICON = '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:#eaf4ff;color:#1368e8;font-weight:900;font-style:italic;text-align:center;line-height:14px;font-size:12px;font-family:Georgia,serif;">e</span>';

    function jumpFavToChat(f) {
    if (!f) return;
    var lv = 0;
    try {
      var weeks = window.HORROR_WEEKS || [];
      var d = f.t ? new Date(f.t * 1000) : new Date(String(f.date || "") + "T12:00:00");
      var dow = (d.getDay() + 6) % 7;
      var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
      var mstr = mon.getFullYear() + "-" + ("0" + (mon.getMonth() + 1)).slice(-2) + "-" + ("0" + mon.getDate()).slice(-2);
      for (var i = 0; i < weeks.length; i++) {
        if (weeks[i].monday === mstr) { lv = weeks[i].idx; break; }
      }
    } catch (e) {}
    var isDev = (window.HGGame && window.HGGame.isDevMode) ? window.HGGame.isDevMode() : (window.GAME_MODE === "dev");
    var cleared = [];
    try { cleared = JSON.parse(localStorage.getItem("hg_cleared_v1") || "[]"); } catch (e) {}
    var isPlay = window.GAME_MODE === "play" || (!window.GAME_MODE && window.HGGame);
    if (lv && isPlay && !isDev && cleared.indexOf(lv) < 0) {
      if (window.confirm("这条分享发布于第 " + lv + " 周对应的关卡（第 " + lv + " 关），该周聊天尚未解锁。\n现在去挑战第 " + lv + " 关吗？")) {
        var hr0 = document.getElementById("hgRoot");
        if (hr0 && hr0.style.display !== "none" && window.HGGame && window.HGGame.hideOverlayForChat) window.HGGame.hideOverlayForChat();
        if (window.HGGame && window.HGGame.playLevel) window.HGGame.playLevel(lv);
      }
      return;
    }
    var hr = document.getElementById("hgRoot");
    if (hr && hr.style.display !== "none" && window.HGGame && window.HGGame.hideOverlayForChat) {
      window.HGGame.hideOverlayForChat();
    }
    if (window.jumpToVideoChat) window.jumpToVideoChat(f.t || 0, f.bvid || "");
  }

function openIE(defaultUrl) {
    var data = mediaData();
    var favs = (data.biliFavorites || []).slice();

    var body = document.createElement("div");
    body.className = "ie-body";
    body.innerHTML =
      '<div class="ie-menu">' +
        '<div class="ie-mi" data-ie-menu="f">文件(F)</div>' +
        '<div class="ie-mi" data-ie-menu="e">编辑(E)</div>' +
        '<div class="ie-mi" data-ie-menu="v">查看(V)</div>' +
        '<div class="ie-mi" id="ieFavMenuBtn" data-ie-menu="a">收藏(A)</div>' +
        '<div class="ie-mi" data-ie-menu="t">工具(T)</div>' +
        '<div class="ie-mi" data-ie-menu="h">帮助(H)</div>' +
        '<div class="ie-menu-dd" id="ieMenuDD"></div>' +
      '</div>' +
      '<div class="ie-toolbar">' +
        '<button class="ie-tbtn" id="ieBack" title="后退"><span class="ti">⬅️</span>后退</button>' +
        '<button class="ie-tbtn" id="ieFwd" title="前进"><span class="ti">➡️</span>前进</button>' +
        '<button class="ie-tbtn" id="ieStop" title="停止"><span class="ti">❌</span>停止</button>' +
        '<button class="ie-tbtn" id="ieRefresh" title="刷新"><span class="ti">🔄</span>刷新</button>' +
        '<button class="ie-tbtn" id="ieHome" title="主页"><span class="ti">🏠</span>主页</button>' +
        '<div class="ie-tsep"></div>' +
        '<button class="ie-tbtn" id="ieFavBtn" title="收藏夹"><span class="ti">⭐</span>收藏夹</button>' +
        '<div class="ie-tsep"></div>' +
        '<button class="ie-tbtn" id="ieUpLv" title="转到百度主页"><span class="ti">🌐</span>百度</button>' +
      '</div>' +
      '<div class="ie-addrbar"><label>地址(D)</label><input class="ie-addr" id="ieAddrInput" value="http://www.baidu.com" spellcheck="false"><button class="ie-go" id="ieGoBtn">转到</button></div>' +
      '<div class="ie-main">' +
        '<div class="ie-favbar" id="ieFavBar">' +
          '<div class="ie-fav-head"><span>⭐ 收藏夹</span><button class="ie-fav-close" id="ieFavClose">×</button></div>' +
          '<input class="ie-fav-search" id="ieFavSearch" placeholder="筛选 B 站收藏标题…">' +
          '<div class="ie-fav-list" id="ieFavList"></div>' +
        '</div>' +
        '<div class="ie-view" id="ieView"></div>' +
      '</div>' +
      '<div class="ie-status">' +
        '<div class="ie-st-c c1"><span>🌐</span><span id="ieStatusTxt" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">完成</span><div class="ie-st-bar" id="ieProgBar"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>' +
        '<div class="ie-st-c c2">🌐 Internet</div>' +
        '<div class="ie-st-c c3">🔒</div>' +
      '</div>';

    var apiRef = null;
    var hist = [], hIdx = -1;
    var favBar = body.querySelector("#ieFavBar"), favList = body.querySelector("#ieFavList"), favSearch = body.querySelector("#ieFavSearch");
    var view = body.querySelector("#ieView"), addrInput = body.querySelector("#ieAddrInput"), statusTxt = body.querySelector("#ieStatusTxt");

    function setStatus(txt, progOn) {
      statusTxt.textContent = txt;
      var cells = body.querySelectorAll("#ieProgBar i");
      for (var i = 0; i < cells.length; i++) cells[i].className = (progOn && i < progOn) ? "on" : "";
    }

    function toggleFavBar(force) {
      var show = force !== undefined ? force : !favBar.classList.contains("show");
      favBar.classList.toggle("show", show);
    }

    function renderFavList(kw) {
      kw = (kw || "").trim().toLowerCase();
      var html = '<div class="ie-fav-folder">📁 B站分享收藏（' + favs.length + ' 个）</div>';
      html += '<a class="ie-fav-item" data-favall="1" style="font-weight:bold;color:#006699;">📂 查看全部收藏索引页</a>';
      var count = 0;
      for (var i = 0; i < favs.length; i++) {
        var f = favs[i];
        var hay = (f.title + " " + (f.owner || "") + " " + (f.date || "") + " " + f.bvid).toLowerCase();
        if (kw && hay.indexOf(kw) < 0) continue;
        count++;
        var shortD = (f.date || "").slice(5);
        html += '<div class="ie-fav-row"><a class="ie-fav-item" data-fvi="' + i + '" title="' + esc(f.title + "（" + (f.owner || "") + " · " + f.date + "）") + '">' + esc(f.title) + (shortD ? ' <span style="color:#8a94a0;text-decoration:none;font-size:10px;">[' + esc(shortD) + ']</span>' : "") + '</a><span class="ie-fav-jbtn" data-fjump="' + i + '" title="跳转到分享这条视频的聊天记录">💬</span></div>';
      }
      html += '<div style="color:#888;font-size:10.5px;padding:6px 4px;">匹配 ' + count + ' / ' + favs.length + ' 条</div>';
      favList.innerHTML = html;
      var items = favList.querySelectorAll("[data-fvi]");
      for (var k = 0; k < items.length; k++) {
        items[k].addEventListener("click", function() {
          var f = favs[parseInt(this.getAttribute("data-fvi"), 10)];
          if (f) navigateBili(f.bvid, f.title, f.page || 1, f.url, f.t);
        });
      }
      var jbtns = favList.querySelectorAll("[data-fjump]");
      for (var j = 0; j < jbtns.length; j++) {
        jbtns[j].addEventListener("click", function(e) {
          e.stopPropagation(); e.preventDefault();
          jumpFavToChat(favs[parseInt(this.getAttribute("data-fjump"), 10)]);
        });
      }
      var allLink = favList.querySelector("[data-favall]");
      if (allLink) allLink.addEventListener("click", function() { navigateFavIndex(); });
    }

    function pushHist(p) {
      hist = hist.slice(0, hIdx + 1);
      hist.push(p);
      hIdx = hist.length - 1;
      syncNavBtns();
    }
    function syncNavBtns() {
      body.querySelector("#ieBack").disabled = hIdx <= 0;
      body.querySelector("#ieFwd").disabled = hIdx >= hist.length - 1;
    }

    var sugSeq = 0;
    var bdTab = "web";
    var BD_LOGO_SVG = '<svg width="28" height="30" viewBox="0 0 40 42" style="vertical-align:middle;margin-right:4px;"><ellipse cx="20" cy="27" rx="10" ry="8.5" fill="#2932e1" transform="rotate(-8 20 27)"/><circle cx="8" cy="16" r="4.2" fill="#2932e1"/><circle cx="15.5" cy="9" r="4.3" fill="#2932e1"/><circle cx="24.5" cy="9" r="4.3" fill="#2932e1"/><circle cx="32" cy="16" r="4.2" fill="#2932e1"/></svg>';
    function baiduLogoHTML(big) {
      return '<span style="display:inline-flex;align-items:center;cursor:pointer;" id="bdLogoHome">' + BD_LOGO_SVG +
        '<span style="font-family:Georgia,serif;font-weight:bold;font-style:italic;color:#2932e1;font-size:' + (big ? "40px" : "24px") + ';letter-spacing:-1px;">Baidu</span>' +
        '<span style="font-family:SimSun,sans-serif;font-weight:bold;color:#e01e2b;font-size:' + (big ? "32px" : "19px") + ';margin-left:5px;letter-spacing:2px;">百度</span></span>';
    }

    function doBaiduSearch(q, openNewTab) {
      q = (q || "").trim();
      if (!q) { navigate({ kind: "baidu", url: "http://www.baidu.com" }); return; }
      var base = bdTab === "tieba" ? "https://tieba.baidu.com/f?kw=" : (bdTab === "zhidao" ? "https://zhidao.baidu.com/search?word=" : "https://www.baidu.com/s?wd=");
      var targetUrl = base + encodeURIComponent(q);
      var pageUrl = "https://www.baidu.com/s?wd=" + encodeURIComponent(q);
      if (openNewTab !== false) {
        try { window.open(targetUrl, "_blank"); } catch (e) {}
      }
      navigate({ kind: "baiduSearch", query: q, url: pageUrl, tabUrl: targetUrl }, true);
    }

    function attachBaiduSearchEvents(rootEl) {
      var inp = rootEl.querySelector(".bd-input");
      var btn = rootEl.querySelector(".bd-search-btn");
      var sugBox = rootEl.querySelector(".bd-sug");
      if (!inp || !btn || !sugBox) return;
      rootEl.querySelectorAll(".bd-tab").forEach(function(t) {
        t.addEventListener("click", function() {
          bdTab = this.getAttribute("data-btab");
          rootEl.querySelectorAll(".bd-tab").forEach(function(x) { x.className = "bd-tab" + (x === t ? " on" : ""); });
        });
      });
      var debTimer = null;
      function renderSugs(arr) {
        if (!arr || !arr.length || document.activeElement !== inp) { sugBox.style.display = "none"; return; }
        var h = "";
        arr.slice(0, 8).forEach(function(w) { h += '<div class="bd-sug-item" data-sugw="' + esc(w) + '">' + esc(w) + '</div>'; });
        sugBox.innerHTML = h;
        sugBox.style.display = "block";
        sugBox.querySelectorAll(".bd-sug-item").forEach(function(it) {
          it.addEventListener("mousedown", function(e) {
            e.preventDefault();
            inp.value = this.getAttribute("data-sugw");
            sugBox.style.display = "none";
            doBaiduSearch(inp.value, true);
          });
        });
      }
      inp.addEventListener("input", function() {
        var v = inp.value.trim();
        clearTimeout(debTimer);
        if (!v) { sugBox.style.display = "none"; return; }
        var local = [];
        favs.forEach(function(f) { if (f.title.toLowerCase().indexOf(v.toLowerCase()) >= 0 && local.length < 3) local.push(f.title.slice(0, 30)); });
        if (local.length) renderSugs(local);
        debTimer = setTimeout(function() {
          var cbName = "__bdJsonpCb" + (++sugSeq);
          var sc = document.createElement("script");
          var done = false;
          function cleanup() { try { delete window[cbName]; } catch (e) { window[cbName] = undefined; } if (sc.parentNode) sc.parentNode.removeChild(sc); }
          window[cbName] = function(obj) {
            if (done) return; done = true;
            renderSugs((obj && obj.s) ? obj.s : []);
            cleanup();
          };
          sc.onerror = function() { if (!done) { done = true; cleanup(); } };
          sc.src = "https://www.baidu.com/su?wd=" + encodeURIComponent(v) + "&cb=" + cbName + "&ie=utf-8";
          document.body.appendChild(sc);
          setTimeout(function() { if (!done) { done = true; cleanup(); } }, 2500);
        }, 220);
      });
      inp.addEventListener("blur", function() { setTimeout(function() { sugBox.style.display = "none"; }, 180); });
      inp.addEventListener("keydown", function(e) {
        if (e.key === "Enter") { e.preventDefault(); sugBox.style.display = "none"; doBaiduSearch(inp.value, true); }
        if (e.key === "Escape") sugBox.style.display = "none";
      });
      btn.addEventListener("click", function() { sugBox.style.display = "none"; doBaiduSearch(inp.value, true); });
    }

    function renderBaiduHome(query, tabUrlOverride) {
      query = query || "";
      var isRes = !!query;
      view.innerHTML = "";
      var wrap = document.createElement("div");
      wrap.className = "bd-page" + (isRes ? " res" : "");
      var tabs = [["web", "网页"], ["tieba", "贴吧"], ["zhidao", "知道"], ["mp3", "MP3"], ["image", "图片"]];
      var tabsHtml = tabs.map(function(t) { return '<span class="bd-tab' + (bdTab === t[0] ? " on" : "") + '" data-btab="' + t[0] + '">' + t[1] + "</span>"; }).join("");
      if (!isRes) {
        var hotWords = ["月光水岸", "弯弯的月亮", "爱你是我的秘密", "春日影", "一等星", "Seattle物语", "爱的真迹", "携帯恋話"];
        wrap.innerHTML =
          '<div class="bd-top-links"><span>新闻</span><span>hao123</span><span>地图</span><span>贴吧</span><span>视频</span><span>图片</span><span>百科</span><span>更多 »</span></div>' +
          '<div class="bd-center">' +
            '<div style="margin-bottom:14px;">' + baiduLogoHTML(true) + '</div>' +
            '<div class="bd-tabs">' + tabsHtml + '</div>' +
            '<div class="bd-input-row"><div class="bd-input-wrap"><input class="bd-input" value="' + esc(query) + '" placeholder="请输入搜索关键词"><div class="bd-sug"></div></div><button class="bd-search-btn">百度一下</button></div>' +
            '<div class="bd-sub-links"><span>把百度设为主页</span><span>关于百度</span><span>About Baidu</span></div>' +
            '<div class="bd-hot-box"><div class="bd-hot-title">🔥 怀旧点歌台 · 聊天热曲</div>' +
              hotWords.map(function(w, i) { return '<a class="bd-hot-link" data-hw="' + esc(w) + '"><b>' + (i + 1) + '.</b> ' + esc(w) + '</a>'; }).join('') +
            '</div>' +
          '</div>' +
          '<div class="bd-foot">©2006–2026 Baidu · 雨林木风 XP 内嵌纪念版（内置页面，永不出现 refused to connect）</div>';
        view.appendChild(wrap);
        attachBaiduSearchEvents(wrap);
        wrap.querySelectorAll("[data-hw]").forEach(function(a) {
          a.addEventListener("click", function() { doBaiduSearch(this.getAttribute("data-hw"), true); });
        });
        var lh = wrap.querySelector("#bdLogoHome");
        if (lh) lh.addEventListener("click", function() { navigate({ kind: "baidu", url: "http://www.baidu.com" }); });
        setStatus("完成", 10);
        if (apiRef) apiRef.setTitle("百度一下，你就知道 - Microsoft Internet Explorer");
      } else {
        var baseT = tabUrlOverride || ("https://www.baidu.com/s?wd=" + encodeURIComponent(query));
        wrap.innerHTML =
          '<div class="bd-res-top"><div>' + baiduLogoHTML(false) + '</div>' +
            '<div class="bd-res-sbox"><div class="bd-input-wrap"><input class="bd-input" value="' + esc(query) + '"><div class="bd-sug"></div></div><button class="bd-search-btn">百度一下</button></div>' +
          '</div>' +
          '<div class="bd-res-tabs">' + tabsHtml + '</div>' +
          '<div class="bd-res-body">' +
            '<div class="bd-tip">已为您在浏览器新标签页打开真实百度搜索（新标签页不受跨域内嵌限制）。若未弹出，请点击：<a href="' + esc(baseT) + '" target="_blank">在新标签页查看「' + esc(query) + '」的完整百度搜索结果 ↗</a></div>' +
            '<div class="bd-sec-h">📂 收藏夹内匹配「' + esc(query) + '」的 B 站视频（可直接在 IE 内播放）</div><div id="bdResFavs"></div>' +
            '<div class="bd-sec-h" style="margin-top:12px;">🎵 曲库中匹配的歌曲</div><div id="bdResTracks" style="font-size:12px;"></div>' +
          '</div>';
        view.appendChild(wrap);
        attachBaiduSearchEvents(wrap);
        var lh2 = wrap.querySelector("#bdLogoHome");
        if (lh2) lh2.addEventListener("click", function() { navigate({ kind: "baidu", url: "http://www.baidu.com" }); });
        var ql = query.toLowerCase();
        var favHits = favs.filter(function(f) { return (f.title + " " + (f.owner || "")).toLowerCase().indexOf(ql) >= 0; });
        var fDiv = wrap.querySelector("#bdResFavs");
        if (favHits.length) {
          fDiv.innerHTML = favHits.slice(0, 8).map(function(f) {
            var idx = favs.indexOf(f);
            return '<div class="bd-res-item"><a href="javascript:void(0)" data-bfav="' + idx + '">' + esc(f.title) + '</a><div class="bd-res-url">www.bilibili.com  ·  ' + esc(f.owner || "") + '  ·  ' + esc(f.date || "") + '</div></div>';
          }).join('');
          fDiv.querySelectorAll("[data-bfav]").forEach(function(a) {
            a.addEventListener("click", function() { var f = favs[parseInt(this.getAttribute("data-bfav"), 10)]; navigateBili(f.bvid, f.title, f.page || 1, f.url, f.t); });
          });
        } else fDiv.innerHTML = '<div style="font-size:12px;color:#888;">收藏夹中暂无标题包含该词的 B 站视频。</div>';
        var tracks = (mediaData().musicTracks || []);
        var tHits = tracks.filter(function(t) { return (t.title + " " + (t.artist || "")).toLowerCase().indexOf(ql) >= 0; });
        var tDiv = wrap.querySelector("#bdResTracks");
        tDiv.innerHTML = tHits.length ? tHits.map(function(t) {
          return '<div style="padding:3px 0;color:#0057b8;">🎵 ' + esc(t.title) + ' — ' + esc(t.artist || "") + ' <a href="javascript:void(0)" data-bplay="' + esc(t.url) + '" style="color:#008000;text-decoration:underline;margin-left:6px;">在超级解霸播放</a></div>';
        }).join('') : '<span style="color:#888;">曲库暂无匹配。</span>';
        tDiv.querySelectorAll("[data-bplay]").forEach(function(a) {
          a.addEventListener("click", function() { window.RetroApps.playTrackAt(this.getAttribute("data-bplay")); });
        });
        setStatus("完成 · 已在新标签页打开真实百度搜索", 10);
        if (apiRef) apiRef.setTitle(query + "_百度搜索 - Microsoft Internet Explorer");
      }
    }

    function renderBiliPage(bvid, title, page, extUrl, ts) {
      view.innerHTML = "";
      var wrap = document.createElement("div");
      wrap.className = "ie-bili-page";
      var p = page || 1;
      var embed = "https://player.bilibili.com/player.html?bvid=" + encodeURIComponent(bvid) + "&page=" + p + "&autoplay=0";
      var ext = extUrl || ("https://www.bilibili.com/video/" + bvid + (p > 1 ? "?p=" + p : ""));
      wrap.innerHTML =
        '<div class="ie-bili-head"><span>📺 哔哩哔哩 · 收藏视频</span><span style="font-size:11px;font-weight:normal;">收藏夹内嵌播放</span></div>' +
        '<div class="ie-bili-sub"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%;">' + esc(title || bvid) + '</span><span style="white-space:nowrap;"><a href="javascript:void(0)" id="ieBiliJumpChat" style="margin-right:10px;">💬 分享消息位置</a><a href="' + esc(ext) + '" target="_blank">原站打开 ↗</a></span></div>' +
        '<div style="flex:none;background:#fff8d6;border-bottom:1px solid #e2d48a;color:#7a5b00;font-size:11px;padding:3px 10px;font-family:宋体,SimSun,sans-serif;">🔊 已默认开启声音（未静音）：点击播放器左下角 ▶ 或画面即可有声播放（B 站自动播放会强制静音，故改为点击播放）。</div>';
      var fr = document.createElement("iframe");
      fr.className = "ie-frame";
      fr.src = embed;
      fr.allowFullscreen = true;
      fr.setAttribute("scrolling", "no");
      setStatus("点击播放器 ▶ 即可有声播放（已默认非静音）", 5);
      fr.addEventListener("load", function() { setStatus("完成 · 点击播放器 ▶ 有声播放（当前未静音）", 10); });
      wrap.appendChild(fr);
      view.appendChild(wrap);
      var bj = wrap.querySelector("#ieBiliJumpChat");
      if (bj) bj.addEventListener("click", function(e) {
        e.preventDefault();
        var target = null;
        for (var i = 0; i < favs.length; i++) if (favs[i].bvid === bvid && ts && favs[i].t === ts) { target = favs[i]; break; }
        if (!target) for (var j = 0; j < favs.length; j++) if (favs[j].bvid === bvid) { target = favs[j]; break; }
        if (target) jumpFavToChat(target);
        else if (window.jumpToVideoChat && ts) window.jumpToVideoChat(ts, bvid);
      });
      if (apiRef) apiRef.setTitle((title || bvid).slice(0, 60) + " - Microsoft Internet Explorer");
    }

    function renderFavIndex() {
      view.innerHTML = "";
      var wrap = document.createElement("div");
      wrap.className = "ie-bili-page";
      var html = '<div class="ie-bili-head"><span>⭐ 收藏夹 - B站分享视频索引</span><span style="font-size:11px;font-weight:normal;">共 ' + favs.length + ' 个分享视频</span></div>' +
        '<div style="flex:1;overflow-y:auto;background:#fff;padding:10px 14px;font-family:\'宋体\',SimSun,sans-serif;">' +
        '<h3 style="color:#0b5cb8;margin:2px 0 8px;font-size:15px;">收藏夹链接列表（来自聊天记录中分享过的哔哩哔哩视频）</h3>' +
        '<p style="color:#666;font-size:11px;margin:0 0 10px;">点击蓝色标题在 IE 内直接播放；点右侧 <b style="color:#d35400;">💬 聊天位置</b> 直接跳到珊瑚虫QQ里分享该视频的原始消息。</p>';
      favs.forEach(function(f, i) {
        html += '<div style="padding:3px 0;border-bottom:1px dotted #d8e6f7;font-size:12px;display:flex;align-items:center;gap:6px;">' +
          '<span style="color:#999;width:28px;flex:none;">' + (i + 1) + '.</span>' +
          '<a href="javascript:void(0)" data-ix="' + i + '" style="color:#0033cc;text-decoration:underline;font-weight:bold;flex:1;min-width:0;">' + esc(f.title) + '</a>' +
          '<span style="color:#888;font-size:10.5px;white-space:nowrap;">' + esc(f.owner || "") + ' · ' + esc(f.date || "") + '</span>' +
          '<a href="javascript:void(0)" data-ixj="' + i + '" title="跳转到分享这条视频的聊天记录" style="color:#d35400;text-decoration:underline;font-size:11px;white-space:nowrap;font-weight:bold;">💬 聊天位置</a></div>';
      });
      html += '</div>';
      wrap.innerHTML = html;
      wrap.querySelectorAll("[data-ixj]").forEach(function(a) {
        a.addEventListener("click", function(e) {
          e.stopPropagation(); e.preventDefault();
          jumpFavToChat(favs[parseInt(this.getAttribute("data-ixj"), 10)]);
        });
      });
      var links = wrap.querySelectorAll("[data-ix]");
      for (var k = 0; k < links.length; k++) links[k].addEventListener("click", function() {
        var f = favs[parseInt(this.getAttribute("data-ix"), 10)];
        navigateBili(f.bvid, f.title, f.page || 1, f.url, f.t);
      });
      view.appendChild(wrap);
      if (apiRef) apiRef.setTitle("收藏夹 - B站分享收藏 - Microsoft Internet Explorer");
      setStatus("完成", 10);
    }

    function renderExternal(url, title) {
      view.innerHTML = "";
      var bar = document.createElement("div");
      bar.className = "ie-extbar";
      bar.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">外部网页（若对方禁止内嵌请点右侧新窗口打开）</span><a href="' + esc(url) + '" target="_blank">新窗口打开 ↗</a>';
      view.appendChild(bar);
      var f = document.createElement("iframe");
      f.className = "ie-frame";
      f.src = url;
      f.addEventListener("load", function() { setStatus("完成", 10); });
      view.appendChild(f);
      setStatus("正在打开网页 " + url + " ...", 4);
      if (apiRef) apiRef.setTitle((title || url).slice(0, 50) + " - Microsoft Internet Explorer");
    }

    function navigate(p, pushToHist) {
      if (pushToHist !== false) pushHist(p);
      addrInput.value = p.url;
      if (p.kind === "baidu") renderBaiduHome("");
      else if (p.kind === "baiduSearch") renderBaiduHome(p.query, p.tabUrl);
      else if (p.kind === "bili") renderBiliPage(p.bvid, p.title, p.page || 1, p.extUrl, p.ts);
      else if (p.kind === "favindex") renderFavIndex();
      else renderExternal(p.url, p.title);
      closeDD();
    }

    function navigateBili(bvid, title, page, extUrl, ts) {
      navigate({ kind: "bili", bvid: bvid, title: title, page: page || 1, extUrl: extUrl, ts: ts || 0, url: extUrl || ("https://www.bilibili.com/video/" + bvid) });
    }
    function navigateFavIndex() { navigate({ kind: "favindex", url: "about:favorites-bilibili" }); }

    function parseAddrInput(raw) {
      var s = (raw || "").trim();
      if (!s) return { kind: "baidu", url: "http://www.baidu.com" };
      if (s === "about:favorites-bilibili") return { kind: "favindex", url: s };
      var mBV = s.match(/BV[0-9A-Za-z]{10}/);
      if (mBV && (s.indexOf("bilibili") >= 0 || /^BV/.test(s))) {
        var tObj = null;
        for (var i = 0; i < favs.length; i++) if (favs[i].bvid === mBV[0]) { tObj = favs[i]; break; }
        return { kind: "bili", bvid: mBV[0], title: tObj ? tObj.title : mBV[0], page: 1, url: "https://www.bilibili.com/video/" + mBV[0] };
      }
      if (/b23\.tv\//.test(s)) {
        // 外链短链直接在新窗口打开并提示，避免跨域跳转不可读
        window.open(s.startsWith("http") ? s : "https://" + s, "_blank");
        return { kind: "external", url: "https://www.baidu.com", title: "百度" };
      }
      if (/^(https?:\/\/)?([a-z0-9-]+\.)+(com|cn|net|org|tv|edu|gov|me|io|cc)([/:?#]|$)/i.test(s)) {
        var url = /^https?:\/\//i.test(s) ? s : "http://" + s;
        if (/^(https?:\/\/)?(www\.)?baidu\.com\/?$/.test(url)) return { kind: "baidu", url: "http://www.baidu.com" };
        if (/baidu\.com\/s/i.test(url) && /[?&]wd=/.test(url)) {
          try {
            var wdq = decodeURIComponent((url.match(/[?&]wd=([^&]+)/) || [])[1] || "").replace(/\+/g, " ");
            return { kind: "baiduSearch", query: wdq, url: url, tabUrl: url };
          } catch (e) {}
        }
        return { kind: "external", url: url, title: url };
      }
      // 否则当作百度关键词搜索
      return { kind: "external", url: "https://www.baidu.com/s?wd=" + encodeURIComponent(s), title: s + " - 百度搜索" };
    }

    // 收藏下拉菜单
    var dd = body.querySelector("#ieMenuDD");
    function closeDD() { dd.classList.remove("open"); body.querySelector("#ieFavMenuBtn").classList.remove("open"); }
    function openDD(kind) {
      body.querySelector("#ieFavMenuBtn").classList.add("open");
      var html = "";
      if (kind === "a") {
        var on = favBar.classList.contains("show") ? "✓ " : "";
        html += '<div class="ie-dd-item" data-dd="togglefav"><span class="di-ic">⭐</span>' + on + '收藏夹栏</div>';
        html += '<div class="ie-dd-item" data-dd="home"><span class="di-ic">🏠</span>设为默认主页（百度）</div><div style="border-top:1px solid #ccc;margin:2px 0;"></div>';
        for (var i = 0; i < Math.min(12, favs.length); i++) {
          html += '<div class="ie-dd-item" data-ddi="' + i + '"><span class="di-ic">⭐</span>' + esc(favs[i].title.slice(0, 22)) + '</div>';
        }
        html += '<div style="border-top:1px solid #ccc;margin:2px 0;"></div><div class="ie-dd-item" data-dd="allfav"><span class="di-ic">📂</span>显示全部收藏索引（' + favs.length + ' 项）…</div>';
      } else {
        html += '<div class="ie-dd-item" data-dd="home"><span class="di-ic">🏠</span>回到主页（百度）</div>';
        if (kind === "h") html += '<div class="ie-dd-item" data-dd="about"><span class="di-ic">ℹ️</span>关于 Internet Explorer</div>';
      }
      dd.innerHTML = html;
      dd.classList.add("open");
      dd.querySelectorAll("[data-ddi]").forEach(function(el) {
        el.addEventListener("click", function(e) { e.stopPropagation(); var f = favs[parseInt(this.getAttribute("data-ddi"), 10)]; navigateBili(f.bvid, f.title, f.page || 1, f.url, f.t); });
      });
      dd.querySelectorAll("[data-dd]").forEach(function(el) {
        el.addEventListener("click", function(e) {
          e.stopPropagation();
          var k = this.getAttribute("data-dd");
          if (k === "togglefav") toggleFavBar();
          else if (k === "home") navigate({ kind: "baidu", url: "http://www.baidu.com" });
          else if (k === "allfav") navigateFavIndex();
          else if (k === "about") window.alert("Internet Explorer 6.0（雨林木风 XP 怀旧版）\n收藏夹已导入聊天记录里分享的全部哔哩哔哩视频。");
          closeDD();
        });
      });
    }

    body.querySelectorAll("[data-ie-menu]").forEach(function(el) {
      el.addEventListener("click", function(e) {
        e.stopPropagation();
        var k = this.getAttribute("data-ie-menu");
        if (dd.classList.contains("open") && body.querySelector("#ieFavMenuBtn").classList.contains("open") && k === "a") closeDD();
        else openDD(k);
      });
    });
    document.addEventListener("click", function(e) {
      if (!body.contains(e.target)) closeDD();
      else if (!dd.contains(e.target) && e.target !== body.querySelector("#ieFavMenuBtn")) closeDD();
    });

    body.querySelector("#ieFavBtn").addEventListener("click", function() { toggleFavBar(); });
    body.querySelector("#ieFavClose").addEventListener("click", function() { toggleFavBar(false); });
    favSearch.addEventListener("input", function() { renderFavList(this.value); });
    body.querySelector("#ieHome").addEventListener("click", function() { navigate({ kind: "baidu", url: "http://www.baidu.com" }); });
    body.querySelector("#ieUpLv").addEventListener("click", function() { navigate({ kind: "baidu", url: "http://www.baidu.com" }); });
    body.querySelector("#ieBack").addEventListener("click", function() { if (hIdx > 0) { hIdx--; syncNavBtns(); navigate(hist[hIdx], false); } });
    body.querySelector("#ieFwd").addEventListener("click", function() { if (hIdx < hist.length - 1) { hIdx++; syncNavBtns(); navigate(hist[hIdx], false); } });
    body.querySelector("#ieRefresh").addEventListener("click", function() { if (hist[hIdx]) navigate(hist[hIdx], false); });
    body.querySelector("#ieStop").addEventListener("click", function() { view.innerHTML = ""; setStatus("已停止", 0); });
    body.querySelector("#ieGoBtn").addEventListener("click", function() { navigate(parseAddrInput(addrInput.value)); });
    addrInput.addEventListener("keydown", function(e) { if (e.key === "Enter") { e.preventDefault(); navigate(parseAddrInput(addrInput.value)); } });

    renderFavList("");
    var defaultU = defaultUrl || "http://www.baidu.com";
    navigate({ kind: "baidu", url: "http://www.baidu.com" });  // 默认主页：百度
    if (defaultU !== "http://www.baidu.com") navigate(parseAddrInput(defaultU));

    var api = createWin({
      id: "ie", title: "Microsoft Internet Explorer", icon: IE_ICON,
      width: 800, height: 580, x: 90, y: 35, body: body,
      onClose: function() { closeDD(); }
    });
    apiRef = api;
    api.setTitle("百度一下，你就知道 - Microsoft Internet Explorer");
    return api;
  }

  window.RetroApps = {
    openHero: openHero,
    openIE: openIE,
    startWeeklyBgm: startWeeklyBgm,
    stopWeeklyBgm: stopWeeklyBgm,
    weeklyCandidates: weeklyCandidates,
    heroStatus: function() {
      return { trackIdx: heroCurIdx, playing: !!(heroAudio && !heroAudio.paused), src: heroAudio ? heroAudio.src : "", loopMode: heroLoopMode, bgmWeek: heroBgmWeek, volume: heroAudio ? heroAudio.volume : 0 };
    },
    playTrackAt: function(arg) {
      var md = heroTracks(), found = -1;
      for (var i = 0; i < md.length; i++) if (md[i].url === arg) { found = i; break; }
      heroBgmWeek = 0; hideHeroToast();
      if (found >= 0) {
        if (heroUI && heroWinApi) heroPlayTrack(found, true);
        else openHero({ trackIdx: found });
      } else {
        openHero();
      }
    }
  };
})();
