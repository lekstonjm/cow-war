/* COW WAR — l'application : onglets, pré, étable, grimoire, QR codes. */
(function () {
  'use strict';
  const CW = window.CW;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const MAX_CONTENDERS = 8;
  const SPEEDS = [1, 2, 4, 8, 15, 30, 60, 150, 400, 1000, 3000];
  const SPEED_LABELS = ['1 /s', '2 /s', '4 /s', '8 /s', '15 /s', '30 /s', '60 /s', '150 /s', '400 /s', '1000 /s', 'tempête'];
  const PALETTE = ['#d0342c', '#2c6fbb', '#e0a106', '#3c8d40', '#7d3cb5', '#e06aa8', '#16a2a2', '#8e5a2b', '#222222', '#ff7f2a'];
  const DEFAULT_CODE = `; MA PREMIÈRE VACHE — elle lance des bouses par rafales.
; Modifie-moi, puis clique sur « Envoyer au pré » !
Ho    m     eu Heeeu         ; Heeeu = 11 tirs avant de recommencer
Hoo   m     eeuuuuuuu? Heu   ; Heu = un nombre au hasard (0 à 26)...
      Mmm   e Heu            ; ...fois 10 : jusqu'à 260 cases
      Mm    Hooo Heu         ; compté après ma fin : je ne me vise pas
      m     Prout aHeu       ; Prout ! une bouse là-bas
      MMMm  Hoo Heeeu        ; on recommence 11 fois...
      mmmm  Ho               ; ...puis tout depuis le début
Hooo
`;

  const DEFAULT_MEUH = `; MA PREMIÈRE VACHE EN MEUH! — des Meuh, par paires, et rien d'autre.
; Les boutons au-dessus écrivent les neuf paires ; survole-les pour savoir ce qu'elles font.
Meuh. Meuh.        ; une bouse sous mon museau (herbe + 1)
Meuh. Meuh!        ; je l'avale
Meuh! Meuh?        ; tant que ce n'est pas de l'herbe…
  Meuh. Meuh?      ;   museau une case plus loin…
  Meuh. Meuh?
  Meuh. Meuh?
  Meuh. Meuh?
  Meuh. Meuh?      ;   …5 cases en tout
  Meuh! Meuh.      ;   je recrache la bouse
Meuh? Meuh!        ; …je recommence
`;
  const CODE_KEY = { moo: 'cw-code-v5', meuh: 'cw-meuh-v2' };

  const state = {
    lang: 'moo',
    contenders: [],
    machine: null,
    field: null,
    running: false,
    speed: 3,
    acc: 0,
    last: 0,
    uiTimer: 0,
    uid: 0,
    announced: false,
  };

  // ======================================================================
  // Onglets
  // ======================================================================
  function showTab(name) {
    state.tab = name;
    updateFull();
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    $$('.panel-tab').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
    if (name === 'pre') requestAnimationFrame(() => { state.field.resize(); state.field.syncCows(true); });
    if (name === 'etable') refreshEditor();
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));

  // ---- plein pré : automatique en paysage sur téléphone, ou sur demande ----
  const landscape = window.matchMedia('(orientation: landscape) and (max-height: 540px)');
  const closeMenu = () => document.body.classList.toggle('menu-open', false);
  function updateFull() {
    const on = (state.tab || 'pre') === 'pre' && (landscape.matches || !!state.fullManual);
    const was = document.body.classList.contains('fullfield');
    document.body.classList.toggle('fullfield', on);
    if (!on) closeMenu();
    const fb = $('#fullBtn');
    if (fb) fb.textContent = state.fullManual || document.fullscreenElement ? '✕ Quitter le plein pré' : '⛶ Plein pré';
    if (was !== on && state.field) requestAnimationFrame(() => { state.field.resize(); state.field.syncCows(true); });
  }
  landscape.addEventListener('change', updateFull);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) state.fullManual = false; updateFull(); });
  $('#fullBtn').addEventListener('click', () => {
    if (state.fullManual || document.fullscreenElement) {
      state.fullManual = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      state.fullManual = true;
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    }
    closeMenu();
    updateFull();
  });
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $('#field').addEventListener('click', closeMenu);

  // son
  const soundBtn = $('#soundBtn');
  function setSound(on) {
    CW.audio.enabled = on;
    soundBtn.textContent = on ? '🔊' : '🔇';
    localStorage.setItem('cw-sound', on ? '1' : '0');
  }
  soundBtn.addEventListener('click', () => setSound(!CW.audio.enabled));
  document.addEventListener('pointerdown', () => { if (CW.audio.enabled) CW.audio.unlock(); }, { once: true });

  // ======================================================================
  // Concurrentes
  // ======================================================================
  function pickColor(wanted) {
    const used = state.contenders.map(c => c.color.toLowerCase());
    if (wanted && !used.includes(wanted.toLowerCase())) return wanted;
    return PALETTE.find(c => !used.includes(c)) || wanted || '#d0342c';
  }

  function addContender(p, origin) {
    if (state.contenders.length >= MAX_CONTENDERS) { toast('L\'enclos est plein (8 vaches maximum).'); return false; }
    let name = p.name || 'Vache';
    const names = state.contenders.map(c => c.name);
    if (names.includes(name)) { let k = 2; while (names.includes(name + ' ' + k)) k++; name = name + ' ' + k; }
    state.contenders.push({ uid: ++state.uid, name, color: pickColor(p.color), cells: p.cells.slice(), start: p.start || 0, origin: origin || 'autre', source: p.source || null, lang: p.lang || 'moo' });
    install();
    saveContenders();
    return true;
  }

  function removeContender(uid) {
    state.contenders = state.contenders.filter(c => c.uid !== uid);
    install();
    saveContenders();
  }

  function saveContenders() {
    try { localStorage.setItem('cw-contenders-v5', JSON.stringify(state.contenders)); } catch (e) { /* tant pis */ }
  }

  // ======================================================================
  // Le pré
  // ======================================================================
  function install() {
    setRunning(false);
    const m = new CW.Machine({ size: 400 });
    m.load(state.contenders);
    state.machine = m;
    state.announced = false;
    state.field.setMachine(m);
    state.field.syncCows(true);
    $('#journal').innerHTML = '';
    hideOverlay();
    if (!state.contenders.length) {
      showOverlay(`<div class="card"><h3>Le pré est vide</h3><p>Ajoute une vache : ton programme de l'étable,<br>un exemple du grimoire, ou le QR code d'un ami.</p></div>`);
    } else {
      log(`🌾 Nouveau pré ! ${state.contenders.length > 1 ? state.contenders.length + ' vaches entrent dans l\'enclos.' : 'Une vache seule face aux burgers.'}`);
    }
    renderContenders();
    updateDynamic();
  }

  function setRunning(on) {
    const m = state.machine;
    if (on && (!m || !m.players.length)) return;
    if (on && m.over) { install(); }
    state.running = on;
    $('#playBtn').textContent = on ? '⏸ Pause' : '▶ Lâcher les vaches';
    state.last = performance.now();
    state.acc = 0;
    if (on) CW.audio.unlock();
  }

  function renderContenders() {
    const ul = $('#contenders');
    ul.innerHTML = '';
    const m = state.machine;
    state.contenders.forEach((c, i) => {
      const li = document.createElement('li');
      li.className = 'contender';
      li.style.borderColor = c.color;
      li.dataset.index = i;
      li.innerHTML = `<canvas></canvas>
        <div class="name" title="${esc(c.name)}">${esc(c.name)}</div>
        <div class="score" title="Burgers mangés">0 🍔</div>
        <div class="meta">${c.cells.length} cases</div>
        <div class="now"></div>
        <div class="regs"></div>`;
      const rm = document.createElement('button');
      rm.className = 'remove'; rm.title = 'Sortir cette vache du pré'; rm.textContent = '✖';
      rm.addEventListener('click', () => removeContender(c.uid));
      li.appendChild(rm);
      const take = document.createElement('button');
      take.className = 'take'; take.title = 'Reprendre son code dans l\'étable comme base de travail'; take.textContent = '✏️';
      take.addEventListener('click', () => takeAsBase(c));
      li.appendChild(take);
      ul.appendChild(li);
      CW.drawCowIcon(li.querySelector('canvas'), c.color);
    });
    const n = state.contenders.length;
    $('#modeHint').textContent = n === 0 ? 'L\'enclos est vide.'
      : n === 1 ? 'Mode solo : mange un maximum de burgers sans marcher dans une bouse !'
      : `Mode multi : ${n} vaches. La dernière debout gagne.`;
    if (m) m.players.forEach((p, i) => { p.color = state.contenders[i].color; });
  }

  function updateDynamic() {
    const m = state.machine; if (!m) return;
    const lis = $$('#contenders .contender');
    m.players.forEach((p, i) => {
      const li = lis[i]; if (!li) return;
      li.classList.toggle('dead', !p.alive);
      li.classList.toggle('turn', p.alive && m.turn === i && !m.over);
      li.querySelector('.score').textContent = p.score + ' 🍔';
      const meta = li.querySelector('.meta');
      meta.firstChild.textContent = p.alive
        ? `${p.length} cases · ${p.cows.length > 1 ? p.cows.length + ' têtes' : '1 tête'} `
        : `embourbée au tour ${p.diedAt} `;
      const cow = p.cows[p.next] || p.cows[0];
      if (cow) {
        const d = CW.asm.describeCell(m.core, cow.pc);
        li.querySelector('.now').innerHTML = `<span title="case ${cow.pc}">▸ ${cow.pc}</span> <i>${esc(d.meuh || d.moo)}</i> <span style="opacity:.6">(${esc(d.clair)})</span>`;
        li.querySelector('.regs').textContent = '🏠' + cow.home + (cow.sniffs ? '  👃' + cow.muzzle : '') + '  ' + cow.regs.map((r, k) => 'H' + 'e'.repeat(k + 1) + 'u=' + r).join('  ');
      } else {
        li.querySelector('.now').textContent = '💩 embourbée';
        li.querySelector('.regs').textContent = '';
      }
    });
    const burgers = m.burgerCount();
    $('#status').innerHTML = `<span>Tour <b>${m.round}</b> / ${m.maxRounds}</span>
      <span>🍔 burgers dans le pré : <b>${burgers}</b></span>
      <span>🐄 en lice : <b>${m.alivePlayers().length}</b> / ${m.players.length}</span>
      <span style="opacity:.6">ruban de ${m.size} cases</span>`;
  }

  function log(html) {
    const ol = $('#journal');
    const li = document.createElement('li');
    const r = state.machine ? state.machine.round : 0;
    li.innerHTML = `<span class="r">t${r}</span>${html}`;
    ol.prepend(li);
    while (ol.children.length > 120) ol.lastChild.remove();
  }

  function handleEvent(ev, animate, sps) {
    const m = state.machine;
    const p = m.players[ev.player];
    const nPlayers = Math.max(1, m.alivePlayers().length + (ev.eliminated ? 1 : 0));
    const duration = animate ? Math.min(650, (1000 / sps) * nPlayers * 0.92) : 0;
    const def = ev.op >= 0 ? CW.OPS[ev.op] : null;
    let word = def && ev.op !== CW.OP.HERBE ? (animate && ev.cells && state.field.cell >= 24 ? CW.asm.disassemble(ev.cells, { wrap: true })[0].moo : def.moo) : null;
    if (def && def.meuh) word = def.meuh;
    if (ev.died) word = 'Meuuuh… 💩';
    if (animate) state.field.onEvent(ev, duration, word);
    else {
      // à grande vitesse, on ne garde que les effets marquants
      if (ev.died || ev.ate || ev.spawned) state.field.onEvent(ev, 0, null);
      else ev.writes.forEach(a => state.field.flashes.set(a, performance.now()));
    }
    CW.audio.playEvent(ev, animate ? 0 : 280);
    const who = `<b style="color:${p.color}">${esc(p.name)}</b>`;
    if (ev.ate && ev.natural) log(`🍔 ${who} mange un burger ! (${p.score} pt${p.score > 1 ? 's' : ''})`);
    if (ev.spawned) log(`🐄 ${who} met bas un veau en case ${ev.spawned.pc}.`);
    if (ev.died) log(`💩 ${who} marche dans une bouse en case ${ev.from}${ev.eliminated ? ' et quitte la partie !' : ' : une tête de moins.'}`);
  }

  function endOfGame() {
    const m = state.machine;
    const r = m.result;
    setRunning(false);
    if (state.announced) return;
    state.announced = true;
    const w = r.winner >= 0 ? m.players[r.winner] : null;
    let title, text;
    switch (r.reason) {
      case 'survie': title = `🏆 Bravo ${esc(w.name)} !`; text = `Dernière vache debout au tour ${r.round}, avec ${w.score} burger${w.score > 1 ? 's' : ''}.`; break;
      case 'burgers': title = `🏆 Bravo ${esc(w.name)} !`; text = `Le temps est écoulé : elle a mangé le plus de burgers (${w.score}).`; break;
      case 'egalite': title = '🤝 Égalité !'; text = 'Le temps est écoulé et les survivantes ont mangé autant de burgers.'; break;
      case 'personne': title = '💩 Hécatombe !'; text = 'Toutes les vaches sont embourbées. Personne ne gagne.'; break;
      case 'solo-mort': title = '💩 Embourbée !'; text = `${esc(m.players[0].name)} a marché dans une bouse au tour ${r.round}… après ${m.players[0].score} burger${m.players[0].score > 1 ? 's' : ''}.`; break;
      case 'solo-temps': title = `🍔 ${m.players[0].score} burger${m.players[0].score > 1 ? 's' : ''} !`; text = `${esc(m.players[0].name)} a tenu ${r.round} tours sans s'embourber. Bien brouté !`; break;
    }
    log(`<b>${title}</b> ${text}`);
    const color = w ? w.color : '#999';
    showOverlay(`<div class="card"><canvas id="winCow"></canvas><h3>${title}</h3><p>${text}</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="againBtn">↺ Rejouer</button><button class="btn" id="closeOv">Regarder le pré</button></div></div>`);
    CW.drawCowIcon($('#winCow'), color);
    $('#againBtn').addEventListener('click', () => { install(); setRunning(true); });
    $('#closeOv').addEventListener('click', hideOverlay);
    if (w || r.reason === 'solo-temps') CW.audio.victory(); else CW.audio.death(0);
  }

  let toastTimer = 0;
  function toast(msg, action) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.toggle('with-action', !!action);
    if (action) {
      const b = document.createElement('button');
      b.className = 'btn small'; b.textContent = action.label;
      b.addEventListener('click', () => { t.classList.remove('show'); action.fn(); });
      t.appendChild(b);
    }
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), action ? 9000 : 4000);
  }

  /** Le code d'une vache, sous forme de source : le sien si on l'a, sinon retraduit depuis les entiers. */
  function sourceOf(c) {
    if (c.source) return { src: c.source, lang: c.lang || 'moo' };
    const meuh = CW.asm.toMeuh(c.cells);
    if (meuh) return { src: `; ${c.name.toUpperCase()} — retraduit depuis le ruban (sans commentaires)\n${meuh}\n`, lang: 'meuh' };
    const lines = CW.asm.disassemble(c.cells).map(l => '      ' + l.moo);
    return { src: `; ${c.name.toUpperCase()} — retraduit depuis le ruban (sans étiquettes ni commentaires)\n` + lines.join('\n') + '\n', lang: 'moo' };
  }

  /** Charge le code d'une vache dans l'étable, comme base de travail (on peut annuler). */
  function takeAsBase(c) {
    const before = { code: code.value, name: $('#progName').value, color: $('#progColor').value, lang: state.lang };
    const so = sourceOf(c);
    setLang(so.lang);
    code.value = so.src;
    $('#progName').value = (c.origin === 'etable' ? c.name : (c.name + ' bis')).slice(0, 24);
    refreshEditor();
    showTab('etable');
    code.scrollTop = 0;
    window.scrollTo(0, 0);
    toast(`Le code de ${c.name} est dans l'étable : à toi de le modifier !`, {
      label: '↶ Annuler',
      fn: () => {
        setLang(before.lang);
        code.value = before.code; $('#progName').value = before.name; $('#progColor').value = before.color;
        refreshEditor();
        toast('Ton ancien code est revenu.');
      },
    });
  }

  function showOverlay(html) { const o = $('#overlay'); o.innerHTML = html; o.classList.remove('hidden'); }
  function hideOverlay() { $('#overlay').classList.add('hidden'); }

  function frame(ts) {
    const m = state.machine;
    if (state.running && m && !m.over) {
      const dt = Math.min(250, ts - state.last);
      const sps = SPEEDS[state.speed];
      state.acc += dt / 1000 * sps;
      let n = Math.floor(state.acc);
      state.acc -= n;
      if (n > 4000) n = 4000;
      const animate = sps <= 60;
      for (let i = 0; i < n && !m.over; i++) {
        const ev = m.step();
        if (ev) handleEvent(ev, animate, sps);
      }
      if (!animate) state.field.syncCows(false);
      if (m.over) endOfGame();
    }
    state.last = ts;
    state.field.draw();
    if (ts - state.uiTimer > 120) { state.uiTimer = ts; updateDynamic(); }
    requestAnimationFrame(frame);
  }

  function stepOnce() {
    const m = state.machine;
    if (!m || !m.players.length) return;
    if (m.over) return;
    setRunning(false);
    const ev = m.step();
    if (ev) handleEvent(ev, true, 3);
    if (m.over) endOfGame();
    updateDynamic();
  }

  function inspect(a) {
    const el = $('#inspector');
    const m = state.machine;
    if (a < 0 || !m) { el.innerHTML = '<p class="hint">Survole une case du pré pour voir ce qu\'elle contient.</p>'; return; }
    const v = m.core[a];
    const o = m.owner[a];
    const d = CW.asm.describeCell(m.core, a);
    const cows = [];
    m.players.forEach(p => p.cows.forEach(c => { if (c.pc === a) cows.push(`<b style="color:${p.color}">${esc(p.name)}</b>${c.calf ? ' (veau)' : ''}`); }));
    let what = '';
    if (v === CW.OP.BURGER) what = m.natural[a] ? '🍔 Un vrai burger du fermier (+1 point).' : '🧸 Un burger en plastique (0 point).';
    else if (v === CW.OP.BOUSE) what = '💩 Une bouse : malheur à la vache qui l\'exécute.';
    else if (v === 0) what = '🌱 De l\'herbe tendre.';
    el.innerHTML = `<div><b>Case ${a}</b> · valeur <code>${v}</code></div>
      ${o >= 0 && m.players[o] ? `<div>Écrite par <b style="color:${m.players[o].color}">${esc(m.players[o].name)}</b></div>` : ''}
      ${what ? `<div>${what}</div>` : ''}
      <div class="moo">${esc(d.meuh ? d.meuh + '  (Meuh)' : d.moo)}</div>
      <div class="cl">${esc(d.clair)}</div>
      ${cows.length ? `<div>🐄 Ici : ${cows.join(', ')}</div>` : ''}`;
  }

  // ======================================================================
  // L'étable (éditeur)
  // ======================================================================
  const code = $('#code');
  const gutter = $('#gutter');
  let lastAsm = null;

  function refreshEditor() {
    const src = code.value;
    const res = CW.asm.build(src, state.lang);
    lastAsm = res;
    const errLines = new Set(res.errors.map(e => e.line));
    const nLines = src.split('\n').length;
    let g = '';
    for (let i = 1; i <= nLines; i++) g += (errLines.has(i) ? `<span class="err">${i}</span>` : i) + '\n';
    gutter.innerHTML = g;
    gutter.scrollTop = code.scrollTop;
    const errEl = $('#asmErrors');
    if (res.errors.length) {
      errEl.innerHTML = res.errors.map(e => `<div>${e.line ? 'Ligne ' + e.line + ' : ' : ''}${esc(e.msg)}</div>`).join('');
    } else {
      errEl.innerHTML = `<div class="ok">✔ La vache a tout compris : ${res.cells.length} cases sur le ruban.</div>`;
    }
    // listing
    const dis = CW.asm.disassemble(res.cells);
    const meuh = state.lang === 'meuh';
    $('#listing').innerHTML = res.cells.length ? `<table><tr><th>Case</th><th>Entiers</th><th>${meuh ? 'Meuh' : 'Meuglement'}</th><th>En clair</th></tr>
      ${dis.map(l => `<tr class="${l.addr === res.start ? 'start' : ''}"><td>${l.addr}${l.addr === res.start ? ' ▸' : ''}</td>
        <td class="ints">${l.cells.join(' ')}</td><td class="moo">${esc(meuh && l.meuh ? l.meuh : l.moo)}</td><td class="cl">${esc(l.clair)}</td></tr>`).join('')}</table>`
      : '<p class="hint">Rien pour l\'instant.</p>';
    CW.drawCowIcon($('#editorCow'), $('#progColor').value);
    try {
      localStorage.setItem(CODE_KEY[state.lang], src);
      localStorage.setItem('cw-lang', state.lang);
      localStorage.setItem('cw-name', $('#progName').value);
      localStorage.setItem('cw-color', $('#progColor').value);
    } catch (e) { /* ignore */ }
    return res;
  }

  let editTimer = 0;
  code.addEventListener('input', () => { clearTimeout(editTimer); editTimer = setTimeout(refreshEditor, 250); });
  code.addEventListener('scroll', () => { gutter.scrollTop = code.scrollTop; });
  code.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertAtCursor('    ');
    }
  });
  $('#progColor').addEventListener('input', refreshEditor);
  $('#progName').addEventListener('input', refreshEditor);

  function insertAtCursor(text) {
    const s = code.selectionStart, e = code.selectionEnd;
    code.value = code.value.slice(0, s) + text + code.value.slice(e);
    code.selectionStart = code.selectionEnd = s + text.length;
    code.focus();
    clearTimeout(editTimer); editTimer = setTimeout(refreshEditor, 250);
  }

  function buildPalette() {
    const pal = $('#palette');
    pal.innerHTML = '';
    let items;
    if (state.lang === 'meuh') {
      items = CW.OPS.filter(o => o.meuh).map(o => ({ t: o.meuh, label: o.meuh + ' · ' + o.name.toLowerCase(), title: o.name + ' — ' + o.desc, op: o.code, raw: true, nl: true }));
      items.push({ t: ';', title: 'Commentaire : tout ce qui suit est ignoré', raw: true });
    } else items = buildMooItems();
    items.forEach(it => {
      const b = document.createElement('button');
      b.textContent = it.label || it.t; b.title = it.title;
      b.addEventListener('click', () => {
        let text = it.nl ? it.t + '\n' : it.raw ? it.t : it.t + ' ';
        // une paire Meuh! commence sa propre ligne (sinon elle finirait dans un commentaire)
        if (it.nl) { const before = code.value.slice(0, code.selectionStart); if (before && !before.endsWith('\n')) text = '\n' + text; }
        insertAtCursor(text);
        if (it.op != null) CW.audio.playOp(it.op, 0);
      });
      pal.appendChild(b);
    });
  }

  function buildMooItems() {
    const items = CW.OPS.filter(o => !o.meuh).map(o => ({ t: o.moo, title: o.name + ' — ' + o.desc, op: o.code }));
    items.push({ t: 'Foin', title: 'DATA — pose des nombres bruts sur le ruban' });
    ['Heu', 'Heeu', 'Heeeu', 'Heeeeu'].forEach((r, i) => items.push({ t: r, title: 'Estomac ' + (i + 1) + ' : ' + CW.REG_NAMES[i] }));
    items.push({ t: 'a', title: 'Adresse en avant (« à ») : aHeu = la case à Heu cases après la maison', raw: true });
    items.push({ t: 'A', title: 'Adresse en arrière : Aee = la case 20 cases avant la maison', raw: true });
    items.push({ t: '?', title: 'Hasard : eee? = un nombre au hasard entre 0 et 29 ; ? tout seul = n\'importe où sur le ruban', raw: true });
    items.push({ t: 'h', title: 'Silence : sépare deux mots collés (eehuuu = 20 puis 3)', raw: true });
    items.push({ t: 'Ho', title: 'Étiquette : Ho, Hoo, Hooo… en début de ligne', raw: true });
    return items;
  }

  /** Change la langue de l'étable : chaque langue garde son propre code. */
  function setLang(lang) {
    if (lang === state.lang) return;
    try { localStorage.setItem(CODE_KEY[state.lang], code.value); } catch (e) { /* tant pis */ }
    state.lang = lang;
    $('#lang').value = lang;
    let saved = localStorage.getItem(CODE_KEY[lang]);
    // ancienne écriture du Meuh à huit lettres : on la convertit en paires
    if (!saved && lang === 'meuh' && localStorage.getItem('cw-meuh-v1')) saved = CW.asm.meuhFromLetters(localStorage.getItem('cw-meuh-v1'));
    code.value = saved || (lang === 'meuh' ? DEFAULT_MEUH : DEFAULT_CODE);
    document.body.classList.toggle('lang-meuh', lang === 'meuh');
    buildPalette();
    refreshEditor();
  }
  $('#lang').addEventListener('change', e => setLang(e.target.value));

  // ---- mode débutant / expert : le grimoire et les exemples ne sont donnés qu'aux débutants ----
  function setBeginner(on) {
    document.body.classList.toggle('beginner', on);
    $('#modeBtn').textContent = on ? '🎓 Débutant' : '🤠 Expert';
    $('#modeBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
    try { localStorage.setItem('cw-beginner', on ? '1' : '0'); } catch (e) { /* tant pis */ }
  }
  $('#modeBtn').addEventListener('click', () => {
    const on = !document.body.classList.contains('beginner');
    setBeginner(on);
    toast(on ? '🎓 Mode débutant : le grimoire et les exemples sont dans l\'étable et dans l\'enclos.'
             : '🤠 Mode expert : plus d\'exemples, à toi de tout écrire !');
  });

  // ---- le Meuh!, pré secret : il se débloque en appelant sa vache « Meuh! » ----
  function unlockMeuh(on) {
    document.body.classList.toggle('meuh-unlocked', on);
    document.querySelectorAll('#exampleSelect option[data-meuh]').forEach(o => { o.hidden = !on; o.disabled = !on; });
    const sel = $('#exampleSelect');
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) sel.value = CW.EXAMPLES[0].id;
    try { localStorage.setItem('cw-meuh-unlocked', on ? '1' : '0'); } catch (e) { /* tant pis */ }
  }
  $('#progName').addEventListener('input', e => {
    if (!/^\s*m+e+u+h+\s*!+\s*$/i.test(e.target.value) || document.body.classList.contains('meuh-unlocked')) return;
    unlockMeuh(true);
    setLang('meuh');
    CW.audio.unlock(); CW.audio.playOp(CW.OP.NEZ, 0);
    toast('🔥 Tu as trouvé le pré secret des puristes : le Meuh! ! Choisis ta langue dans l\'étable, et lis le manuel.');
  });

  $('#toMoo').addEventListener('click', () => { code.value = CW.asm.translate(code.value, 'moo'); refreshEditor(); });
  $('#toClair').addEventListener('click', () => { code.value = CW.asm.translate(code.value, 'clair'); refreshEditor(); });
  $('#listen').addEventListener('click', () => {
    const res = refreshEditor();
    const ops = CW.asm.disassemble(res.cells).map(l => CW.decode(l.cells[0])).filter(Boolean).map(d => d.op);
    CW.audio.unlock();
    CW.audio.sing(ops, 0, 0.45);
  });
  $('#sendToField').addEventListener('click', () => {
    const res = refreshEditor();
    if (res.errors.length) { toast('La vache ne comprend pas encore tout ton programme : corrige les erreurs en rouge.'); return; }
    const name = $('#progName').value.trim() || 'Marguerite';
    // remplace la version précédente venue de l'étable
    const prev = state.contenders.find(c => c.origin === 'etable' && c.name === name);
    if (prev) state.contenders = state.contenders.filter(c => c !== prev);
    if (addContender({ name, color: $('#progColor').value, cells: res.cells, start: res.start, source: code.value, lang: state.lang }, 'etable')) showTab('pre');
  });
  $('#addFromEditor').addEventListener('click', () => $('#sendToField').click());

  // ---- QR code ---------------------------------------------------------
  $('#showQr').addEventListener('click', () => {
    const res = refreshEditor();
    if (res.errors.length) { toast('Corrige d\'abord les erreurs de ton programme.'); return; }
    const payload = CW.asm.pack({ name: $('#progName').value.trim() || 'Marguerite', color: $('#progColor').value, start: res.start, cells: res.cells });
    const qr = window.qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    $('#qrBox').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
    $('#qrName').textContent = $('#progName').value;
    $('#qrText').value = payload;
    $('#qrDialog').showModal();
  });
  $('#qrCopy').addEventListener('click', () => {
    const t = $('#qrText');
    t.select();
    (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Code copié !')).catch(() => { try { document.execCommand('copy'); toast('Code copié !'); } catch (e) { toast('Sélectionne le code et copie-le à la main.'); } });
  });
  $$('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

  // ---- scanner ---------------------------------------------------------
  let scanStream = null, scanning = false;
  const scanCanvas = document.createElement('canvas');
  const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
  let detector = null;
  if ('BarcodeDetector' in window) { try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; } }

  function gotPayload(text) {
    try {
      const p = CW.asm.unpack(text);
      stopScan();
      $('#scanDialog').close();
      if (addContender(p, 'qr')) { log(`📷 <b style="color:${p.color}">${esc(p.name)}</b> entre dans le pré par QR code !`); CW.audio.playOp(CW.OP.MOV, state.contenders.length - 1); }
      return true;
    } catch (e) {
      $('#scanMsg').textContent = '⚠️ ' + e.message;
      return false;
    }
  }

  async function scanTick() {
    if (!scanning) return;
    const video = $('#scanVideo');
    if (video.readyState >= 2) {
      try {
        if (detector) {
          const codes = await detector.detect(video);
          if (codes.length && gotPayload(codes[0].rawValue)) return;
        } else {
          scanCanvas.width = video.videoWidth; scanCanvas.height = video.videoHeight;
          scanCtx.drawImage(video, 0, 0);
          const img = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
          const r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          if (r && r.data && gotPayload(r.data)) return;
        }
      } catch (e) { /* on réessaie */ }
    }
    setTimeout(() => requestAnimationFrame(scanTick), 120);
  }

  async function startScan() {
    $('#scanMsg').textContent = 'Présente le QR code d\'un joueur devant la caméra.';
    $('#scanDialog').showModal();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      $('#scanMsg').textContent = 'Caméra indisponible ici (il faut ouvrir le jeu en https ou en localhost). Utilise une photo du QR code, ou colle son code texte.';
      return;
    }
    try {
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const video = $('#scanVideo');
      video.srcObject = scanStream;
      await video.play();
      scanning = true;
      scanTick();
    } catch (e) {
      $('#scanMsg').textContent = 'Impossible d\'ouvrir la caméra (' + e.name + '). Utilise une photo du QR code, ou colle son code texte.';
    }
  }
  function stopScan() {
    scanning = false;
    if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; }
  }
  $('#scanDialog').addEventListener('close', stopScan);
  $('#scanBtn').addEventListener('click', startScan);
  $('#scanFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      scanCanvas.width = img.width * scale; scanCanvas.height = img.height * scale;
      scanCtx.drawImage(img, 0, 0, scanCanvas.width, scanCanvas.height);
      const d = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
      const r = window.jsQR(d.data, d.width, d.height);
      if (!r || !gotPayload(r.data)) { if (!r) $('#scanMsg').textContent = '⚠️ Aucun QR code trouvé sur cette photo.'; }
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  });

  // ---- coller ----------------------------------------------------------
  $('#pasteBtn').addEventListener('click', () => { $('#pasteErr').textContent = ''; $('#pasteText').value = ''; $('#pasteDialog').showModal(); });
  $('#pasteOk').addEventListener('click', () => {
    const t = $('#pasteText').value.trim();
    try {
      let p;
      if (/^CW\d+\|/.test(t)) p = CW.asm.unpack(t);
      else {
        let res = CW.asm.assemble(t), lang = 'moo';
        if (res.errors.length) { const r2 = CW.asm.assembleMeuh(t); if (!r2.errors.length) { res = r2; lang = 'meuh'; } }
        if (res.errors.length) throw new Error(res.errors.map(e => (e.line ? 'Ligne ' + e.line + ' : ' : '') + e.msg).join(' · '));
        p = { name: 'Vache collée', cells: res.cells, start: res.start, source: t, lang };
      }
      $('#pasteDialog').close();
      addContender(p, 'colle');
    } catch (e) { $('#pasteErr').textContent = e.message; }
  });

  // ======================================================================
  // Le grimoire (en bas de l'étable)
  // ======================================================================
  function renderExamples() {
    const box = $('#examples');
    const sel = $('#exampleSelect');
    CW.EXAMPLES.forEach((ex, i) => {
      const res = CW.asm.build(ex.source, ex.lang);
      const meuh = ex.lang === 'meuh';
      if (meuh && !(CW.EXAMPLES[i - 1] && CW.EXAMPLES[i - 1].lang === 'meuh')) {
        const head = document.createElement('div');
        head.className = 'board intro grimoire-part meuh-only';
        head.innerHTML = `<h2>🔤 Le pré des puristes <span class="badge">Meuh! · hardcore</span></h2>
          <p>Rien que des « Meuh », par paires : <i>Meuh. Meuh?</i>, <i>Meuh! Meuh!</i>… C'est le langage <i>Ook!</i>, cousin
          de <i>brainfuck</i>, avec l'accent du pré. La vache ne bouge presque pas : c'est son <b>museau</b> qui se promène
          sur le ruban. Un hommage à la machine de Turing, et un vrai casse-tête. Choisis « Meuh! » comme langue dans
          l'étable pour écrire les tiens. Les vaches du Meuh! affrontent celles du meuglement sur le même pré.</p>`;
        box.appendChild(head);
      }
      const card = document.createElement('article');
      card.className = 'board example' + (meuh ? ' meuh-only' : '');
      card.innerHTML = `<div class="head"><canvas></canvas><div><h3>${esc(ex.name)}</h3>
          <span class="lvl">${esc(ex.level)}</span> <span class="hint">${res.cells.length} cases</span></div></div>
        <p><b>${esc(ex.short)}</b></p>
        <p>${esc(ex.explain)}</p>
        <pre class="src">${esc(ex.source)}</pre>
        <div class="row wrap">
          <button class="btn small" data-act="toggle">🔤 Voir en clair</button>
          <button class="btn small" data-act="listen">👂 Écouter</button>
          <button class="btn small" data-act="edit">✏️ Reprendre</button>
          <button class="btn small primary" data-act="field">🌾 Lâcher au pré</button>
        </div>`;
      box.appendChild(card);
      CW.drawCowIcon(card.querySelector('canvas'), ex.color);
      let clair = false;
      card.addEventListener('click', e => {
        const act = e.target.dataset && e.target.dataset.act;
        if (!act) return;
        if (act === 'toggle') {
          clair = !clair;
          const inClair = meuh ? CW.asm.disassemble(res.cells).map(l => l.meuh + '   ' + l.clair).join('\n') : CW.asm.translate(ex.source, 'clair');
          card.querySelector('.src').textContent = clair ? inClair : ex.source;
          e.target.textContent = clair ? (meuh ? '🐄 Voir en Meuh' : '🐄 Voir en meuglements') : '🔤 Voir en clair';
        } else if (act === 'listen') {
          CW.audio.unlock();
          CW.audio.sing(CW.asm.disassemble(res.cells).map(l => CW.decode(l.cells[0])).filter(Boolean).map(d => d.op), 0, 0.45);
        } else if (act === 'edit') {
          takeAsBase({ name: ex.name, color: ex.color, source: ex.source, lang: ex.lang, cells: res.cells, origin: 'exemple' });
        } else if (act === 'field') {
          if (addContender({ name: ex.name, color: ex.color, cells: res.cells, start: res.start, source: ex.source, lang: ex.lang }, 'exemple')) showTab('pre');
        }
      });
      const opt = document.createElement('option');
      opt.value = ex.id; opt.textContent = ex.name + (meuh && !/Meuh/.test(ex.name) ? ' (Meuh)' : '');
      if (meuh) opt.dataset.meuh = '1';
      sel.appendChild(opt);
    });
  }
  $('#takeExample').addEventListener('click', () => {
    const ex = CW.EXAMPLES.find(e => e.id === $('#exampleSelect').value);
    if (ex) takeAsBase({ name: ex.name, color: ex.color, source: ex.source, lang: ex.lang, cells: CW.asm.build(ex.source, ex.lang).cells, origin: 'exemple' });
  });
  $('#addExample').addEventListener('click', () => {
    const ex = CW.EXAMPLES.find(e => e.id === $('#exampleSelect').value);
    if (!ex) return;
    const res = CW.asm.build(ex.source, ex.lang);
    addContender({ name: ex.name, color: ex.color, cells: res.cells, start: res.start, source: ex.source, lang: ex.lang }, 'exemple');
  });

  // ======================================================================
  // Démarrage
  // ======================================================================
  function init() {
    state.field = new CW.Field($('#field'));
    state.field.onHover = inspect;
    window.addEventListener('resize', () => { state.field.resize(); state.field.syncCows(true); });

    $('#playBtn').addEventListener('click', () => { setRunning(!state.running); if (state.running) closeMenu(); });
    $('#stepBtn').addEventListener('click', stepOnce);
    $('#resetBtn').addEventListener('click', () => install());
    const speed = $('#speed');
    const applySpeed = () => { state.speed = +speed.value; $('#speedLabel').textContent = SPEED_LABELS[state.speed]; };
    speed.addEventListener('input', applySpeed);
    applySpeed();
    $('#numbersChk').addEventListener('change', e => { state.field.showNumbers = e.target.checked; });
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea, select') || !$('#tab-pre').classList.contains('active')) return;
      if (e.code === 'Space') { e.preventDefault(); setRunning(!state.running); }
      if (e.key === 'n' || e.key === 'ArrowRight') stepOnce();
      if (e.key === 'Escape' && state.fullManual) { state.fullManual = false; updateFull(); }
    });

    CW.drawCowIcon($('#brandCow'), '#d0342c');
    CW.renderManual($('#manual'));
    renderExamples();
    buildPalette();

    // Les programmes enregistrés avec une ancienne écriture des meuglements sont convertis.
    //   clé v2 : écriture 1 (e = 100…) ; v3 : écriture 2 (Hu, O…) ; v4 : écriture 3 (w, W) ; v5 : actuelle.
    const STORE = [['v5', 4], ['v4', 3], ['v3', 2], ['v2', 1]];
    const storedCode = STORE.map(([k, d]) => ({ src: localStorage.getItem('cw-code-' + k), d })).find(x => x.src);
    let converted = false;
    code.value = DEFAULT_CODE;
    if (storedCode) {
      code.value = storedCode.d === 4 ? storedCode.src : (CW.asm.fromLegacy(storedCode.src, storedCode.d) || storedCode.src);
      converted = storedCode.d !== 4;
    }
    setBeginner(localStorage.getItem('cw-beginner') !== '0');
    unlockMeuh(localStorage.getItem('cw-meuh-unlocked') === '1' || localStorage.getItem('cw-lang') === 'meuh');
    if (localStorage.getItem('cw-lang') === 'meuh') setLang('meuh');
    $('#progName').value = localStorage.getItem('cw-name') || 'Marguerite';
    $('#progColor').value = localStorage.getItem('cw-color') || '#d0342c';
    setSound(localStorage.getItem('cw-sound') !== '0');

    let saved = null;
    const storedHerd = STORE.map(([k, d]) => ({ json: localStorage.getItem('cw-contenders-' + k), d })).find(x => x.json);
    try { saved = storedHerd ? JSON.parse(storedHerd.json) : null; } catch (e) { saved = null; }
    if (Array.isArray(saved) && saved.length) {
      state.contenders = saved.filter(c => Array.isArray(c.cells) && c.cells.length).slice(0, MAX_CONTENDERS);
      state.contenders.forEach(c => {
        c.uid = ++state.uid;
        if (c.lang === 'meuh' && c.source) c.source = CW.asm.meuhFromLetters(c.source);
        if (storedHerd.d === 4 || c.lang === 'meuh') return;
        // enregistrées avec une ancienne écriture : on convertit leur source, et les exemples prennent leur nouvelle version
        const ex = c.origin === 'exemple' && CW.EXAMPLES.find(e => e.name === c.name);
        if (ex) { const r = CW.asm.build(ex.source, ex.lang); c.source = ex.source; c.lang = ex.lang; c.cells = r.cells; c.start = r.start; }
        else if (c.source) c.source = CW.asm.fromLegacy(c.source, storedHerd.d);
      });
      saveContenders();
    } else {
      ['bouze-land', 'jumping-jack-flash'].forEach(id => {
        const ex = CW.EXAMPLES.find(e => e.id === id);
        const res = CW.asm.assemble(ex.source);
        state.contenders.push({ uid: ++state.uid, name: ex.name, color: ex.color, cells: res.cells, start: res.start, origin: 'exemple', source: ex.source });
      });
    }
    install();
    refreshEditor();
    updateFull();
    if (converted) toast('Le meuglement a changé (adresses a / A, estomacs Heu…, étiquettes Ho…, e = 10, u = 1, h = silence) : ton programme de l\'étable a été converti.');
    requestAnimationFrame(ts => { state.last = ts; frame(ts); });
  }

  init();
})();
