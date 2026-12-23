/* 统一入口引导：规则怪谈模式（无需密码，闯关解锁周记录） + 开发者模式（原密码 ema 全量解锁） */
(function() {
  var VER = window.PAGES_VER || "";
  var qs = VER ? ("?v=" + VER) : "";
  var isLocalDataReady = !!(window.CHAT_DATA && window.CHAT_DATA.conversations);

  function gunzip(u8) {
    if (typeof DecompressionStream === "undefined") {
      return Promise.reject(new Error("浏览器不支持解压流，请使用新版 Chrome / Edge"));
    }
    var ds = new DecompressionStream("deflate");
    var stream = new Blob([u8]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer();
  }

  function loadAppScript() {
    return new Promise(function(resolve, reject) {
      if (typeof window.bootCoralQQ === "function") { resolve(); return; }
      var s = document.createElement("script");
      s.src = "app.js" + qs;
      s.onload = function() {
        if (window.bootCoralQQ) { try { window.bootCoralQQ(); } catch (e) {} }
        resolve();
      };
      s.onerror = function() { reject(new Error("app.js 加载失败")); };
      document.body.appendChild(s);
    });
  }

  function loadKeyScript() {
    if (window.HG_GAME_KEY) return Promise.resolve(window.HG_GAME_KEY);
    return new Promise(function(resolve, reject) {
      var s = document.createElement("script");
      s.src = "game_key.js" + qs;
      s.onload = function() {
        if (window.HG_GAME_KEY) resolve(window.HG_GAME_KEY);
        else reject(new Error("游戏密钥加载失败"));
      };
      s.onerror = function() { reject(new Error("game_key.js 加载失败")); };
      document.head.appendChild(s);
    });
  }

  function fetchBuf(url) {
    return fetch(url).then(function(r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    });
  }

  function decryptDevChat(pw) {
    var p = devEncPromise || fetchBuf("chat_data.enc" + qs);
    return p.then(function(buf) {
      var all = new Uint8Array(buf);
      var salt = all.slice(0, 16), iv = all.slice(16, 28), ct = all.slice(28);
      var pwBytes = new TextEncoder().encode(pw);
      return crypto.subtle.importKey("raw", pwBytes, "PBKDF2", false, ["deriveKey"]).then(function(base) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: salt, iterations: 200000, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
        );
      }).then(function(key) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ct);
      });
    }).then(function(comp) {
      return gunzip(new Uint8Array(comp));
    }).then(function(plain) {
      return JSON.parse(new TextDecoder().decode(plain));
    });
  }

  function decryptGameChat() {
    var p = gameEncPromise || fetchBuf("game_chat.enc" + qs);
    return Promise.all([p, loadKeyScript()]).then(function(res) {
      var buf = res[0], keyHex = res[1];
      var all = new Uint8Array(buf);
      var iv = all.slice(0, 12), ct = all.slice(12);
      var keyBytes = new Uint8Array(keyHex.length / 2);
      for (var i = 0; i < keyBytes.length; i++) keyBytes[i] = parseInt(keyHex.substr(i * 2, 2), 16);
      return crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]).then(function(key) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ct);
      });
    }).then(function(comp) {
      return gunzip(new Uint8Array(comp));
    }).then(function(plain) {
      return JSON.parse(new TextDecoder().decode(plain));
    });
  }

  var devEncPromise = null, gameEncPromise = null;
  if (!isLocalDataReady) {
    var lPre = document.createElement("link");
    lPre.rel = "preload"; lPre.as = "script"; lPre.href = "app.js" + qs;
    document.head.appendChild(lPre);
    devEncPromise = fetchBuf("chat_data.enc" + qs);
    gameEncPromise = fetchBuf("game_chat.enc" + qs);
  }

  var unlockedCount = (window.HGGame && window.HGGame.unlockedMondays) ? window.HGGame.unlockedMondays().length : 0;

  var ov = document.createElement("div");
  ov.id = "hgGate";
  ov.innerHTML =
    '<div class="hg-gate-box">' +
      '<div class="hg-gate-title">🌧 雨夜珊瑚虫 · 规则怪谈 — 登录选择</div>' +
      '<div class="hg-gate-body">' +
        '<h2>雨夜珊瑚虫</h2>' +
        '<div class="hg-sub">雨林木风 XP 深夜 · 珊瑚虫QQ 规则怪谈。每一关对应聊天记录里真实的一周：通过一关，解锁一周的完整聊天。</div>' +
        '<div class="hg-mode-card">' +
          '<h3>🌙 规则怪谈模式（无需密码）</h3>' +
          '<p>阅读《深夜珊瑚虫使用守则》，判断每一条深夜消息、撤回与火苗提醒。每通过一关，即在 XP 桌面与日历中永久解锁那一周的聊天记录（共 28 周）。</p>' +
          '<div class="hg-prog-line">当前已解锁聊天记录：' + unlockedCount + ' / 28 周' + (unlockedCount >= 28 ? '（已全部解锁）' : '') + '</div>' +
          '<button class="hg-btn-primary" id="hgStartPlayBtn">' + (unlockedCount > 0 && unlockedCount < 28 ? '▶ 继续规则怪谈' : (unlockedCount >= 28 ? '▶ 进入关卡周表' : '▶ 开始规则怪谈')) + '</button>' +
          (unlockedCount > 0 ? '<button class="hg-btn-sec" id="hgStartMapBtn">记忆周表</button>' : '') +
        '</div>' +
        '<div class="hg-dev-card">' +
          '<div class="hg-dev-title">🔐 开发者模式（原密码版本 · 直接解锁全部记录与 XP 桌面）</div>' +
          '<div>输入查看密码（密码数据在浏览器本地 AES 解密）：</div>' +
          '<div style="margin-top:7px;"><input type="password" id="pwInput" placeholder="输入开发者密码" autocomplete="off"><button id="pwGo">开发者解锁</button></div>' +
          '<div id="pwErr"></div>' +
          '<div class="hg-dl-wrap"><div id="dlBar"></div></div>' +
          '<div id="dlStatus">' + (isLocalDataReady ? '本地聊天数据已就绪（可直接选规则怪谈或开发者模式）' : '后台正在预加载加密数据…') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="hg-gate-foot">提示：规则怪谈模式内容已做敏感信息打码 · 解锁进度保存在当前浏览器 localStorage 中</div>' +
    '</div>';
  document.body.appendChild(ov);

  if (!isLocalDataReady && devEncPromise) {
    Promise.all([devEncPromise, gameEncPromise]).then(function(rs) {
      var st = document.getElementById("dlStatus"), bar = document.getElementById("dlBar");
      if (bar) bar.style.width = "100%";
      if (st) st.textContent = "数据已就绪（怪谈数据包 " + Math.round(rs[1].byteLength / 1024) + " KB · 开发者包 " + Math.round(rs[0].byteLength / 1024) + " KB）";
    }).catch(function(e) {
      var st = document.getElementById("dlStatus");
      if (st) st.textContent = "预加载异常：" + e.message;
    });
  }

  function closeGate() {
    var g = document.getElementById("hgGate");
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  function enterPlay(openMap) {
    var btn = document.getElementById("hgStartPlayBtn");
    btn.disabled = true;
    var oldTxt = btn.textContent;
    btn.textContent = "正在解密本周记忆…";
    window.GAME_AUDIO_LOCK = true;
    var ba = document.getElementById("bootMusicAudio");
    if (ba) { try { ba.pause(); } catch (e) {} }

    var readyP = isLocalDataReady ? Promise.resolve(window.CHAT_DATA) : decryptGameChat();
    readyP.then(function(data) {
      window.CHAT_DATA = data;
      window.GAME_MODE = "play";
      window.HGGame.installFilter();
      closeGate();
      return loadAppScript();
    }).then(function() {
      if (typeof window.refreshGameWeeks === "function") window.refreshGameWeeks();
      if (openMap) {
        window.HGGame.startPlay({ openMap: true });
      } else if (unlockedCount >= 28) {
        window.HGGame.startPlay({ openMap: true });
      } else {
        window.HGGame.startPlay({});
      }
    }).catch(function(e) {
      btn.disabled = false;
      btn.textContent = oldTxt;
      document.getElementById("pwErr").textContent = "加载失败：" + (e && e.message ? e.message : e);
    });
  }

  function tryDevUnlock() {
    var inp = document.getElementById("pwInput");
    var err = document.getElementById("pwErr");
    var btn = document.getElementById("pwGo");
    var pw = inp.value;
    if (!pw) { err.textContent = "请输入开发者密码"; return; }
    btn.disabled = true;
    err.style.color = "#9fd0ff";
    err.textContent = "正在本地解密并加载桌面…";

    var p;
    if (isLocalDataReady) {
      p = pw === "ema" ? Promise.resolve(window.CHAT_DATA) : Promise.reject(new Error("bad pw"));
    } else {
      p = decryptDevChat(pw);
    }
    p.then(function(data) {
      window.CHAT_DATA = data;
      window.GAME_MODE = "dev";
      window.GAME_AUDIO_LOCK = false;
      closeGate();
      return loadAppScript();
    }).then(function() {
      window.GAME_FILTER_CONV = null;
      if (typeof window.refreshGameWeeks === "function") window.refreshGameWeeks();
      if (window.HGGame) {
        window.HGGame.showFloatBtn();
        window.HGGame.setDevIconAfterBoot();
      }
      var ba = document.getElementById("bootMusicAudio");
      if (ba && window.playBootMusic) window.playBootMusic();
    }).catch(function() {
      btn.disabled = false;
      err.style.color = "#ff7f7f";
      err.textContent = "密码不对或数据损坏，请重新输入";
      inp.value = "";
      inp.focus();
    });
  }

  document.getElementById("hgStartPlayBtn").addEventListener("click", function() { enterPlay(false); });
  var mapBtn = document.getElementById("hgStartMapBtn");
  if (mapBtn) mapBtn.addEventListener("click", function() { enterPlay(true); });
  document.getElementById("pwGo").addEventListener("click", tryDevUnlock);
  document.getElementById("pwInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter") tryDevUnlock();
  });
})();
