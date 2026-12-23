(function() {
  var VER = window.PAGES_VER || "";
  var qs = VER ? ("?v=" + VER) : "";

  // preload (download-only, do not execute) app.js so it is instant on unlock
  var lPre = document.createElement("link");
  lPre.rel = "preload";
  lPre.as = "script";
  lPre.href = "app.js" + qs;
  document.head.appendChild(lPre);

  var ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(20,40,80,.55);display:flex;align-items:center;justify-content:center;font-family:Tahoma,'宋体',sans-serif;";
  ov.innerHTML =
    '<div style="width:390px;background:#ece9d8;border:3px solid #0055ea;border-radius:8px 8px 4px 4px;box-shadow:2px 4px 20px rgba(0,0,0,.5);overflow:hidden;">' +
      '<div style="height:28px;background:linear-gradient(to bottom,#0058ee,#3593ff);color:#fff;font-weight:bold;font-size:12px;display:flex;align-items:center;padding:0 8px;">🔐 珊瑚虫QQ - 聊天记录解锁</div>' +
      '<div style="padding:16px 20px;font-size:12px;color:#222;line-height:1.8;">' +
        '<div style="font-weight:bold;color:#00408a;margin-bottom:4px;">这里只有 Ema☆（3225326988）的聊天桌面</div>' +
        '<div id="dlStatus" style="font-size:11px;color:#333;">正在后台预加载聊天数据...</div>' +
        '<div style="height:10px;border:1px solid #7f9db9;background:#fff;margin:5px 0 10px;overflow:hidden;"><div id="dlBar" style="height:100%;width:0%;background:linear-gradient(90deg,#1d6cf0,#5fb0ff);transition:width .15s;"></div></div>' +
        '<div>输入查看密码解锁（数据在你浏览器本地解密）：</div>' +
        '<input type="password" id="pwInput" placeholder="输入查看密码" style="width:100%;margin:8px 0 4px;padding:5px 8px;font-size:14px;border:1px solid #7f9db9;">' +
        '<div id="pwErr" style="color:#c00000;min-height:18px;font-size:11px;"></div>' +
        '<div style="text-align:right;margin-top:2px;"><button id="pwGo" class="xp-btn" style="padding:4px 20px;font-weight:bold;">解锁并启动</button></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(ov);

  var setProgress = function(loaded, total) {
    var bar = document.getElementById("dlBar"), st = document.getElementById("dlStatus");
    if (!bar || !st) return;
    if (total > 0) {
      var pct = Math.min(100, Math.round(loaded * 100 / total));
      bar.style.width = pct + "%";
      st.textContent = "聊天数据预加载：" + pct + "%（" + Math.round(loaded/1024) + "/" + Math.round(total/1024) + " KB）";
    } else {
      st.textContent = "聊天数据预加载中：已下载 " + Math.round(loaded/1024) + " KB";
    }
  };

  var encPromise = fetch("chat_data.enc" + qs).then(function(r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    var total = parseInt(r.headers.get("content-length") || "0", 10);
    if (!r.body || !r.body.getReader) {
      return r.arrayBuffer();
    }
    var reader = r.body.getReader();
    var chunks = [], loaded = 0;
    function pump() {
      return reader.read().then(function(res) {
        if (res.done) {
          var out = new Uint8Array(loaded);
          var pos = 0;
          for (var i = 0; i < chunks.length; i++) { out.set(chunks[i], pos); pos += chunks[i].length; }
          setProgress(loaded, total || loaded);
          return out.buffer;
        }
        chunks.push(res.value);
        loaded += res.value.length;
        setProgress(loaded, total);
        return pump();
      });
    }
    return pump();
  });

  encPromise.then(function(buf) {
    var st = document.getElementById("dlStatus");
    if (st) st.textContent = "聊天数据已就绪（" + Math.round(buf.byteLength / 1024) + " KB，输入密码即可秒开）";
    var bar = document.getElementById("dlBar");
    if (bar) bar.style.width = "100%";
  }).catch(function(e) {
    var st = document.getElementById("dlStatus");
    if (st) st.textContent = "预加载失败：" + e.message + "（解锁时会重试）";
  });

  function gunzip(u8) {
    if (typeof DecompressionStream === "undefined") {
      return Promise.reject(new Error("浏览器不支持解压流，请使用新版 Chrome / Edge"));
    }
    var ds = new DecompressionStream("deflate");
    var stream = new Blob([u8]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer();
  }

  function decryptChat(pw) {
    return Promise.resolve(encPromise).catch(function() {
      return fetch("chat_data.enc" + qs, { cache: "no-store" }).then(function(r) { return r.arrayBuffer(); });
    }).then(function(buf) {
      var all = new Uint8Array(buf);
      var salt = all.slice(0, 16), iv = all.slice(16, 28), ct = all.slice(28);
      var pwBytes = new TextEncoder().encode(pw);
      return crypto.subtle.importKey("raw", pwBytes, "PBKDF2", false, ["deriveKey"]).then(function(base) {
        return crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: salt, iterations: 200000, hash: "SHA-256" },
          base,
          { name: "AES-GCM", length: 256 },
          false,
          ["decrypt"]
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

  function tryUnlock() {
    var inp = document.getElementById("pwInput");
    var err = document.getElementById("pwErr");
    var btn = document.getElementById("pwGo");
    var pw = inp.value;
    if (!pw) { err.textContent = "请输入密码"; return; }
    btn.disabled = true;
    err.textContent = "正在本地解密并加载桌面...";
    decryptChat(pw).then(function(data) {
      window.CHAT_DATA = data;
      window.IS_PAGES = true;
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      var sApp = document.createElement("script");
      sApp.src = "app.js" + qs;
      sApp.onload = function() { if (window.bootCoralQQ) window.bootCoralQQ(); };
      document.body.appendChild(sApp);
    }).catch(function(e) {
      btn.disabled = false;
      err.textContent = "密码不对或数据损坏，请重新输入";
      inp.value = "";
      inp.focus();
    });
  }

  document.getElementById("pwGo").addEventListener("click", tryUnlock);
  document.getElementById("pwInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter") tryUnlock();
  });
  setTimeout(function() { document.getElementById("pwInput").focus(); }, 100);
})();
