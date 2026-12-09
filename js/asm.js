/*
 * COW WAR — l'assembleur meuglant.
 *
 * Deux écritures possibles, mélangeables à volonté :
 *
 *  En clair :     boucle:  MOV #BOUSE, @R1
 *  En meuglement: boucle:  Meuh Prrt! @Ro
 *
 * Nombres meuglés :  la PREMIÈRE lettre donne le sens (M = vers l'avant/positif,
 *   m = vers l'arrière/négatif), puis chaque m supplémentaire vaut 100,
 *   chaque e vaut 10 et chaque u vaut 1.
 *     Meeeuuuu = +34     mmmmeuuu = −313     Muu = +2     M = 0
 *
 * Opérandes :
 *   prefixe @           indirect ( @n : pointeur relatif, @Ro : adresse dans l'estomac )
 *   # ou suffixe !      valeur immédiate
 *   * (avant ou après)  adresse absolue
 *   R1..R4 / Ro..Roooo / Panse, Bonnet, Feuillet, Caillette : les 4 estomacs (registres)
 *   une étiquette       distance relative jusqu'à elle
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};
  const { OPS, OP, MODE, encode, decode } = CW;

  const MAX_PROGRAM = 100;

  const MNEMONICS = {
    HERBE: 0, NOP: 0,
    BOUSE: 1,
    BURGER: 2,
    MOV: 3, DEPLACE: 3,
    COPIE: 4, COPY: 4,
    ADD: 5, AJOUTE: 5,
    SUB: 6, RETIRE: 6,
    MUL: 7,
    DIV: 8,
    MOD: 9,
    HASARD: 10, RND: 10,
    SAUT: 11, JMP: 11,
    SAUTZ: 12, JMZ: 12,
    SAUTNZ: 13, JMN: 13,
    DECSAUT: 14, DJN: 14,
    SIEGAL: 15,
    SIDIFF: 16,
    SIINF: 17,
    VEAU: 18, SPL: 18,
    OU: 19, LEA: 19,
  };
  const DATA_WORDS = ['DATA', 'DAT', 'FOIN'];
  const START_LABELS = ['debut', 'début', 'start', 'depart', 'départ'];

  function stripAccents(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /** Reconnaît un opcode (clair ou meuglé). Renvoie le code, 'DATA' ou null. */
  function opFromToken(tok) {
    const up = stripAccents(tok).toUpperCase();
    if (DATA_WORDS.includes(up)) return 'DATA';
    if (Object.prototype.hasOwnProperty.call(MNEMONICS, up)) return MNEMONICS[up];
    const t = stripAccents(tok).toLowerCase();
    let m;
    if (/^hm+$/.test(t)) return OP.HERBE;
    if (/^pr+t+$/.test(t)) return OP.BOUSE;
    if (/^mia+m+$/.test(t)) return OP.BURGER;
    if (/^meu+h$/.test(t)) return OP.MOV;
    if (/^meu+h\?+$/.test(t)) return OP.HASARD;
    if (/^meu+h-?meu+h$/.test(t)) return OP.COPIE;
    if ((m = t.match(/^gr(o+)m+f+$/))) {
      const k = m[1].length;
      if (k >= 1 && k <= 5) return OP.ADD + k - 1;
    }
    if ((m = t.match(/^mo+(w+)$/))) {
      const k = m[1].length;
      if (k >= 1 && k <= 4) return OP.SAUT + k - 1;
    }
    if ((m = t.match(/^r(u+)mph$/))) {
      const k = m[1].length;
      if (k >= 1 && k <= 3) return OP.SIEGAL + k - 1;
    }
    if (/^ve+u+h$/.test(t)) return OP.VEAU;
    if (/^ou+h$/.test(t)) return OP.OU;
    return null;
  }

  const MOO_NUMBER = /^([Mm])(m*)(e*)(u*)$/;
  function parseMooNumber(tok) {
    const m = tok.match(MOO_NUMBER);
    if (!m) return null;
    const v = 100 * m[2].length + 10 * m[3].length + m[4].length;
    return m[1] === 'm' ? -v : v;
  }

  function mooNumber(v) {
    const neg = v < 0;
    let a = Math.abs(v);
    const h = Math.floor(a / 100), t = Math.floor((a % 100) / 10), u = a % 10;
    return (neg ? 'm' : 'M') + 'm'.repeat(h) + 'e'.repeat(t) + 'u'.repeat(u);
  }

  function parseRegister(tok) {
    const t = stripAccents(tok).toLowerCase();
    let m;
    if ((m = t.match(/^r([1-4])$/))) return +m[1] - 1;
    if ((m = t.match(/^r(o{1,4})$/))) return m[1].length - 1;
    const names = ['panse', 'bonnet', 'feuillet', 'caillette'];
    const i = names.indexOf(t);
    return i >= 0 ? i : null;
  }

  function isLabelName(tok) {
    return /^[A-Za-zÀ-ÿ_][\wÀ-ÿ\-]*$/.test(tok)
      && opFromToken(tok) === null
      && parseMooNumber(tok) === null
      && parseRegister(tok) === null;
  }

  /** Analyse un opérande en structure. Lève une erreur en français si invalide. */
  function parseOperand(tok) {
    let s = tok;
    const o = { ind: false, imm: false, abs: false, kind: null, value: null, text: tok };
    if (s.startsWith('@')) { o.ind = true; s = s.slice(1); }
    if (s.startsWith('#')) { o.imm = true; s = s.slice(1); }
    if (s.endsWith('!')) { o.imm = true; s = s.slice(0, -1); }
    if (s.startsWith('*')) { o.abs = true; s = s.slice(1); }
    if (s.endsWith('*')) { o.abs = true; s = s.slice(0, -1); }
    if (!s) throw new Error('opérande vide « ' + tok + ' »');
    if (o.imm && (o.abs || o.ind)) throw new Error('« ' + tok + ' » : une valeur immédiate ne peut pas être aussi absolue ou indirecte');
    if (o.abs && o.ind) throw new Error('« ' + tok + ' » : choisis entre absolu (*) et indirect (@)');

    let r;
    if (/^[+-]?\d+$/.test(s)) { o.kind = 'num'; o.value = parseInt(s, 10); }
    else if ((r = parseMooNumber(s)) !== null) { o.kind = 'num'; o.value = r; }
    else if ((r = parseRegister(s)) !== null) { o.kind = 'reg'; o.value = r; }
    else if ((r = opFromToken(s)) !== null && r !== 'DATA') {
      o.kind = 'const'; o.value = r;
      if (!o.imm) throw new Error('« ' + tok + ' » : une constante s\'utilise en valeur immédiate (#' + OPS[r].name + ' ou ' + OPS[r].moo + '!)');
    }
    else if (isLabelName(s)) { o.kind = 'label'; o.value = s; }
    else throw new Error('je ne comprends pas l\'opérande « ' + tok + ' »');

    if (o.kind === 'reg' && (o.imm || o.abs)) throw new Error('« ' + tok + ' » : un estomac ne peut pas être immédiat ni absolu');
    if (o.kind === 'label' && o.abs) throw new Error('« ' + tok + ' » : une étiquette n\'a pas d\'adresse absolue (le programme est posé au hasard)');
    return o;
  }

  function operandMode(o) {
    if (o.kind === 'reg') return o.ind ? MODE.RIND : MODE.REG;
    if (o.imm) return MODE.IMM;
    if (o.abs) return MODE.ABS;
    if (o.ind) return MODE.IND;
    return MODE.REL;
  }

  /** Découpe un texte source en lignes analysées (sans résoudre les étiquettes). */
  function parse(src) {
    const lines = src.replace(/\r/g, '').split('\n');
    const out = [];
    lines.forEach((line, i) => {
      const L = { line: i + 1, labels: [], op: null, operands: [], comment: null, error: null, src: line, dataWords: null };
      let body = line;
      const sc = body.indexOf(';');
      if (sc >= 0) { L.comment = body.slice(sc + 1); body = body.slice(0, sc); }
      let toks = body.replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean);
      try {
        while (toks.length && toks[0].endsWith(':')) {
          const name = toks.shift().slice(0, -1);
          if (!isLabelName(name)) throw new Error('« ' + name + ' » ne peut pas être une étiquette (mot réservé ou nombre meuglé ?)');
          L.labels.push(name);
        }
        if (toks.length) {
          const opTok = toks.shift();
          const op = opFromToken(opTok);
          if (op === null) throw new Error('instruction inconnue « ' + opTok + ' » (la vache ne comprend pas)');
          L.op = op;
          L.opText = opTok;
          if (op === 'DATA') {
            if (!toks.length) throw new Error('FOIN / DATA attend au moins un nombre');
            L.dataWords = toks.map(t => {
              const o = parseOperand(t);
              if (o.ind || o.abs) throw new Error('FOIN / DATA : « ' + t + ' » doit être un nombre, une étiquette ou une constante');
              if (o.kind === 'reg') throw new Error('FOIN / DATA : pas d\'estomac ici');
              return o;
            });
          } else {
            const ar = OPS[op].arity;
            if (toks.length !== ar) throw new Error(OPS[op].name + ' (' + OPS[op].moo + ') attend ' + ar + ' opérande' + (ar > 1 ? 's' : '') + ', j\'en vois ' + toks.length);
            L.operands = toks.map(parseOperand);
          }
        }
      } catch (e) { L.error = e.message; }
      out.push(L);
    });
    return out;
  }

  /**
   * Assemble un programme.
   * Renvoie { cells, start, errors:[{line,msg}], map:[{line, addr, len}], labels }
   */
  function assemble(src) {
    const parsed = parse(src);
    const errors = [];
    const labels = {};
    const map = [];
    let addr = 0;
    parsed.forEach(L => {
      if (L.error) { errors.push({ line: L.line, msg: L.error }); return; }
      L.labels.forEach(l => {
        const key = l;
        if (labels[key] !== undefined) errors.push({ line: L.line, msg: 'étiquette « ' + l + ' » définie deux fois' });
        labels[key] = addr;
      });
      if (L.op === null) return;
      L.addr = addr;
      L.len = L.op === 'DATA' ? L.dataWords.length : 1 + OPS[L.op].arity;
      map.push({ line: L.line, addr, len: L.len });
      addr += L.len;
    });
    const cells = [];
    parsed.forEach(L => {
      if (L.error || L.op === null) return;
      const resolve = (o, base) => {
        if (o.kind === 'num' || o.kind === 'reg') return o.value;
        if (o.kind === 'const') return o.value;
        if (o.kind === 'label') {
          if (labels[o.value] === undefined) { errors.push({ line: L.line, msg: 'étiquette inconnue « ' + o.value + ' »' }); return 0; }
          return labels[o.value] - base;
        }
        return 0;
      };
      if (L.op === 'DATA') {
        L.dataWords.forEach((o, k) => cells.push(resolve(o, L.addr + k)));
      } else {
        const modes = L.operands.map(operandMode);
        cells.push(encode(L.op, modes));
        L.operands.forEach(o => cells.push(resolve(o, L.addr)));
      }
    });
    if (cells.length > MAX_PROGRAM) errors.push({ line: 0, msg: 'programme trop long : ' + cells.length + ' cases (maximum ' + MAX_PROGRAM + ')' });
    if (cells.length === 0 && !errors.length) errors.push({ line: 0, msg: 'programme vide : la vache n\'a rien à brouter' });
    let start = 0;
    for (const k of Object.keys(labels)) if (START_LABELS.includes(k.toLowerCase())) start = labels[k];
    return { cells, start, errors, map, labels };
  }

  // ---- rendu (traduction) ---------------------------------------------

  function renderOperand(o, style) {
    let core;
    if (o.kind === 'num') core = style === 'moo' ? mooNumber(o.value) : String(o.value);
    else if (o.kind === 'reg') core = style === 'moo' ? 'R' + 'o'.repeat(o.value + 1) : 'R' + (o.value + 1);
    else if (o.kind === 'const') core = style === 'moo' ? OPS[o.value].moo : OPS[o.value].name;
    else core = o.value;
    if (style === 'moo') {
      return (o.ind ? '@' : '') + core + (o.imm ? '!' : '') + (o.abs ? '*' : '');
    }
    return (o.ind ? '@' : '') + (o.imm ? '#' : '') + (o.abs ? '*' : '') + core;
  }

  function opWord(op, style) {
    if (op === 'DATA') return style === 'moo' ? 'Foin' : 'DATA';
    return style === 'moo' ? OPS[op].moo : OPS[op].name;
  }

  /** Traduit un source (clair ou meuglé) dans le style voulu : 'moo' ou 'clair'. */
  function translate(src, style) {
    const parsed = parse(src);
    const labelW = Math.max(0, ...parsed.map(L => L.labels.length ? L.labels.map(l => l + ':').join(' ').length : 0));
    const codes = parsed.map(L => {
      if (L.error) return null; // on laisse la ligne telle quelle
      let s = '';
      const lab = L.labels.map(l => l + ':').join(' ');
      if (L.op !== null) {
        s = (lab ? lab.padEnd(labelW) : ' '.repeat(labelW)) + '  ';
        const ops = L.op === 'DATA' ? L.dataWords : L.operands;
        s += opWord(L.op, style).padEnd(style === 'moo' ? 10 : 8);
        s += ops.map(o => renderOperand(o, style)).join(style === 'moo' ? ' ' : ', ');
        s = s.replace(/\s+$/, '');
      } else if (lab) s = lab;
      return s;
    });
    const col = Math.min(48, Math.max(0, ...codes.map((s, i) => (s && parsed[i].comment !== null ? s.length : 0)))) + 3;
    return parsed.map((L, i) => {
      if (codes[i] === null) return L.src;
      let s = codes[i];
      if (L.comment !== null) s = s.trim() ? s.padEnd(col) + ';' + L.comment : ';' + L.comment;
      return s;
    }).join('\n');
  }

  /** Désassemble une suite d'entiers en lignes { addr, len, clair, moo }. */
  function disassemble(cells, opts) {
    opts = opts || {};
    const out = [];
    let i = 0;
    while (i < cells.length) {
      const v = cells[i];
      const d = decode(v);
      if (!d || (!opts.wrap && i + d.def.arity >= cells.length)) {
        out.push({ addr: i, len: 1, clair: 'DATA ' + v, moo: 'Foin ' + mooNumber(v), cells: [v] });
        i++;
        continue;
      }
      const operands = [];
      for (let k = 0; k < d.def.arity; k++) {
        const raw = cells[i + 1 + k];
        const mode = d.modes[k];
        const o = { kind: 'num', value: raw, ind: false, imm: false, abs: false };
        if (mode === MODE.IMM) o.imm = true;
        if (mode === MODE.ABS) o.abs = true;
        if (mode === MODE.IND) o.ind = true;
        if (mode === MODE.REG || mode === MODE.RIND) { o.kind = 'reg'; o.value = CW.mod(raw, 4); o.ind = mode === MODE.RIND; }
        operands.push(o);
      }
      out.push({
        addr: i, len: 1 + d.def.arity,
        clair: (d.def.name + ' ' + operands.map(o => renderOperand(o, 'clair')).join(', ')).trim(),
        moo: (d.def.moo + ' ' + operands.map(o => renderOperand(o, 'moo')).join(' ')).trim(),
        cells: cells.slice(i, i + 1 + d.def.arity),
      });
      i += 1 + d.def.arity;
    }
    return out;
  }

  /** Décrit une case isolée du ruban (pour l'inspecteur). */
  function describeCell(core, addr) {
    const n = core.length;
    const v = core[addr];
    const d = decode(v);
    if (!d) return { clair: 'DATA ' + v + '  (incompréhensible : la vache avance)', moo: 'Foin ' + mooNumber(v) };
    const cells = [v];
    for (let k = 0; k < d.def.arity; k++) cells.push(core[CW.mod(addr + 1 + k, n)]);
    const dis = disassemble(cells, { wrap: true })[0];
    return dis;
  }

  // ---- partage (QR code) ---------------------------------------------
  // Format compact : CW1|nom|couleur|départ|entiers séparés par des virgules
  function pack(program) {
    const name = (program.name || 'Vache').replace(/[|]/g, '/').slice(0, 24);
    return ['CW1', name, program.color || '#c0392b', program.start || 0, program.cells.join(',')].join('|');
  }
  function unpack(str) {
    const parts = String(str).trim().split('|');
    if (parts[0] !== 'CW1' || parts.length < 5) throw new Error('Ce QR code ne contient pas un programme Cow War.');
    const cells = parts[4] ? parts[4].split(',').map(x => parseInt(x, 10)) : [];
    if (!cells.length || cells.some(x => !Number.isFinite(x))) throw new Error('Programme illisible.');
    if (cells.length > MAX_PROGRAM) throw new Error('Programme trop long.');
    const color = /^#[0-9a-fA-F]{3,8}$/.test(parts[2]) ? parts[2] : '#c0392b';
    return { name: parts[1] || 'Vache', color, start: Math.max(0, Math.min(cells.length - 1, parseInt(parts[3], 10) || 0)), cells };
  }

  CW.MAX_PROGRAM = MAX_PROGRAM;
  CW.asm = { parse, assemble, translate, disassemble, describeCell, mooNumber, parseMooNumber, opFromToken, parseRegister, pack, unpack };
})(typeof window !== 'undefined' ? window : globalThis);
