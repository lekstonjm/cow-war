/*
 * COW WAR — La Bataille du Pré
 * Machine virtuelle : un ruban d'herbe circulaire, des vaches têtes de lecture.
 *
 * Chaque case du ruban contient un entier.
 * Une instruction occupe 1 + n cases : la case "action" puis ses n opérandes.
 *
 *   action = op + 100*modeA + 1000*modeB + 10000*modeC
 *
 * Chaque vache a une MAISON (au départ : le début de son programme). Toutes les
 * adresses sont comptées depuis la maison. L'action MM (INSTALLE) déménage la
 * maison sur la case courante.
 *
 * Modes des opérandes :
 *   0 VALEUR        n
 *   1 VALEUR ?      hasard(n)
 *   2 ESTOMAC       R[n]
 *   3 ESTOMAC ?     hasard(R[n])
 *   4 w n           case maison + n
 *   5 W n           case maison − n
 *   6 w R           case maison + R[n]
 *   7 W R           case maison − R[n]
 *   8 w n?          case maison + hasard(n)
 *   9 W n?          case maison − hasard(n)
 * Quand une instruction a besoin d'une adresse (saut, copie, destination…) et
 * qu'on lui donne une simple valeur v, l'adresse est maison + v.
 *
 * Une vache qui tombe sur un entier qu'elle ne sait pas interpréter avance d'une case.
 *
 * LE MEUH! (codes 19 à 27) : neuf instructions sans opérande, à la brainfuck, qui
 * s'écrivent par paires de « Meuh. », « Meuh? », « Meuh! » (comme le langage Ook!).
 * Chaque vache a aussi un MUSEAU, une seconde tête posée sur le ruban (au départ :
 * juste après son programme) : on le déplace, on ajoute ou retire 1 à la case
 * dessous, on boucle tant que cette case n'est pas de l'herbe, on l'avale dans la
 * panse (un burger du fermier est mangé) ou on y recrache la panse. Et la vache
 * peut sauter sur sa truffe : elle y recopie tout son programme et y recommence.
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};

  const MODE = { VAL: 0, VALR: 1, REG: 2, REGR: 3, FWD: 4, BWD: 5, FWDR: 6, BWDR: 7, FWDRND: 8, BWDRND: 9 };
  const MODE_COUNT = 10;

  // code, mnémonique, action meuglée, arité, description
  const OPS = [
    { code: 0,  name: 'HERBE',    moo: 'Hmm',   arity: 0, glyph: '',   desc: "De l'herbe. La vache broute et avance d'une case." },
    { code: 1,  name: 'BOUSE',    moo: 'Prout', arity: 0, glyph: '💩', desc: 'Une bouse ! La vache qui marche dedans est embourbée : elle est éliminée.' },
    { code: 2,  name: 'BURGER',   moo: 'Miam',  arity: 0, glyph: '🍔', desc: "Un burger. La vache le mange (+1 point s'il vient du fermier) et avance." },
    { code: 3,  name: 'MOV',      moo: 'm',     arity: 2, glyph: '→',  desc: 'Déplacer : B ← A (une seule case ou un estomac).' },
    { code: 4,  name: 'COPIE',    moo: 'M',     arity: 3, glyph: '⧉',  desc: 'Copier C cases contiguës de A vers B (64 max).' },
    { code: 5,  name: 'ADD',      moo: 'Mm',    arity: 2, glyph: '+',  desc: 'Ajouter : B ← B + A' },
    { code: 6,  name: 'SUB',      moo: 'mm',    arity: 2, glyph: '−',  desc: 'Soustraire : B ← B − A' },
    { code: 7,  name: 'MUL',      moo: 'Mmm',   arity: 2, glyph: '×',  desc: 'Multiplier : B ← B × A' },
    { code: 8,  name: 'DIV',      moo: 'mmm',   arity: 2, glyph: '÷',  desc: 'Diviser : B ← quotient de B par A (par zéro : rien ne se passe)' },
    { code: 9,  name: 'MOD',      moo: 'mmM',   arity: 2, glyph: '%',  desc: 'Reste : B ← reste de B par A (par zéro : rien ne se passe)' },
    { code: 10, name: 'INSTALLE', moo: 'MM',    arity: 0, glyph: '🏠', desc: "S'installer ici : la maison de la vache devient cette case. Toutes ses adresses sont comptées depuis sa maison." },
    { code: 11, name: 'SAUT',     moo: 'mmmm',  arity: 1, glyph: '↷',  desc: 'Sauter en A.' },
    { code: 12, name: 'SAUTZ',    moo: 'Mmmm',  arity: 2, glyph: '↷0', desc: 'Sauter en A si B vaut zéro.' },
    { code: 13, name: 'SAUTNZ',   moo: 'MMmm',  arity: 2, glyph: '↷≠', desc: 'Sauter en A si B ne vaut pas zéro.' },
    { code: 14, name: 'DECSAUT',  moo: 'MMMm',  arity: 2, glyph: '↷−', desc: 'B ← B − 1, puis sauter en A si B ne vaut pas zéro.' },
    { code: 15, name: 'SIEGAL',   moo: 'mmmmm', arity: 2, glyph: '=?', desc: "Si A = B, exécuter l'instruction suivante, sinon l'enjamber." },
    { code: 16, name: 'SIDIFF',   moo: 'Mmmmm', arity: 2, glyph: '≠?', desc: "Si A ≠ B, exécuter l'instruction suivante, sinon l'enjamber." },
    { code: 17, name: 'SIINF',    moo: 'MMmmm', arity: 2, glyph: '<?', desc: "Si A < B, exécuter l'instruction suivante, sinon l'enjamber." },
    { code: 18, name: 'VEAU',     moo: 'mM',    arity: 1, glyph: '🐄', desc: 'Mettre bas un veau en A : une nouvelle tête pour le troupeau (8 max). Il hérite des estomacs et de la maison de sa mère.' },
    // ---- le Meuh : huit lettres, à la brainfuck ----
    // (les paires de « Meuh » suivent la table du langage Ook!, lui-même cousin de brainfuck)
    { code: 19, name: 'RECULE',  moo: 'RECULE',  meuh: 'Meuh? Meuh.', letter: 'm', arity: 0, glyph: '◂', desc: "Le museau recule d'une case." },
    { code: 20, name: 'AVANCE',  moo: 'AVANCE',  meuh: 'Meuh. Meuh?', letter: 'M', arity: 0, glyph: '▸', desc: "Le museau avance d'une case." },
    { code: 21, name: 'MOINS',   moo: 'MOINS',   meuh: 'Meuh! Meuh!', letter: 'e', arity: 0, glyph: '▿', desc: 'Retirer 1 à la case sous le museau.' },
    { code: 22, name: 'PLUS',    moo: 'PLUS',    meuh: 'Meuh. Meuh.', letter: 'E', arity: 0, glyph: '▵', desc: "Ajouter 1 à la case sous le museau (de l'herbe devient une bouse, une bouse un burger…)." },
    { code: 23, name: 'TANTQUE', moo: 'TANTQUE', meuh: 'Meuh! Meuh?', letter: 'u', arity: 0, glyph: '⟦', desc: "Début de boucle : si la case sous le museau est de l'herbe, sauter après la fin de boucle correspondante." },
    { code: 24, name: 'REFAIS',  moo: 'REFAIS',  meuh: 'Meuh? Meuh!', letter: 'U', arity: 0, glyph: '⟧', desc: "Fin de boucle : si la case sous le museau n'est pas de l'herbe, revenir au début de la boucle." },
    { code: 25, name: 'AVALE',   moo: 'AVALE',   meuh: 'Meuh. Meuh!', letter: 'h', arity: 0, glyph: '⤓', desc: 'Avaler la case sous le museau dans la panse (Heu). Un burger du fermier est mangé : +1 point.' },
    { code: 26, name: 'CRACHE',  moo: 'CRACHE',  meuh: 'Meuh! Meuh.', letter: 'H', arity: 0, glyph: '⤒', desc: 'Recracher la panse (Heu) sur la case sous le museau.' },
    { code: 27, name: 'NEZ',     moo: 'NEZ',     meuh: 'Meuh? Meuh?', arity: 0, glyph: '🦘', desc: "Sauter sur sa truffe : la vache recopie tout son programme à partir du museau et y recommence depuis le début (le museau se remet juste après)." },
  ];
  const OP = {};
  OPS.forEach(o => { OP[o.name] = o.code; });

  const MAX_HERD = 8;
  const MAX_COPY = 64;
  const NREG = 4;
  const REG_NAMES = ['Panse', 'Bonnet', 'Feuillet', 'Caillette'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function toInt(v) {
    if (!Number.isFinite(v)) return 0;
    v = Math.trunc(v);
    // garde des entiers raisonnables
    if (v > 999999999) v = 999999999;
    if (v < -999999999) v = -999999999;
    return v;
  }

  /** Décode un entier en instruction, ou null si la vache ne le comprend pas. */
  function decode(v) {
    if (!Number.isInteger(v) || v < 0 || v >= 100000) return null;
    const op = v % 100;
    const def = OPS[op];
    if (!def) return null;
    const modes = [Math.floor(v / 100) % 10, Math.floor(v / 1000) % 10, Math.floor(v / 10000) % 10];
    for (let i = 0; i < 3; i++) {
      if (modes[i] >= MODE_COUNT) return null;
      // les modes au-delà de l'arité doivent être nuls
      if (i >= def.arity && modes[i] !== 0) return null;
    }
    return { op, def, modes };
  }

  function encode(op, modes) {
    modes = modes || [];
    return op + 100 * (modes[0] || 0) + 1000 * (modes[1] || 0) + 10000 * (modes[2] || 0);
  }

  function instrLength(v) {
    const d = decode(v);
    return d ? 1 + d.def.arity : 1;
  }

  /** Un générateur pseudo-aléatoire reproductible (mulberry32). */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class Machine {
    /**
     * @param {object} opts
     *   size        taille du ruban (défaut 400)
     *   seed        graine du hasard
     *   burgers     nombre de burgers au départ
     *   burgerEvery tous les combien de tours le fermier rajoute un burger
     *   maxBurgers  nombre max de burgers du fermier sur le ruban
     *   maxRounds   nombre max de tours
     */
    constructor(opts) {
      opts = opts || {};
      this.size = opts.size || 400;
      this.seed = opts.seed != null ? opts.seed : (Math.random() * 1e9) | 0;
      this.random = rng(this.seed);
      this.burgersStart = opts.burgers != null ? opts.burgers : 14;
      this.burgerEvery = opts.burgerEvery != null ? opts.burgerEvery : 30;
      this.maxBurgers = opts.maxBurgers != null ? opts.maxBurgers : 20;
      this.maxRounds = opts.maxRounds || 6000;
      this.core = new Array(this.size).fill(0);
      this.owner = new Int8Array(this.size).fill(-1);
      this.natural = new Uint8Array(this.size);   // 1 = vrai burger du fermier
      this.inked = new Uint8Array(this.size);     // 1 = valeur écrite une à une par une vache (le pré l'affiche en lettre si c'est de l'ASCII)
      this.players = [];
      this.round = 0;
      this.turn = 0;           // index du joueur dont c'est le tour
      this.over = false;
      this.result = null;
      this.cowId = 0;
    }

    randInt(n) { return Math.floor(this.random() * n); }

    /**
     * Installe les programmes sur le ruban.
     * programs : [{ name, color, cells:[int], start }]
     */
    load(programs) {
      const n = programs.length;
      const size = this.size;
      const slot = Math.floor(size / Math.max(n, 1));
      const offset = this.randInt(size);
      programs.forEach((p, i) => {
        const len = p.cells.length;
        const room = Math.max(1, slot - len);
        const base = mod(offset + i * slot + this.randInt(room), size);
        for (let k = 0; k < len; k++) {
          const a = mod(base + k, size);
          this.core[a] = toInt(p.cells[k]);
          this.owner[a] = i;
          this.natural[a] = 0;
        }
        const pc = mod(base + (p.start || 0), size);
        this.players.push({
          index: i,
          name: p.name || ('Vache ' + (i + 1)),
          color: p.color || '#c0392b',
          base,
          length: len,
          start: p.start || 0,
          score: 0,
          alive: true,
          diedAt: null,
          cause: null,
          cows: [this.newCow(pc, null, false, base, base + len)],
          next: 0,
          executed: 0,
        });
      });
      for (let b = 0; b < this.burgersStart; b++) this.spawnBurger();
    }

    newCow(pc, regs, calf, home, muzzle) {
      return {
        id: ++this.cowId, pc, home: mod(home != null ? home : pc, this.size),
        muzzle: mod(muzzle != null ? muzzle : pc, this.size), sniffs: false,
        regs: regs ? regs.slice() : new Array(NREG).fill(0), calf: !!calf, prev: pc,
      };
    }

    /** Cherche le u / U correspondant (le Meuh), en partant de pc dans la direction dir. -1 si aucun. */
    matchLoop(pc, dir) {
      const open = OP.TANTQUE, close = OP.REFAIS;
      let depth = 0;
      for (let k = 1; k < this.size; k++) {
        const a = mod(pc + dir * k, this.size);
        const v = this.core[a];
        if (v === (dir > 0 ? open : close)) depth++;
        else if (v === (dir > 0 ? close : open)) { if (depth === 0) return a; depth--; }
      }
      return -1;
    }

    burgerCount() {
      let c = 0;
      for (let i = 0; i < this.size; i++) if (this.natural[i]) c++;
      return c;
    }

    spawnBurger() {
      if (this.burgerCount() >= this.maxBurgers) return -1;
      for (let tries = 0; tries < 40; tries++) {
        const a = this.randInt(this.size);
        if (this.core[a] === 0 && this.owner[a] === -1 && !this.cowAt(a)) {
          this.core[a] = OP.BURGER;
          this.natural[a] = 1;
          return a;
        }
      }
      return -1;
    }

    cowAt(a) {
      for (const p of this.players) for (const c of p.cows) if (c.pc === a) return true;
      return false;
    }

    alivePlayers() { return this.players.filter(p => p.alive); }

    write(addr, value, who, copy) {
      addr = mod(addr, this.size);
      this.core[addr] = toInt(value);
      this.owner[addr] = who;
      this.inked[addr] = copy ? 0 : 1; // une copie de code n'est pas un message
      this.natural[addr] = 0; // un burger écrit par une vache est en plastique
    }

    // ---- résolution des opérandes -------------------------------------
    raw(pc, i) { return this.core[mod(pc + 1 + i, this.size)]; }

    bound(n) { return n > 0 ? n : this.size; }

    /** Adresse désignée par un opérande (toujours comptée depuis la maison). */
    addrOf(cow, pc, mode, v) {
      const h = cow.home;
      let a;
      switch (mode) {
        case MODE.VAL: case MODE.FWD: a = h + v; break;
        case MODE.VALR: case MODE.FWDRND: a = h + this.randInt(this.bound(v)); break;
        case MODE.REG: case MODE.FWDR: a = h + cow.regs[mod(v, NREG)]; break;
        case MODE.REGR: a = h + this.randInt(this.bound(cow.regs[mod(v, NREG)])); break;
        case MODE.BWD: a = h - v; break;
        case MODE.BWDR: a = h - cow.regs[mod(v, NREG)]; break;
        case MODE.BWDRND: a = h - this.randInt(this.bound(v)); break;
        default: a = h + v;
      }
      return mod(a, this.size);
    }

    /** Valeur désignée par un opérande. */
    read(cow, pc, mode, v) {
      switch (mode) {
        case MODE.VAL: return v;
        case MODE.VALR: return this.randInt(this.bound(v));
        case MODE.REG: return cow.regs[mod(v, NREG)];
        case MODE.REGR: return this.randInt(this.bound(cow.regs[mod(v, NREG)]));
      }
      return this.core[this.addrOf(cow, pc, mode, v)];
    }

    store(cow, pc, mode, v, value, who, ev) {
      value = toInt(value);
      if (mode === MODE.REG || mode === MODE.REGR) { cow.regs[mod(v, NREG)] = value; return; }
      const a = this.addrOf(cow, pc, mode, v);
      this.write(a, value, who);
      ev.writes.push(a);
    }

    /**
     * Exécute UNE instruction : celle de la vache courante du joueur dont c'est le tour.
     * Renvoie un événement décrivant ce qui s'est passé (pour l'affichage et le son).
     */
    step() {
      if (this.over) return null;
      // joueur courant (on saute les éliminés)
      let guard = 0;
      while (!this.players[this.turn].alive && guard++ < this.players.length) this.advanceTurn();
      const player = this.players[this.turn];
      const pi = player.index;
      const cow = player.cows[player.next];
      const n = this.size;
      const pc = cow.pc;
      const value = this.core[pc];
      const d = decode(value);
      const ev = { player: pi, cow: cow.id, calf: cow.calf, from: pc, to: null, op: d ? d.op : -1, jump: false, writes: [], died: false, ate: false, natural: false, spawned: null, skipped: false };
      let next = mod(pc + 1, n);
      let dies = false;
      ev.cells = [value];
      if (d) for (let k = 0; k < d.def.arity; k++) ev.cells.push(this.raw(pc, k));

      if (d) {
        const m = d.modes;
        const a = this.raw(pc, 0), b = this.raw(pc, 1), c = this.raw(pc, 2);
        const len = 1 + d.def.arity;
        next = mod(pc + len, n);
        switch (d.op) {
          case OP.HERBE: break;
          case OP.BOUSE: dies = true; break;
          case OP.BURGER:
            ev.ate = true;
            ev.natural = !!this.natural[pc];
            if (this.natural[pc]) player.score++;
            this.core[pc] = 0; this.natural[pc] = 0; this.owner[pc] = -1;
            break;
          case OP.MOV:
            this.store(cow, pc, m[1], b, this.read(cow, pc, m[0], a), pi, ev);
            break;
          case OP.COPIE: {
            const count = Math.max(0, Math.min(MAX_COPY, this.read(cow, pc, m[2], c)));
            const src = this.addrOf(cow, pc, m[0], a);
            const dst = this.addrOf(cow, pc, m[1], b);
            const buf = [];
            for (let k = 0; k < count; k++) buf.push(this.core[mod(src + k, n)]);
            for (let k = 0; k < count; k++) { this.write(dst + k, buf[k], pi, true); ev.writes.push(mod(dst + k, n)); }
            break;
          }
          case OP.ADD: case OP.SUB: case OP.MUL: case OP.DIV: case OP.MOD: {
            const x = this.read(cow, pc, m[0], a);
            const y = this.read(cow, pc, m[1], b);
            let r;
            if (d.op === OP.ADD) r = y + x;
            else if (d.op === OP.SUB) r = y - x;
            else if (d.op === OP.MUL) r = y * x;
            else if (x === 0) { ev.skipped = true; break; }
            else if (d.op === OP.DIV) r = Math.trunc(y / x);
            else r = y % x;
            this.store(cow, pc, m[1], b, r, pi, ev);
            break;
          }
          case OP.INSTALLE:
            cow.home = pc;
            ev.home = pc;
            break;
          case OP.SAUT:
            next = this.addrOf(cow, pc, m[0], a); ev.jump = true;
            break;
          case OP.SAUTZ:
            if (this.read(cow, pc, m[1], b) === 0) { next = this.addrOf(cow, pc, m[0], a); ev.jump = true; }
            break;
          case OP.SAUTNZ:
            if (this.read(cow, pc, m[1], b) !== 0) { next = this.addrOf(cow, pc, m[0], a); ev.jump = true; }
            break;
          case OP.DECSAUT: {
            const v = this.read(cow, pc, m[1], b) - 1;
            this.store(cow, pc, m[1], b, v, pi, ev);
            if (v !== 0) { next = this.addrOf(cow, pc, m[0], a); ev.jump = true; }
            break;
          }
          case OP.SIEGAL: case OP.SIDIFF: case OP.SIINF: {
            const x = this.read(cow, pc, m[0], a);
            const y = this.read(cow, pc, m[1], b);
            const ok = d.op === OP.SIEGAL ? x === y : d.op === OP.SIDIFF ? x !== y : x < y;
            if (!ok) { next = mod(next + instrLength(this.core[next]), n); ev.skipped = true; ev.jump = true; }
            break;
          }
          case OP.VEAU: {
            const at = this.addrOf(cow, pc, m[0], a);
            if (player.cows.length < MAX_HERD) {
              const calf = this.newCow(at, cow.regs, true, cow.home, cow.muzzle);
              player.cows.splice(player.next + 1, 0, calf);
              ev.spawned = { id: calf.id, pc: at };
            }
            break;
          }
          // ---- le Meuh ----
          case OP.RECULE: case OP.AVANCE:
            cow.muzzle = mod(cow.muzzle + (d.op === OP.AVANCE ? 1 : -1), n);
            break;
          case OP.MOINS: case OP.PLUS:
            this.write(cow.muzzle, this.core[cow.muzzle] + (d.op === OP.PLUS ? 1 : -1), pi);
            ev.writes.push(cow.muzzle);
            break;
          case OP.TANTQUE: case OP.REFAIS: {
            const grass = this.core[cow.muzzle] === 0;
            if (d.op === OP.TANTQUE ? grass : !grass) {
              const t = this.matchLoop(pc, d.op === OP.TANTQUE ? 1 : -1);
              if (t >= 0) { next = mod(t + 1, n); ev.jump = true; }
            }
            break;
          }
          case OP.AVALE: {
            const at = cow.muzzle;
            cow.regs[0] = this.core[at];
            if (this.natural[at]) {
              player.score++;
              ev.ate = true; ev.natural = true; ev.ateAt = at;
              this.core[at] = 0; this.natural[at] = 0; this.owner[at] = -1;
            }
            break;
          }
          case OP.CRACHE:
            this.write(cow.muzzle, cow.regs[0], pi);
            ev.writes.push(cow.muzzle);
            break;
          case OP.NEZ: {
            // saute sur sa truffe en emportant son programme
            const len = player.length, src = cow.home, dst = cow.muzzle;
            const buf = [];
            for (let k = 0; k < len; k++) buf.push(this.core[mod(src + k, n)]);
            for (let k = 0; k < len; k++) { this.write(dst + k, buf[k], pi, true); ev.writes.push(mod(dst + k, n)); }
            cow.home = dst;
            cow.muzzle = mod(dst + len, n);
            next = mod(dst + (player.start || 0), n);
            ev.jump = true; ev.home = dst; ev.leap = { from: src, to: dst, len };
            break;
          }
        }
        if (d.op >= OP.RECULE) cow.sniffs = true;
      }
      ev.muzzle = cow.muzzle;

      player.executed++;
      cow.prev = pc;
      if (dies) {
        ev.died = true;
        ev.to = pc;
        const idx = player.cows.indexOf(cow);
        player.cows.splice(idx, 1);
        if (player.cows.length === 0) {
          player.alive = false;
          player.diedAt = this.round;
          player.cause = 'bouse';
          ev.eliminated = true;
          player.next = 0;
        } else {
          player.next = idx % player.cows.length;
        }
      } else {
        cow.pc = next;
        ev.to = next;
        if (ev.spawned) player.next = (player.cows.indexOf(cow) + 2) % player.cows.length;
        else player.next = (player.cows.indexOf(cow) + 1) % player.cows.length;
      }

      this.advanceTurn();
      this.checkEnd();
      return ev;
    }

    advanceTurn() {
      this.turn++;
      if (this.turn >= this.players.length) {
        this.turn = 0;
        this.round++;
        if (this.burgerEvery > 0 && this.round % this.burgerEvery === 0) {
          const a = this.spawnBurger();
          if (a >= 0) this.lastSpawn = { addr: a, round: this.round };
        }
      }
    }

    checkEnd() {
      const alive = this.alivePlayers();
      const multi = this.players.length > 1;
      if (multi && alive.length <= 1) {
        this.finish(alive.length === 1 ? alive[0] : null, alive.length === 1 ? 'survie' : 'personne');
      } else if (!multi && alive.length === 0) {
        this.finish(null, 'solo-mort');
      } else if (this.round >= this.maxRounds) {
        // au temps : le meilleur score parmi les survivantes
        const best = alive.slice().sort((x, y) => y.score - x.score);
        if (!multi) this.finish(best[0] || null, 'solo-temps');
        else if (best.length && (best.length === 1 || best[0].score > best[1].score)) this.finish(best[0], 'burgers');
        else this.finish(null, 'egalite');
      }
    }

    finish(winner, reason) {
      this.over = true;
      this.result = { winner: winner ? winner.index : -1, reason, round: this.round };
    }

    /** Lance un combat entier sans affichage (pour les tests). */
    runToEnd(maxSteps) {
      maxSteps = maxSteps || 1e7;
      let s = 0;
      while (!this.over && s++ < maxSteps) this.step();
      return this.result;
    }
  }

  CW.MODE = MODE;
  CW.OPS = OPS;
  CW.OP = OP;
  CW.NREG = NREG;
  CW.REG_NAMES = REG_NAMES;
  CW.MAX_HERD = MAX_HERD;
  CW.MAX_COPY = MAX_COPY;
  CW.decode = decode;
  CW.encode = encode;
  CW.instrLength = instrLength;
  CW.mod = mod;
  CW.Machine = Machine;
})(typeof window !== 'undefined' ? window : globalThis);
