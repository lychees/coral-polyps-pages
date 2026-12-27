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

  var LANGS = {
    zh: {
      name: "简体中文", langLabel: "语言",
      title: "🌧 雨夜珊瑚虫 · 规则怪谈 — 登录选择", h2: "雨夜珊瑚虫",
      sub: "雨林木风 XP 深夜 · 珊瑚虫QQ 规则怪谈。每一关对应聊天记录里真实的一周：通过一关，解锁一周的完整聊天。",
      playH3: "🌙 规则怪谈模式（无需密码）",
      playP: "阅读《深夜珊瑚虫使用守则》，判断每一条深夜消息、撤回与火苗提醒。每通过一关，即在 XP 桌面与日历中永久解锁那一周的聊天记录（共 28 周）。",
      progPre: "当前已解锁聊天记录：", progUnit: " / 28 周", allUnlocked: "（已全部解锁）",
      btnCont: "▶ 继续规则怪谈", btnMapEnter: "▶ 进入关卡周表", btnStart: "▶ 开始规则怪谈", btnMap: "记忆周表",
      devTitle: "🔐 开发者模式（原密码版本 · 直接解锁全部记录与 XP 桌面）",
      pwLabel: "输入查看密码（密码数据在浏览器本地 AES 解密）：", pwPh: "输入开发者密码", pwGo: "开发者解锁",
      dlLocal: "本地聊天数据已就绪（可直接选规则怪谈或开发者模式）", dlPreload: "后台正在预加载加密数据…",
      dlReady: "数据已就绪（怪谈数据包 {g} KB · 开发者包 {d} KB）", dlErr: "预加载异常：{m}",
      foot: "提示：规则怪谈模式内容已做敏感信息打码 · 解锁进度保存在当前浏览器 localStorage 中",
      decrypting: "正在解密本周记忆…", loadFail: "加载失败：{m}", pwEmpty: "请输入开发者密码",
      decryptingDesk: "正在本地解密并加载桌面…", badPw: "密码不对或数据损坏，请重新输入"
    },
    ja: {
      name: "日本語", langLabel: "言語",
      title: "🌧 雨夜コーラルポリプス · ルール怪談 — ログイン", h2: "雨夜コーラルポリプス",
      sub: "雨林木風 XP の深夜・コーラル虫QQ ルール怪談。各ステージはチャット履歴の実際の1週間に対応し、クリアするとその週のチャット記録がすべて解放されます。",
      playH3: "🌙 ルール怪談モード（パスワード不要）",
      playP: "『深夜コーラルポリプス使用守則』を読み、深夜のメッセージ・撤回・火花の通知を見極めてください。ステージをクリアするたびに、XP デスクトップとカレンダーにその週のチャット履歴（全28週）が永久に解放されます。",
      progPre: "現在解放済みのチャット履歴：", progUnit: " / 28 週", allUnlocked: "（全て解放済み）",
      btnCont: "▶ ルール怪談を続ける", btnMapEnter: "▶ ステージ週一覧へ", btnStart: "▶ ルール怪談を始める", btnMap: "記憶の週表",
      devTitle: "🔐 開発者モード（従来のパスワード版・全記録と XP デスクトップを即時解放）",
      pwLabel: "閲覧パスワードを入力（ブラウザ内で AES 復号されます）：", pwPh: "開発者パスワードを入力", pwGo: "開発者として解除",
      dlLocal: "ローカルチャットデータの準備完了（どちらのモードも選択可能）", dlPreload: "バックグラウンドで暗号データを事前読み込み中…",
      dlReady: "データ準備完了（怪談パック {g} KB · 開発者パック {d} KB）", dlErr: "事前読み込みエラー：{m}",
      foot: "注意：ルール怪談モードの内容は個人情報が伏せ字処理されています · 進行状況はこのブラウザの localStorage に保存されます",
      decrypting: "今週の記憶を復号中…", loadFail: "読み込み失敗：{m}", pwEmpty: "開発者パスワードを入力してください",
      decryptingDesk: "ローカルで復号してデスクトップを読み込み中…", badPw: "パスワードが違うかデータが破損しています。再度入力してください"
    },
    en: {
      name: "English", langLabel: "Language",
      title: "🌧 Rainy Night Coral · Rules Horror — Login", h2: "Rainy Night Coral",
      sub: "Late night on YLMF XP · Coral QQ rules horror. Each level corresponds to a real week in the chat history: clear a level to unlock that week's full chat.",
      playH3: "🌙 Rules Horror Mode (No password required)",
      playP: "Read the \"Late Night Coral User Manual\", judge midnight messages, recalls, and streak reminders. Each cleared level permanently unlocks that week's chat records on the XP desktop and calendar (28 weeks total).",
      progPre: "Unlocked chat records: ", progUnit: " / 28 weeks", allUnlocked: " (all unlocked)",
      btnCont: "▶ Continue Rules Horror", btnMapEnter: "▶ Open Level Week Map", btnStart: "▶ Start Rules Horror", btnMap: "Memory Week Map",
      devTitle: "🔐 Developer Mode (Original password version · Unlocks all records & XP desktop)",
      pwLabel: "Enter viewing password (data is decrypted locally with AES in your browser):", pwPh: "Enter developer password", pwGo: "Developer Unlock",
      dlLocal: "Local chat data ready (choose Rules Horror or Developer mode directly)", dlPreload: "Preloading encrypted data in the background…",
      dlReady: "Data ready (horror pack {g} KB · developer pack {d} KB)", dlErr: "Preload error: {m}",
      foot: "Note: Sensitive info in Rules Horror mode is masked · Progress is saved in this browser's localStorage",
      decrypting: "Decrypting this week's memories…", loadFail: "Load failed: {m}", pwEmpty: "Please enter the developer password",
      decryptingDesk: "Decrypting locally and loading desktop…", badPw: "Wrong password or corrupted data, please try again"
    },
    fr: {
      name: "Français", langLabel: "Langue",
      title: "🌧 Corail Nocturne · Règles d'Horreur — Connexion", h2: "Corail de Nuit Pluvieuse",
      sub: "Nuit sur YLMF XP · Jeu d'horreur aux règles sur Coral QQ. Chaque niveau correspond à une semaine réelle de l'historique : réussissez un niveau pour débloquer la semaine complète.",
      playH3: "🌙 Mode Règles d'Horreur (Sans mot de passe)",
      playP: "Lisez le « Manuel d'utilisation du corail nocturne », analysez les messages nocturnes, messages retirés et rappels de flamme. Chaque niveau réussi débloque définitivement une semaine d'historique sur le bureau XP et le calendrier (28 semaines au total).",
      progPre: "Historique débloqué : ", progUnit: " / 28 semaines", allUnlocked: " (tout débloqué)",
      btnCont: "▶ Continuer le jeu", btnMapEnter: "▶ Carte des semaines", btnStart: "▶ Commencer le jeu", btnMap: "Carte des mémoires",
      devTitle: "🔐 Mode Développeur (Version par mot de passe · Débloque tout et le bureau XP)",
      pwLabel: "Entrez le mot de passe (données déchiffrées localement en AES dans votre navigateur) :", pwPh: "Mot de passe développeur", pwGo: "Déverrouiller",
      dlLocal: "Données locales prêtes (choisissez directement le mode de jeu ou développeur)", dlPreload: "Préchargement des données chiffrées en arrière-plan…",
      dlReady: "Données prêtes (pack jeu {g} Ko · pack dev {d} Ko)", dlErr: "Erreur de préchargement : {m}",
      foot: "Astuce : les infos sensibles du mode jeu sont masquées · La progression est enregistrée dans le localStorage du navigateur",
      decrypting: "Déchiffrement des souvenirs de la semaine…", loadFail: "Échec du chargement : {m}", pwEmpty: "Veuillez saisir le mot de passe développeur",
      decryptingDesk: "Déchiffrement local et chargement du bureau…", badPw: "Mot de passe incorrect ou données corrompues, veuillez réessayer"
    },
    ru: {
      name: "Русский", langLabel: "Язык",
      title: "🌧 Дождливый коралл · Хоррор правил — Вход", h2: "Дождливый коралл",
      sub: "Глубокая ночь в YLMF XP · хоррор правил в Coral QQ. Каждый уровень соответствует реальной неделе переписки: пройдите уровень, чтобы открыть всю переписку за эту неделю.",
      playH3: "🌙 Режим хоррора правил (без пароля)",
      playP: "Прочитайте «Правила пользования кораллами», определяйте ночные сообщения, отзывы и уведомления об огоньках. За каждый пройденный уровень одна неделя переписки навсегда открывается на рабочем столе XP и в календаре (всего 28 недель).",
      progPre: "Открыто переписки: ", progUnit: " / 28 недель", allUnlocked: " (всё открыто)",
      btnCont: "▶ Продолжить хоррор", btnMapEnter: "▶ Карта недель", btnStart: "▶ Начать хоррор правил", btnMap: "Таблица памяти",
      devTitle: "🔐 Режим разработчика (версия с паролем · сразу открывает все записи и рабочий стол XP)",
      pwLabel: "Введите пароль просмотра (данные расшифровываются локально через AES в браузере):", pwPh: "Пароль разработчика", pwGo: "Войти как разработчик",
      dlLocal: "Локальные данные готовы (можно выбрать режим игры или разработчика)", dlPreload: "Фоновая предзагрузка зашифрованных данных…",
      dlReady: "Данные готовы (пакет хоррора {g} КБ · пакет разработчика {d} КБ)", dlErr: "Ошибка предзагрузки: {m}",
      foot: "Подсказка: в режиме хоррора личные данные скрыты · Прогресс хранится в localStorage этого браузера",
      decrypting: "Расшифровка памяти этой недели…", loadFail: "Ошибка загрузки: {m}", pwEmpty: "Пожалуйста, введите пароль разработчика",
      decryptingDesk: "Локальная расшифровка и загрузка рабочего стола…", badPw: "Неверный пароль или повреждённые данные, попробуйте ещё раз"
    },
    es: {
      name: "Español", langLabel: "Idioma",
      title: "🌧 Coral Lluvioso · Terror de Reglas — Acceso", h2: "Coral de Noche Lluviosa",
      sub: "Noche en YLMF XP · Terror de reglas en Coral QQ. Cada nivel corresponde a una semana real del historial: supera un nivel para desbloquear toda la semana.",
      playH3: "🌙 Modo Terror de Reglas (Sin contraseña)",
      playP: "Lee el «Manual de uso del coral nocturno», analiza los mensajes de madrugada, retiradas y avisos de llama. Cada nivel superado desbloquea permanentemente esa semana en el escritorio XP y el calendario (28 semanas en total).",
      progPre: "Historial desbloqueado: ", progUnit: " / 28 semanas", allUnlocked: " (todo desbloqueado)",
      btnCont: "▶ Continuar el juego", btnMapEnter: "▶ Mapa de semanas", btnStart: "▶ Empezar el juego", btnMap: "Mapa de memoria",
      devTitle: "🔐 Modo Desarrollador (Versión original con contraseña · Desbloquea todo y el escritorio XP)",
      pwLabel: "Introduce la contraseña (los datos se descifran localmente con AES en tu navegador):", pwPh: "Contraseña de desarrollador", pwGo: "Desbloquear desarrollador",
      dlLocal: "Datos locales listos (puedes elegir el juego o el modo desarrollador directamente)", dlPreload: "Precargando datos cifrados en segundo plano…",
      dlReady: "Datos listos (paquete juego {g} KB · paquete dev {d} KB)", dlErr: "Error de precarga: {m}",
      foot: "Nota: la información sensible del modo juego está oculta · El progreso se guarda en localStorage de este navegador",
      decrypting: "Descifrando los recuerdos de esta semana…", loadFail: "Error al cargar: {m}", pwEmpty: "Introduce la contraseña de desarrollador",
      decryptingDesk: "Descifrando localmente y cargando el escritorio…", badPw: "Contraseña incorrecta o datos dañados, inténtalo de nuevo"
    }
  };

  function escHTML(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var LS_LANG = "hg_gate_lang";
  var curLang = "zh";
  try { var savedL = localStorage.getItem(LS_LANG); if (savedL && LANGS[savedL]) curLang = savedL; } catch (e) {}
  function T() { return LANGS[curLang] || LANGS.zh; }

  var dlState = isLocalDataReady ? { mode: "local", g: 0, d: 0, m: "" } : { mode: "preload", g: 0, d: 0, m: "" };
  var errState = { key: "", arg: "", isInfo: false };
  var busyPlay = false, busyDev = false;

  function formatT(tpl, arg, arg2) {
    return tpl.replace("{m}", arg || "").replace("{g}", arg || "").replace("{d}", arg2 || "");
  }

  function dlText() {
    var t = T();
    if (dlState.mode === "local") return t.dlLocal;
    if (dlState.mode === "ready") return formatT(t.dlReady, dlState.g, dlState.d);
    if (dlState.mode === "err") return formatT(t.dlErr, dlState.m);
    return t.dlPreload;
  }

  function refreshDlUI() {
    var st = document.getElementById("dlStatus"), bar = document.getElementById("dlBar");
    if (st) st.textContent = dlText();
    if (bar) bar.style.width = (dlState.mode === "local" || dlState.mode === "ready") ? "100%" : "0%";
  }

  function refreshErrUI() {
    var err = document.getElementById("pwErr");
    if (!err) return;
    if (!errState.key) { err.textContent = ""; return; }
    var t = T();
    err.style.color = errState.isInfo ? "#9fd0ff" : "#ff7f7f";
    err.textContent = formatT(t[errState.key] || errState.key, errState.arg);
  }

  var ov = document.createElement("div");
  ov.id = "hgGate";
  document.body.appendChild(ov);

  function renderGate() {
    var t = T();
    var oldPw = document.getElementById("pwInput") ? document.getElementById("pwInput").value : "";
    var playTxt = busyPlay ? t.decrypting : (unlockedCount > 0 && unlockedCount < 28 ? t.btnCont : (unlockedCount >= 28 ? t.btnMapEnter : t.btnStart));
    var optsHtml = ["zh", "ja", "en", "fr", "ru", "es"].map(function(k) {
      return '<option value="' + k + '"' + (k === curLang ? " selected" : "") + '>' + escHTML(LANGS[k].name) + '</option>';
    }).join("");
    ov.innerHTML =
      '<div class="hg-gate-box">' +
        '<div class="hg-gate-title"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escHTML(t.title) + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 12px;background:rgba(255,255,255,.05);border-bottom:1px solid #1f3550;font-size:12px;color:#b8d0ea;">' +
          '<span>🌐 ' + escHTML(t.langLabel) + '</span>' +
          '<select id="hgLangSel" style="background:#10263f;color:#e6f1ff;border:1px solid #5787ba;border-radius:3px;padding:3px 8px;font-size:12px;cursor:pointer;outline:none;">' + optsHtml + '</select>' +
        '</div>' +
        '<div class="hg-gate-body">' +
          '<h2>' + escHTML(t.h2) + '</h2>' +
          '<div class="hg-sub">' + escHTML(t.sub) + '</div>' +
          '<div class="hg-mode-card">' +
            '<h3>' + escHTML(t.playH3) + '</h3>' +
            '<p>' + escHTML(t.playP) + '</p>' +
            '<div class="hg-prog-line">' + escHTML(t.progPre + unlockedCount + t.progUnit + (unlockedCount >= 28 ? t.allUnlocked : "")) + '</div>' +
            '<button class="hg-btn-primary" id="hgStartPlayBtn"' + (busyPlay ? " disabled" : "") + '>' + escHTML(playTxt) + '</button>' +
            (unlockedCount > 0 ? '<button class="hg-btn-sec" id="hgStartMapBtn">' + escHTML(t.btnMap) + '</button>' : '') +
          '</div>' +
          '<div class="hg-dev-card">' +
            '<div class="hg-dev-title">' + escHTML(t.devTitle) + '</div>' +
            '<div>' + escHTML(t.pwLabel) + '</div>' +
            '<div style="margin-top:7px;"><input type="password" id="pwInput" placeholder="' + escHTML(t.pwPh) + '" autocomplete="off" value="' + escHTML(oldPw) + '"><button id="pwGo"' + (busyDev ? " disabled" : "") + '>' + escHTML(busyDev ? t.decryptingDesk : t.pwGo) + '</button></div>' +
            '<div id="pwErr"></div>' +
            '<div class="hg-dl-wrap"><div id="dlBar"></div></div>' +
            '<div id="dlStatus"></div>' +
          '</div>' +
        '</div>' +
        '<div class="hg-gate-foot">' + escHTML(t.foot) + '</div>' +
      '</div>';

    refreshDlUI();
    refreshErrUI();

    document.getElementById("hgLangSel").addEventListener("change", function() {
      var nl = this.value;
      if (!LANGS[nl]) return;
      curLang = nl;
      try { localStorage.setItem(LS_LANG, nl); } catch (e) {}
      renderGate();
    });
    document.getElementById("hgStartPlayBtn").addEventListener("click", function() { enterPlay(false); });
    var mapBtn = document.getElementById("hgStartMapBtn");
    if (mapBtn) mapBtn.addEventListener("click", function() { enterPlay(true); });
    document.getElementById("pwGo").addEventListener("click", tryDevUnlock);
    document.getElementById("pwInput").addEventListener("keydown", function(e) {
      if (e.key === "Enter") tryDevUnlock();
    });
  }

  renderGate();

  if (!isLocalDataReady && devEncPromise) {
    Promise.all([devEncPromise, gameEncPromise]).then(function(rs) {
      dlState = { mode: "ready", g: Math.round(rs[1].byteLength / 1024), d: Math.round(rs[0].byteLength / 1024), m: "" };
      refreshDlUI();
    }).catch(function(e) {
      dlState = { mode: "err", g: 0, d: 0, m: e.message };
      refreshDlUI();
    });
  }

  function closeGate() {
    var g = document.getElementById("hgGate");
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  function enterPlay(openMap) {
    if (busyPlay) return;
    busyPlay = true;
    renderGate();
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
      busyPlay = false;
      errState = { key: "loadFail", arg: (e && e.message ? e.message : String(e)), isInfo: false };
      renderGate();
    });
  }

  function tryDevUnlock() {
    if (busyDev) return;
    var inp = document.getElementById("pwInput");
    var pw = inp.value;
    if (!pw) { errState = { key: "pwEmpty", arg: "", isInfo: false }; refreshErrUI(); return; }
    busyDev = true;
    errState = { key: "decryptingDesk", arg: "", isInfo: true };
    renderGate();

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
      busyDev = false;
      errState = { key: "badPw", arg: "", isInfo: false };
      renderGate();
      var inp2 = document.getElementById("pwInput");
      if (inp2) { inp2.value = ""; inp2.focus(); }
    });
  }
})();
