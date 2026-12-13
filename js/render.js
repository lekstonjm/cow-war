/*
 * COW WAR — le pré : affichage du ruban et des vaches.
 * Le ruban circulaire serpente dans l'enclos rectangulaire (ligne paire de gauche
 * à droite, ligne impaire de droite à gauche) puis revient au début par le chemin
 * de gauche.
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};

  function hexToRgb(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  class Field {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = opts || {};
      this.cols = 25;
      this.machine = null;
      this.cowsVis = new Map();   // id -> état visuel
      this.flashes = new Map();   // addr -> temps
      this.bubbles = [];
      this.particles = [];
      this.showNumbers = false;
      this.hover = -1;
      this.onHover = null;
      this.bg = null;
      canvas.addEventListener('mousemove', e => this.handleMove(e));
      canvas.addEventListener('mouseleave', () => { this.hover = -1; if (this.onHover) this.onHover(-1); });
      canvas.addEventListener('click', e => { const a = this.addrFromEvent(e); if (this.onClick && a >= 0) this.onClick(a); });
      this.resize();
    }

    setMachine(m) {
      this.machine = m;
      this.cowsVis.clear();
      this.flashes.clear();
      this.bubbles = [];
      this.particles = [];
      this.rows = Math.ceil(m.size / this.cols);
      this.resize();
    }

    resize() {
      const wrap = this.canvas.parentElement;
      const w = Math.max(300, wrap ? wrap.clientWidth : 800);
      const rows = this.rows || 16;
      this.margin = Math.max(14, Math.round(w * 0.035));
      this.cell = (w - this.margin * 2) / this.cols;
      const h = Math.round(rows * this.cell + this.margin * 2);
      const dpr = root.devicePixelRatio || 1;
      this.dpr = dpr;
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.height = h + 'px';
      this.bg = null;
    }

    // ---- géométrie ------------------------------------------------------
    cellXY(addr) {
      const r = Math.floor(addr / this.cols);
      let c = addr % this.cols;
      if (r % 2 === 1) c = this.cols - 1 - c;
      return { x: this.margin + c * this.cell + this.cell / 2, y: this.margin + r * this.cell + this.cell / 2, row: r, col: c };
    }
    facing(addr) { return Math.floor(addr / this.cols) % 2 === 0 ? 1 : -1; }

    addrFromEvent(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - this.margin, y = e.clientY - rect.top - this.margin;
      const c = Math.floor(x / this.cell), r = Math.floor(y / this.cell);
      if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return -1;
      const col = r % 2 === 1 ? this.cols - 1 - c : c;
      const a = r * this.cols + col;
      return this.machine && a < this.machine.size ? a : -1;
    }
    handleMove(e) {
      const a = this.addrFromEvent(e);
      if (a !== this.hover) { this.hover = a; if (this.onHover) this.onHover(a); }
    }

    // ---- fond : herbe, chemin, clôture ----------------------------------
    buildBackground() {
      const c = document.createElement('canvas');
      c.width = this.canvas.width; c.height = this.canvas.height;
      const g = c.getContext('2d');
      g.scale(this.dpr, this.dpr);
      const W = this.w, H = this.h, cs = this.cell, M = this.margin;
      // herbe
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#8fcf5f'); grad.addColorStop(1, '#6fb446');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      // touffes aléatoires
      for (let i = 0; i < W * H / 90; i++) {
        const x = hash(i * 7 + 1) * W, y = hash(i * 13 + 5) * H;
        g.strokeStyle = hash(i) > 0.5 ? 'rgba(60,120,40,0.35)' : 'rgba(190,235,140,0.35)';
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 3) - 0.5) * 4, y - 3 - hash(i * 11) * 4); g.stroke();
      }
      // le ruban : un chemin d'herbe plus tendre qui serpente
      g.lineCap = 'round'; g.lineJoin = 'round';
      const path = () => {
        g.beginPath();
        const size = this.machine ? this.machine.size : this.cols * (this.rows || 16);
        const p0 = this.cellXY(0);
        g.moveTo(p0.x, p0.y);
        for (let a = 1; a < size; a++) { const p = this.cellXY(a); g.lineTo(p.x, p.y); }
        // retour au début par la gauche (le ruban est circulaire)
        const pl = this.cellXY(size - 1);
        const lx = M * 0.5;
        g.lineTo(lx, pl.y); g.lineTo(lx, p0.y); g.lineTo(p0.x, p0.y);
      };
      path(); g.strokeStyle = 'rgba(70,120,40,0.35)'; g.lineWidth = cs * 0.92; g.stroke();
      path(); g.strokeStyle = '#a6dc72'; g.lineWidth = cs * 0.78; g.stroke();
      // cases : petites touffes au centre
      const size = this.machine ? this.machine.size : 400;
      for (let a = 0; a < size; a++) {
        const p = this.cellXY(a);
        g.fillStyle = 'rgba(80,150,50,0.25)';
        g.beginPath(); g.arc(p.x, p.y, cs * 0.08, 0, Math.PI * 2); g.fill();
        if (a % 25 === 0) {
          g.fillStyle = 'rgba(40,70,20,0.55)';
          g.font = `${Math.max(8, cs * 0.26)}px sans-serif`;
          g.textAlign = 'center';
          g.fillText(String(a), p.x, p.y - cs * 0.3);
        }
      }
      // petites fleurs
      for (let i = 0; i < 40; i++) {
        const x = hash(i * 31 + 3) * W, y = hash(i * 17 + 9) * H;
        if (x > M && x < W - M && y > M && y < H - M) continue;
        g.fillStyle = ['#fff', '#ffe25b', '#f7a1c4'][i % 3];
        for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(an) * 2.5, y + Math.sin(an) * 2.5, 1.8, 0, 7); g.fill(); }
        g.fillStyle = '#e8a317'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill();
      }
      // clôture en bois
      g.strokeStyle = '#8b5a2b'; g.lineWidth = Math.max(3, M * 0.22);
      g.strokeRect(M * 0.25, M * 0.25, W - M * 0.5, H - M * 0.5);
      g.strokeStyle = '#b07a43'; g.lineWidth = Math.max(1.5, M * 0.1);
      g.strokeRect(M * 0.25, M * 0.25, W - M * 0.5, H - M * 0.5);
      g.fillStyle = '#6e4420';
      const post = Math.max(4, M * 0.42);
      for (let x = M * 0.25; x <= W; x += cs * 2.5) { g.fillRect(x - post / 2, M * 0.25 - post / 2, post, post); g.fillRect(x - post / 2, H - M * 0.25 - post / 2, post, post); }
      for (let y = M * 0.25; y <= H; y += cs * 2.5) { g.fillRect(M * 0.25 - post / 2, y - post / 2, post, post); g.fillRect(W - M * 0.25 - post / 2, y - post / 2, post, post); }
      this.bg = c;
    }

    // ---- événements de la machine -----------------------------------------
    /** Prépare l'animation d'un événement. duration en ms. */
    onEvent(ev, duration, moo) {
      const now = performance.now();
      const m = this.machine;
      const p = m.players[ev.player];
      let v = this.cowsVis.get(ev.cow);
      if (!v) { v = this.makeVis(ev.cow, ev.from, ev.player, ev.calf); this.cowsVis.set(ev.cow, v); }
      const dist = Math.abs(ev.to - ev.from);
      const longJump = ev.jump || (dist > 4 && dist < m.size - 4);
      v.from = v.cur || this.cellXY(ev.from);
      v.to = this.cellXY(ev.to);
      v.t0 = now; v.dur = duration;
      v.jump = longJump;
      v.addr = ev.to;
      const dx = v.to.x - v.from.x;
      if (Math.abs(dx) > 1) v.facing = dx > 0 ? 1 : -1;
      if (duration > 30 && moo) this.bubbles.push({ cow: ev.cow, text: moo, t0: now, dur: Math.max(500, duration * 1.6), color: p.color });
      if (this.bubbles.length > 12) this.bubbles.splice(0, this.bubbles.length - 12);
      ev.writes.forEach(a => this.flashes.set(a, now));
      if (ev.ate) this.burst(ev.ateAt != null ? ev.ateAt : ev.from, ev.natural ? ['#ffd54a', '#e67e22', '#ff6b81'] : ['#ccc'], ev.natural ? 14 : 5, 'heart');
      if (ev.spawned) {
        const c = this.makeVis(ev.spawned.id, ev.spawned.pc, ev.player, true);
        c.from = this.cellXY(ev.from); c.to = this.cellXY(ev.spawned.pc); c.t0 = now; c.dur = Math.max(200, duration); c.jump = true;
        this.cowsVis.set(ev.spawned.id, c);
        this.burst(ev.spawned.pc, ['#fff', '#ffe25b'], 10, 'star');
      }
      if (ev.died) {
        v.dead = now;
        this.burst(ev.from, ['#6b3e1f', '#8e5a2b', '#4a2a12'], 22, 'splat');
      }
    }

    makeVis(id, addr, player, calf) {
      const p = this.cellXY(addr);
      return { id, player, calf: !!calf, from: p, to: p, cur: p, t0: 0, dur: 1, jump: false, facing: this.facing(addr), addr, seed: id * 977, dead: 0 };
    }

    burst(addr, colors, n, kind) {
      const p = this.cellXY(addr);
      const now = performance.now();
      for (let i = 0; i < n; i++) {
        const an = Math.random() * Math.PI * 2, sp = (0.5 + Math.random()) * this.cell * 0.05;
        this.particles.push({ x: p.x, y: p.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - this.cell * 0.04, t0: now, life: 700 + Math.random() * 500, color: colors[i % colors.length], kind });
      }
      if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
    }

    /** Synchronise les vaches visibles avec la machine (après un reset ou à grande vitesse). */
    syncCows(snap) {
      const m = this.machine; if (!m) return;
      const alive = new Set();
      m.players.forEach(p => p.cows.forEach(c => {
        alive.add(c.id);
        let v = this.cowsVis.get(c.id);
        if (!v) { v = this.makeVis(c.id, c.pc, p.index, c.calf); this.cowsVis.set(c.id, v); }
        if (snap || v.addr !== c.pc) {
          const q = this.cellXY(c.pc);
          if (snap) { v.from = v.to = v.cur = q; v.t0 = 0; }
          else { v.from = v.cur; v.to = q; v.t0 = performance.now(); v.dur = 60; v.jump = false; }
          v.addr = c.pc;
          v.facing = this.facing(c.pc);
        }
      }));
      const now = performance.now();
      for (const [id, v] of this.cowsVis) if (!alive.has(id) && !(v.dead && now - v.dead < 1500)) this.cowsVis.delete(id);
    }

    // ---- dessin -----------------------------------------------------------
    draw() {
      const m = this.machine;
      const g = this.ctx;
      if (!this.bg) this.buildBackground();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(this.bg, 0, 0);
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!m) return;
      const now = performance.now();
      const cs = this.cell;

      // cases
      for (let a = 0; a < m.size; a++) {
        const v = m.core[a], o = m.owner[a];
        const p = this.cellXY(a);
        if (v === 0 && o === -1) continue;
        const d = CW.decode(v);
        if (d && d.op === CW.OP.BURGER) { this.drawBurger(g, p.x, p.y, cs * 0.8, !m.natural[a]); continue; }
        if (d && d.op === CW.OP.BOUSE) { this.drawBouse(g, p.x, p.y, cs * 0.8, o >= 0 ? m.players[o].color : null); continue; }
        if (!d && !this.showNumbers && m.inked[a] && isLetter(v)) { drawGrassLetter(g, p.x, p.y, cs, v); continue; }
        const color = o >= 0 && m.players[o] ? m.players[o].color : '#9b8a5a';
        const s = cs * 0.84;
        g.fillStyle = rgba(color, v === 0 ? 0.16 : 0.42);
        roundRect(g, p.x - s / 2, p.y - s / 2, s, s, s * 0.22); g.fill();
        if (v !== 0) {
          g.strokeStyle = rgba(color, 0.85); g.lineWidth = 1.2; g.stroke();
          g.fillStyle = '#2b2a1a';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          if (this.showNumbers || !d) {
            const txt = String(v);
            g.font = `600 ${Math.max(7, cs * (txt.length > 4 ? 0.22 : txt.length > 2 ? 0.28 : 0.36))}px ui-monospace, monospace`;
            g.fillText(txt, p.x, p.y + 1);
          } else {
            g.font = `700 ${Math.max(8, cs * (d.def.glyph.length > 1 ? 0.34 : 0.46))}px system-ui, sans-serif`;
            g.fillText(d.def.glyph, p.x, p.y + 1);
          }
        }
      }

      // éclairs d'écriture
      for (const [a, t] of this.flashes) {
        const k = (now - t) / 450;
        if (k >= 1) { this.flashes.delete(a); continue; }
        const p = this.cellXY(a);
        g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 2.5;
        g.beginPath(); g.arc(p.x, p.y, cs * (0.3 + 0.35 * k), 0, Math.PI * 2); g.stroke();
      }

      // case survolée
      if (this.hover >= 0) {
        const p = this.cellXY(this.hover);
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 3]);
        roundRect(g, p.x - cs / 2, p.y - cs / 2, cs, cs, cs * 0.2); g.stroke(); g.setLineDash([]);
      }

      // museaux (le Meuh) : une truffe rose sur la case que flaire chaque vache
      m.players.forEach(pl => { if (pl.alive) pl.cows.forEach(c => { if (c.sniffs) this.drawMuzzle(g, this.cellXY(c.muzzle), cs, pl.color); }); });

      // vaches (les mortes d'abord, puis par ligne)
      const list = [...this.cowsVis.values()].sort((a, b) => (a.cur ? a.cur.y : 0) - (b.cur ? b.cur.y : 0));
      for (const v of list) {
        const pl = m.players[v.player]; if (!pl) continue;
        let t = v.dur > 0 ? Math.min(1, (now - v.t0) / v.dur) : 1;
        const e = easeInOut(t);
        const x = v.from.x + (v.to.x - v.from.x) * e;
        let y = v.from.y + (v.to.y - v.from.y) * e;
        let lift = 0;
        if (v.jump && t < 1) {
          const dist = Math.hypot(v.to.x - v.from.x, v.to.y - v.from.y);
          lift = Math.sin(Math.PI * t) * Math.min(cs * 3, cs * 0.8 + dist * 0.25);
        }
        v.cur = { x, y };
        const walking = t < 1 && !v.jump;
        const size = cs * (v.calf ? 0.95 : 1.35);
        let alpha = 1, sink = 0;
        if (v.dead) {
          const k = (now - v.dead) / 1500;
          if (k >= 1) continue;
          alpha = 1 - k * k; sink = k;
        }
        g.save();
        g.globalAlpha = alpha;
        this.drawCow(g, x, y - lift, size, pl.color, v.facing, walking ? now / 70 : 0, { calf: v.calf, lift, seed: v.seed, sink, dead: !!v.dead, shadowY: y });
        g.restore();
      }

      // particules
      this.particles = this.particles.filter(pt => {
        const k = (now - pt.t0) / pt.life;
        if (k >= 1) return false;
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += cs * 0.002;
        g.globalAlpha = 1 - k;
        g.fillStyle = pt.color;
        if (pt.kind === 'heart') { g.font = `${cs * 0.35}px sans-serif`; g.textAlign = 'center'; g.fillText('♥', pt.x, pt.y); }
        else if (pt.kind === 'star') { g.font = `${cs * 0.35}px sans-serif`; g.textAlign = 'center'; g.fillText('✦', pt.x, pt.y); }
        else { g.beginPath(); g.arc(pt.x, pt.y, cs * 0.07 * (1 - k * 0.5), 0, 7); g.fill(); }
        g.globalAlpha = 1;
        return true;
      });

      // bulles de meuglement
      this.bubbles = this.bubbles.filter(b => {
        const k = (now - b.t0) / b.dur;
        if (k >= 1) return false;
        const v = this.cowsVis.get(b.cow);
        if (!v || !v.cur) return false;
        const a = k < 0.1 ? k / 0.1 : k > 0.75 ? (1 - k) / 0.25 : 1;
        this.drawBubble(g, v.cur.x, v.cur.y - cs * 1.05 - (v.jump ? cs * 0.5 : 0), b.text, b.color, a);
        return true;
      });
    }

    drawBubble(g, x, y, text, color, alpha) {
      const cs = this.cell;
      g.save();
      g.globalAlpha = alpha;
      g.font = `italic 700 ${Math.max(10, cs * 0.38)}px Georgia, serif`;
      const w = g.measureText(text).width + cs * 0.4, h = cs * 0.55;
      let bx = Math.max(4, Math.min(this.w - w - 4, x - w / 2));
      const by = Math.max(2, y - h);
      g.fillStyle = '#fffdf2'; g.strokeStyle = color; g.lineWidth = 2;
      roundRect(g, bx, by, w, h, h / 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - 4, by + h - 1); g.lineTo(x, by + h + 6); g.lineTo(x + 4, by + h - 1); g.closePath();
      g.fill(); g.stroke();
      g.fillStyle = '#3a2a14'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, bx + w / 2, by + h / 2 + 1);
      g.restore();
    }

    drawBurger(g, x, y, s, plastic) {
      g.save();
      if (plastic) g.globalAlpha = 0.55;
      const w = s * 0.78, h = s * 0.6;
      g.fillStyle = '#d98b2b'; // pain du haut
      g.beginPath(); g.ellipse(x, y - h * 0.12, w / 2, h * 0.38, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#7ec850'; g.fillRect(x - w / 2, y - h * 0.08, w, h * 0.12); // salade
      g.fillStyle = '#6b3a1e'; roundRect(g, x - w / 2, y + h * 0.02, w, h * 0.2, h * 0.08); g.fill(); // steak
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x - w * 0.45, y + h * 0.02); g.lineTo(x + w * 0.45, y + h * 0.02); g.lineTo(x + w * 0.1, y + h * 0.12); g.fill(); // fromage
      g.fillStyle = '#d98b2b'; roundRect(g, x - w / 2, y + h * 0.22, w, h * 0.18, h * 0.08); g.fill();
      g.fillStyle = '#fff6d6';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x - w * 0.25 + i * w * 0.17, y - h * 0.32 + (i % 2) * 3, 1.3, 0.8, 0.5, 0, 7); g.fill(); }
      g.restore();
    }

    drawBouse(g, x, y, s, color) {
      g.save();
      if (color) { g.fillStyle = rgba(color, 0.25); g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.fill(); }
      const c1 = '#6b3e1f', c2 = '#8e5a2b';
      g.fillStyle = c1;
      g.beginPath(); g.ellipse(x, y + s * 0.2, s * 0.38, s * 0.15, 0, 0, 7); g.fill();
      g.fillStyle = c2;
      g.beginPath(); g.ellipse(x, y + s * 0.07, s * 0.28, s * 0.13, 0, 0, 7); g.fill();
      g.fillStyle = c1;
      g.beginPath(); g.ellipse(x, y - s * 0.05, s * 0.18, s * 0.11, 0, 0, 7); g.fill();
      g.fillStyle = c2;
      g.beginPath(); g.ellipse(x + s * 0.03, y - s * 0.15, s * 0.08, s * 0.07, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.ellipse(x - s * 0.08, y + s * 0.04, s * 0.06, s * 0.03, -0.3, 0, 7); g.fill();
      // mouches
      const t = performance.now() / 300 + x;
      g.fillStyle = '#222';
      g.beginPath(); g.arc(x + Math.cos(t) * s * 0.3, y - s * 0.3 + Math.sin(t * 1.3) * s * 0.08, 1.2, 0, 7); g.fill();
      g.restore();
    }

    /** Une vache, vue de profil. (x,y) = centre de la case, s = taille de case. */
    drawMuzzle(g, p, cs, color) {
      const w = cs * 0.34, h = cs * 0.24;
      g.save();
      g.translate(p.x, p.y - cs * 0.36);
      g.fillStyle = '#f4a6b8'; g.strokeStyle = color; g.lineWidth = Math.max(1.2, cs * 0.07);
      g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#7a3044';
      g.beginPath(); g.ellipse(-w * 0.4, 0, w * 0.15, h * 0.32, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(w * 0.4, 0, w * 0.15, h * 0.32, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    drawCow(g, x, y, s, color, facing, phase, o) {
      o = o || {};
      // ombre au sol
      g.save();
      const sh = o.shadowY != null ? o.shadowY : y;
      g.fillStyle = 'rgba(0,0,0,0.22)';
      const shScale = o.lift ? Math.max(0.4, 1 - o.lift / (s * 4)) : 1;
      g.beginPath(); g.ellipse(x, sh + s * 0.36, s * 0.45 * shScale, s * 0.1 * shScale, 0, 0, 7); g.fill();
      g.restore();

      g.save();
      g.translate(x, y + (o.sink || 0) * s * 0.3);
      g.scale(facing, 1);
      const bw = s * 0.42, bh = s * 0.25;
      const legSwing = Math.sin(phase) * s * 0.05;
      const air = o.lift > 2;
      // pattes
      g.fillStyle = '#f3efe6'; g.strokeStyle = '#3b2f2a'; g.lineWidth = Math.max(1, s * 0.03);
      const legs = [[-bw * 0.6, 1], [-bw * 0.3, -1], [bw * 0.35, 1], [bw * 0.62, -1]];
      legs.forEach(([lx, dir]) => {
        const sw = air ? (dir * s * 0.06) : legSwing * dir;
        g.save(); g.translate(lx, bh * 0.5);
        g.rotate(air ? dir * 0.5 : sw / (s * 0.3));
        g.fillRect(-s * 0.035, 0, s * 0.07, s * 0.2);
        g.strokeRect(-s * 0.035, 0, s * 0.07, s * 0.2);
        g.fillStyle = '#3b2f2a'; g.fillRect(-s * 0.04, s * 0.17, s * 0.08, s * 0.045); g.fillStyle = '#f3efe6';
        g.restore();
      });
      // queue
      g.strokeStyle = '#3b2f2a'; g.lineWidth = Math.max(1, s * 0.03);
      g.beginPath(); g.moveTo(-bw * 0.95, -bh * 0.4);
      g.quadraticCurveTo(-bw * 1.25, -bh * 0.1 + Math.sin(phase * 0.7 + 1) * s * 0.03, -bw * 1.15, bh * 0.5); g.stroke();
      g.fillStyle = '#3b2f2a'; g.beginPath(); g.ellipse(-bw * 1.15, bh * 0.55, s * 0.03, s * 0.05, 0, 0, 7); g.fill();
      // corps
      g.fillStyle = '#fbf8f1'; g.strokeStyle = '#3b2f2a'; g.lineWidth = Math.max(1.2, s * 0.035);
      g.beginPath(); g.ellipse(0, 0, bw, bh, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      // taches (propres à chaque vache)
      g.save(); g.beginPath(); g.ellipse(0, 0, bw, bh, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#2d2420';
      for (let i = 0; i < 3; i++) {
        const sx = (hash(o.seed + i * 3) - 0.5) * bw * 1.6, sy = (hash(o.seed + i * 3 + 1) - 0.5) * bh * 1.4;
        const r = s * (0.07 + hash(o.seed + i * 3 + 2) * 0.08);
        g.beginPath(); g.ellipse(sx, sy, r * 1.3, r, hash(o.seed + i) * 3, 0, 7); g.fill();
      }
      g.restore();
      // pis
      if (!o.calf) { g.fillStyle = '#f4a6b7'; g.beginPath(); g.ellipse(bw * 0.15, bh * 0.92, s * 0.07, s * 0.045, 0, 0, 7); g.fill(); }
      // tête
      const hx = bw * 0.98, hy = -bh * 0.55;
      g.save(); g.translate(hx, hy);
      // cornes
      if (!o.calf) {
        g.fillStyle = '#f2e3b3'; g.strokeStyle = '#3b2f2a'; g.lineWidth = Math.max(1, s * 0.02);
        g.beginPath(); g.moveTo(-s * 0.04, -s * 0.12); g.quadraticCurveTo(-s * 0.06, -s * 0.24, s * 0.02, -s * 0.26); g.quadraticCurveTo(-s * 0.0, -s * 0.18, s * 0.03, -s * 0.12); g.fill(); g.stroke();
      }
      // oreille
      g.fillStyle = '#2d2420';
      g.beginPath(); g.ellipse(-s * 0.1, -s * 0.06, s * 0.08, s * 0.035, -0.5, 0, 7); g.fill();
      // crâne
      g.fillStyle = '#fbf8f1'; g.strokeStyle = '#3b2f2a'; g.lineWidth = Math.max(1.2, s * 0.03);
      g.beginPath(); g.ellipse(s * 0.04, 0, s * 0.14, s * 0.13, 0.2, 0, 7); g.fill(); g.stroke();
      // museau
      g.fillStyle = '#f7b9c4';
      g.beginPath(); g.ellipse(s * 0.15, s * 0.06, s * 0.09, s * 0.07, 0.1, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#7a3b48';
      g.beginPath(); g.arc(s * 0.15, s * 0.05, s * 0.014, 0, 7); g.arc(s * 0.2, s * 0.06, s * 0.014, 0, 7); g.fill();
      // œil
      g.fillStyle = '#1b1410';
      if (o.dead) { g.lineWidth = Math.max(1, s * 0.02); g.strokeStyle = '#1b1410'; g.beginPath(); g.moveTo(s * 0.0, -s * 0.06); g.lineTo(s * 0.05, -s * 0.01); g.moveTo(s * 0.05, -s * 0.06); g.lineTo(s * 0.0, -s * 0.01); g.stroke(); }
      else {
        g.beginPath(); g.arc(s * 0.04, -s * 0.035, s * 0.025, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.048, -s * 0.045, s * 0.009, 0, 7); g.fill();
      }
      g.restore();
      // collier + cloche à la couleur du joueur
      g.strokeStyle = color; g.lineWidth = Math.max(2, s * 0.06);
      g.beginPath(); g.moveTo(bw * 0.72, -bh * 0.72); g.lineTo(bw * 0.88, bh * 0.05); g.stroke();
      g.fillStyle = '#f5c542'; g.strokeStyle = '#8a6a10'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(bw * 0.86, bh * 0.0); g.lineTo(bw * 0.78, bh * 0.45); g.lineTo(bw * 1.0, bh * 0.45); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }

  // Une lettre tondue dans l'herbe : les entiers 32 à 90 (espace, chiffres, ponctuation, majuscules en ASCII)
  // ne sont jamais des instructions ; le pré les affiche comme des lettres.
  function isLetter(v) { return v >= 32 && v <= 90; }
  function drawGrassLetter(g, x, y, cs, v) {
    const s = cs * 0.9;
    g.fillStyle = 'rgba(232, 245, 190, 0.85)'; // herbe rase
    roundRect(g, x - s / 2, y - s / 2, s, s, s * 0.18); g.fill();
    if (v === 32) return;
    g.fillStyle = '#3f6e22';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.max(9, cs * 0.66)}px Georgia, 'Times New Roman', serif`;
    g.fillText(String.fromCharCode(v), x, y + cs * 0.04);
  }
  CW.isLetter = isLetter;
  CW.drawGrassLetter = drawGrassLetter;

  CW.Field = Field;
  CW.drawCowIcon = function (canvas, color, calf) {
    const g = canvas.getContext('2d');
    const dpr = root.devicePixelRatio || 1;
    const w = canvas.width = canvas.clientWidth * dpr || 48 * dpr;
    const h = canvas.height = canvas.clientHeight * dpr || 40 * dpr;
    g.scale(dpr, dpr);
    Field.prototype.drawCow.call({}, g, w / dpr / 2 - 2, h / dpr / 2, Math.min(w, h) / dpr * 0.95, color, 1, 0, { seed: color.length * 31 + color.charCodeAt(1), calf });
  };
})(typeof window !== 'undefined' ? window : globalThis);
