/*
 * COW WAR — l'assembleur meuglant.
 *
 * Deux écritures possibles, ligne par ligne :
 *
 *  Meuglement :  Hoo  m Prout aHeu        (ou collé : HoomProutaHeu)
 *  En clair   :  boucle: MOV BOUSE, [R1]
 *
 * ---- Le meuglement --------------------------------------------------------
 *  L'ACTION est une suite de m : la casse de chaque lettre et le nombre de
 *  lettres choisissent l'action (m déplacer, M copier, Mm ajouter, mm soustraire…).
 *  Les mots Hmm (herbe), Prout (bouse), Miam (burger) et Foin (données) existent aussi.
 *
 *  Les VALEURS se comptent avec e (10) et u (1), dans cet ordre :
 *     eeeuuuuu = 35      eu = 11     uuu = 3     Hmm = 0
 *  « gr » (un grognement) devant le nombre le rend négatif :  greuu = −12.
 *  Une valeur suivie de ? est tirée au hasard :     eeeuuuuu? = hasard(35).
 *  Un ? tout seul est tiré n'importe où sur le ruban (0 à 399).
 *  h est un silence : il sépare deux mots collés (eehuuu = 20 puis 3).
 *  Prout et Miam valent les instructions bouse (1) et burger (2).
 *
 *  Les ÉTIQUETTES sont des H suivis de o : Ho, Hoo, Hooo… En début de ligne,
 *  elles marquent la ligne ; ailleurs, elles valent la distance depuis le début
 *  du programme.
 *
 *  Les ESTOMACS (registres) : Heu, Heeu, Heeeu, Heeeeu.
 *  (H majuscule : le h minuscule est un silence.)
 *
 *  Les ADRESSES : a (« à », en avant) ou A (en arrière) devant une valeur, une étiquette
 *  ou un estomac. Elles sont comptées depuis la MAISON de la vache :
 *     aHeu = la case à Heu cases après la maison ;  Aeee = 30 cases avant.
 *
 *  Tout peut être collé tant que ce n'est pas ambigu ; sinon on met une espace.
 *
 * ---- En clair --------------------------------------------------------------
 *    MOV 35?, R1       ADD fin, R1      MOV BOUSE, [R1]     SAUT boucle
 *  valeurs : 12, -12, 12?, R1, R1?, étiquette, BOUSE…  ; adresses : [12] [-12] [R1] [-R1] [12?] [fin]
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
    MOD: 9, RESTE: 9,
    INSTALLE: 10, HOME: 10,
    SAUT: 11, JMP: 11,
    SAUTZ: 12, JMZ: 12,
    SAUTNZ: 13, JMN: 13,
    DECSAUT: 14, DJN: 14,
    SIEGAL: 15,
    SIDIFF: 16,
    SIINF: 17,
    VEAU: 18, SPL: 18,
    RECULE: 19, AVANCE: 20, MOINS: 21, PLUS: 22, TANTQUE: 23, REFAIS: 24, AVALE: 25, CRACHE: 26, NEZ: 27,
  };
  const LABEL_RE = () => (dialect >= 3 ? /^Ho+/ : /^O(o*)/);
  const ACTIONS = {};
  OPS.forEach(o => { if (/^[mM]+$/.test(o.moo)) ACTIONS[o.moo] = o.code; });

  function stripAccents(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  // ======================================================================
  // Opérandes : structure commune
  //   { kind: 'num'|'reg'|'label'|'const', value, addr: null|'+'|'-', rnd: bool }
  // ======================================================================

  // Écriture en vigueur pendant l'analyse, pour convertir un vieux code :
  //   1 : e = 100, u = 10, h = 1, estomacs Hu…, étiquettes O, Oo…
  //   2 : e = 10, u = 1, h = silence, estomacs Hu…, étiquettes O, Oo…
  //   3 : comme 2, mais estomacs Heu… et étiquettes Ho, Hoo…
  //   4 : comme 3, mais adresses a / A au lieu de w / W (actuelle)
  let dialect = 4;

  /** 35 → « eeeuuuuu », −12 → « greuu ». Au-delà de 99, on écrit en chiffres (meugler 34 e serait illisible). */
  function mooNumber(v) {
    if (v === 0) return 'Hmm';
    const a = Math.abs(v);
    if (a >= 100) return String(v);
    return (v < 0 ? 'gr' : '') + 'e'.repeat(Math.floor(a / 10)) + 'u'.repeat(a % 10);
  }
  /** « eeeuuuuu » → 35, « greuu » → −12. Les chiffres s'écrivent en minuscules. */
  function parseMooNumber(s) {
    if (dialect === 1) {
      const ml = s.match(/^([Gg]r)?(e*)(u*)(h*)$/);
      if (!ml || !(ml[2] + ml[3] + ml[4])) return null;
      const vl = 100 * ml[2].length + 10 * ml[3].length + ml[4].length;
      return ml[1] ? -vl : vl;
    }
    const mm = s.match(/^([Gg]r)?(e*)(u*)$/);
    if (!mm || !(mm[2] + mm[3])) return null;
    const v = 10 * mm[2].length + mm[3].length;
    return mm[1] ? -v : v;
  }

  function constValueMoo(op) {
    if (op === OP.HERBE) return 'Hmm';
    if (op === OP.BOUSE) return 'Prout';
    if (op === OP.BURGER) return 'Miam';
    return mooNumber(op);
  }

  /** Lit un opérande meuglé à partir de s[i]. Renvoie { op, end } ou lève une erreur. */
  function readMooOperand(s, i) {
    const start = i;
    const o = { kind: null, value: null, addr: null, rnd: false };
    const fwd = dialect >= 4 ? 'a' : 'w', bwd = dialect >= 4 ? 'A' : 'W';
    if (s[i] === fwd || s[i] === bwd) { o.addr = s[i] === fwd ? '+' : '-'; i++; while (s[i] === ' ' || s[i] === '\t' || (s[i] === 'h' && dialect >= 2)) i++; }
    const rest = s.slice(i);
    let m;
    if ((m = rest.match(LABEL_RE()))) { o.kind = 'label'; o.value = m[0]; }
    else if (dialect < 3 && (m = rest.match(/^H(u+)/))) {
      if (m[1].length > 4) throw new Error('« ' + m[0] + ' » : une vache n\'a que quatre estomacs');
      o.kind = 'reg'; o.value = m[1].length - 1;
    }
    else if (dialect >= 3 && (m = rest.match(/^H(e+)u/))) {
      if (m[1].length > 4) throw new Error('« ' + m[0] + ' » : une vache n\'a que quatre estomacs (Heu à Heeeeu)');
      o.kind = 'reg'; o.value = m[1].length - 1;
    }
    else if (dialect >= 3 && /^Hu/.test(rest)) {
      const bad = rest.match(/^Hu+/)[0];
      throw new Error('« ' + bad + ' » : les estomacs s\'écrivent maintenant Heu, Heeu, Heeeu, Heeeeu (ici H' + 'e'.repeat(Math.min(bad.length - 1, 4)) + 'u)');
    }
    else if (dialect >= 3 && /^O/.test(rest)) {
      const bad = rest.match(/^Oo*/)[0];
      throw new Error('« ' + bad + ' » : les étiquettes s\'écrivent maintenant Ho, Hoo, Hooo… (ici H' + 'o'.repeat(bad.length) + ')');
    }
    else if ((m = rest.match(/^Hm+/))) { o.kind = 'num'; o.value = 0; }
    else if ((m = rest.match(/^[Pp]r+o+u+t+/))) { o.kind = 'const'; o.value = OP.BOUSE; }
    else if ((m = rest.match(/^[Mm]ia+m+/))) { o.kind = 'const'; o.value = OP.BURGER; }
    else if (dialect >= 4 && /^[wW]/.test(rest)) {
      throw new Error('« ' + (rest.match(/^\S+/) || [''])[0] + ' » : les adresses s\'écrivent maintenant a (en avant) ou A (en arrière) : aHeu, Aeee');
    }
    else if ((m = rest.match(dialect === 1 ? /^(?:[Gg]r)?(?:e+u*h*|u+h*|h+)/ : /^(?:[Gg]r)?(?:e+u*|u+)/))) { o.kind = 'num'; o.value = parseMooNumber(m[0]); }
    else if (rest[0] === '?') { o.kind = 'num'; o.value = 0; m = ['']; } // ? tout seul : n'importe où sur le ruban
    else if (/^[Gg]r/.test(rest)) throw new Error('« ' + (rest.match(/^\S+/) || [''])[0] + ' » : gr doit être suivi d\'un nombre (gruuu = −3, greuu = −12)');
    else if (/^[EU]/.test(rest) || /^H(?![umeo])/.test(rest)) {
      const bad = (rest.match(/^\S+/) || [''])[0];
      throw new Error('« ' + bad + ' » : les chiffres s\'écrivent en minuscules (e, u) ; pour un négatif, mets gr devant (gr' + bad.toLowerCase() + ')');
    }
    else if ((m = rest.match(/^-?\d+/))) { o.kind = 'num'; o.value = parseInt(m[0], 10); }
    else {
      const bad = (rest.match(/^\S+/) || [''])[0];
      throw new Error('je ne comprends pas « ' + (s.slice(start, i) + bad) + ' »');
    }
    i += m[0].length;
    if (s[i] === '?') { o.rnd = true; i++; }
    while (s[i] === '!') i++; // on peut meugler fort, ça ne change rien
    check(o, s.slice(start, i));
    return { op: o, end: i };
  }

  function check(o, txt) {
    if (o.rnd && o.addr && o.kind === 'reg') throw new Error('« ' + txt + ' » : pas de hasard sur une adresse d\'estomac');
    if (o.rnd && o.kind === 'label') throw new Error('« ' + txt + ' » : pas de hasard sur une étiquette');
    if (o.addr && o.kind === 'num' && o.value < 0) { o.value = -o.value; o.addr = o.addr === '+' ? '-' : '+'; }
  }

  /** Lit un opérande écrit en clair. */
  function parseClairOperand(tok) {
    const o = { kind: null, value: null, addr: null, rnd: false };
    let s = tok;
    let m = s.match(/^\[(-?)(.+)\]$/);
    if (m) { o.addr = m[1] ? '-' : '+'; s = m[2]; }
    if (s.endsWith('?')) { o.rnd = true; s = s.slice(0, -1); }
    while (s.endsWith('!')) s = s.slice(0, -1);
    let r;
    if (/^[+-]?\d+$/.test(s)) { o.kind = 'num'; o.value = parseInt(s, 10); }
    else if (s === '' && o.rnd) { o.kind = 'num'; o.value = 0; } // ? tout seul : n'importe où sur le ruban
    else if ((m = s.match(/^R([1-4])$/i))) { o.kind = 'reg'; o.value = +m[1] - 1; }
    else if ((r = MNEMONICS[stripAccents(s).toUpperCase()]) !== undefined) { o.kind = 'const'; o.value = r; }
    else if (isClairLabel(s)) { o.kind = 'label'; o.value = s; }
    else {
      // un opérande meuglé est aussi accepté en clair
      try { const x = readMooOperand(tok, 0); if (x.end === tok.length) return x.op; } catch (e) { /* non */ }
      throw new Error('je ne comprends pas l\'opérande « ' + tok + ' »');
    }
    check(o, tok);
    return o;
  }

  function isClairLabel(s) {
    return /^[A-Za-zÀ-ÿ_][\wÀ-ÿ]*$/.test(s) && MNEMONICS[stripAccents(s).toUpperCase()] === undefined
      && !/^R[1-4]$/i.test(s) && !/^(DATA|DAT|FOIN)$/i.test(s) && !/^H(e+u|m+)$/.test(s);
  }

  function operandMode(o) {
    if (o.kind === 'reg') {
      if (!o.addr) return o.rnd ? MODE.REGR : MODE.REG;
      return o.addr === '+' ? MODE.FWDR : MODE.BWDR;
    }
    if (!o.addr) return o.rnd ? MODE.VALR : MODE.VAL;
    if (o.addr === '+') return o.rnd ? MODE.FWDRND : MODE.FWD;
    return o.rnd ? MODE.BWDRND : MODE.BWD;
  }

  // ======================================================================
  // Analyse des lignes
  // ======================================================================

  /** Analyse une ligne (sans commentaire). Renvoie { labels, op, operands, dataWords, style } */
  function parseLine(body, L) {
    let s = body.replace(/\s+$/, '');
    let i = 0;
    const skip = () => { while (i < s.length && /[\s,]/.test(s[i])) i++; };
    skip();
    // étiquettes : « nom: » (clair) ou suite de O en tête (meuglement)
    for (;;) {
      const rest = s.slice(i);
      let m;
      if ((m = rest.match(/^([A-Za-zÀ-ÿ_][\wÀ-ÿ]*):/))) {
        if (!isClairLabel(m[1])) throw new Error('« ' + m[1] + ' » ne peut pas être une étiquette (mot réservé)');
        L.labels.push(m[1]); i += m[0].length; skip(); continue;
      }
      const w0 = stripAccents((rest.match(/^[A-Za-zÀ-ÿ]+/) || [''])[0]).toUpperCase();
      if ((m = rest.match(LABEL_RE())) && MNEMONICS[w0] === undefined) {
        L.labels.push(m[0]); i += m[0].length; if (s[i] === ':') i++; skip(); continue;
      }
      break;
    }
    if (i >= s.length) return;
    const rest = s.slice(i);
    const word = (rest.match(/^[A-Za-zÀ-ÿ]+/) || [''])[0];
    const up = stripAccents(word).toUpperCase();

    // ---- en clair ----
    if (MNEMONICS[up] !== undefined || up === 'DATA' || up === 'DAT') {
      L.style = 'clair';
      const toks = rest.slice(word.length).split(/[\s,]+/).filter(Boolean);
      if (up === 'DATA' || up === 'DAT') {
        L.op = 'DATA';
        if (!toks.length) throw new Error('DATA attend au moins un nombre');
        L.dataWords = toks.map(parseClairOperand);
      } else {
        L.op = MNEMONICS[up];
        L.operands = toks.map(parseClairOperand);
      }
      return checkArity(L);
    }

    // ---- en meuglement ----
    L.style = 'moo';
    const sep = c => /[\s,]/.test(c) || (c === 'h' && dialect >= 2); // h : un silence
    const skipMoo = () => { while (i < s.length && sep(s[i])) i++; };
    skipMoo();
    if (i >= s.length) return;
    const mrest = s.slice(i);
    let m;
    if ((m = mrest.match(/^[Ff]oin/))) { L.op = 'DATA'; i += m[0].length; }
    else if ((m = mrest.match(/^Hm+/))) { L.op = OP.HERBE; i += m[0].length; }
    else if ((m = mrest.match(/^[Pp]r+o+u+t+/))) { L.op = OP.BOUSE; i += m[0].length; }
    else if ((m = mrest.match(/^Mia+m+/))) { L.op = OP.BURGER; i += m[0].length; }
    else if ((m = mrest.match(/^[mM]+/))) {
      let run = m[0];
      // « mMiam » : le dernier M appartient au Miam qui suit
      if (/^ia+m/.test(mrest.slice(run.length)) && run.length > 1) run = run.slice(0, -1);
      if (ACTIONS[run] === undefined) throw new Error('action inconnue « ' + run + ' » (la vache ne comprend pas)');
      L.op = ACTIONS[run];
      i += run.length;
    } else {
      throw new Error('je ne comprends pas « ' + (mrest.match(/^\S+/) || [''])[0] + ' » : une action commence par m ou M');
    }
    const ops = [];
    skipMoo();
    while (i < s.length) {
      const r = readMooOperand(s, i);
      ops.push(r.op);
      i = r.end;
      skipMoo();
    }
    if (L.op === 'DATA') {
      if (!ops.length) throw new Error('Foin attend au moins un nombre');
      L.dataWords = ops;
    } else L.operands = ops;
    return checkArity(L);
  }

  function checkArity(L) {
    if (L.op === 'DATA') {
      L.dataWords.forEach(o => { if (o.addr || o.kind === 'reg' || o.rnd) throw new Error('Foin / DATA ne contient que des nombres ou des étiquettes'); });
      return;
    }
    const def = OPS[L.op];
    const ar = def.arity;
    if (L.operands.length !== ar) {
      throw new Error(`${def.moo} (${def.name}) attend ${ar} opérande${ar > 1 ? 's' : ''}, j'en vois ${L.operands.length}`);
    }
  }

  /** Découpe un texte source en lignes analysées (sans résoudre les étiquettes). */
  function parse(src) {
    const lines = src.replace(/\r/g, '').split('\n');
    return lines.map((line, i) => {
      const L = { line: i + 1, labels: [], op: null, operands: [], comment: null, error: null, src: line, dataWords: null, style: null };
      let body = line;
      const sc = body.indexOf(';');
      if (sc >= 0) { L.comment = body.slice(sc + 1); body = body.slice(0, sc); }
      try { parseLine(body, L); } catch (e) { L.error = e.message; }
      return L;
    });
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
        if (labels[l] !== undefined) errors.push({ line: L.line, msg: 'étiquette « ' + l + ' » définie deux fois' });
        labels[l] = addr;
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
      const resolve = o => {
        if (o.kind === 'label') {
          if (labels[o.value] === undefined) { errors.push({ line: L.line, msg: 'étiquette inconnue « ' + o.value + ' »' }); return 0; }
          return labels[o.value];
        }
        return o.value;
      };
      if (L.op === 'DATA') {
        L.dataWords.forEach(o => cells.push(resolve(o)));
      } else {
        cells.push(encode(L.op, L.operands.map(operandMode)));
        L.operands.forEach(o => cells.push(resolve(o)));
      }
    });
    if (cells.length > MAX_PROGRAM) errors.push({ line: 0, msg: 'programme trop long : ' + cells.length + ' cases (maximum ' + MAX_PROGRAM + ')' });
    if (cells.length === 0 && !errors.length) errors.push({ line: 0, msg: 'programme vide : la vache n\'a rien à brouter' });
    return { cells, start: 0, errors, map, labels };
  }

  // ======================================================================
  // Le Meuh : neuf paires, à la brainfuck
  // ======================================================================
  // Chaque instruction est une paire de mots « Meuh » ponctués : . ? ou !
  // On tolère les répétitions et la casse (Meuuuh!, MEUH?), et même « Ook » pour les vrais programmes Ook!.
  const MEUH = {};       // « .? » → code
  const MEUH_PAIR = {};  // code → « Meuh. Meuh? »
  const MEUH_LETTER = {}; // ancienne écriture à huit lettres → code
  OPS.forEach(o => {
    if (!o.meuh) return;
    MEUH[o.meuh[4] + o.meuh[10]] = o.code;
    MEUH_PAIR[o.code] = o.meuh;
    if (o.letter) MEUH_LETTER[o.letter] = o.code;
  });
  const MEUH_WORD = /^(?:m+e+u+h+|o+o+k+)([.?!])/i;

  /** Assemble un programme en Meuh! : des paires de Meuh. Meuh? Meuh!, « ; » pour un commentaire. */
  function assembleMeuh(src) {
    const errors = [];
    const cells = [];
    const map = [];
    const stack = [];
    let half = null; // premier mot d'une paire en attente : { p, line }
    src.replace(/\r/g, '').split('\n').forEach((line, li) => {
      const body = line.split(';')[0];
      let i = 0;
      while (i < body.length) {
        if (/\s/.test(body[i])) { i++; continue; }
        const m = body.slice(i).match(MEUH_WORD);
        if (!m) {
          const bad = body.slice(i).match(/^\S+/)[0];
          errors.push({ line: li + 1, msg: '« ' + bad + ' » : en Meuh!, on ne dit que Meuh. Meuh? ou Meuh! (un commentaire commence par ;)' });
          i += bad.length;
          continue;
        }
        i += m[0].length;
        if (!half) { half = { p: m[1], line: li + 1 }; continue; }
        const key = half.p + m[1];
        const at = half.line;
        half = null;
        const code = MEUH[key];
        if (code === undefined) { errors.push({ line: at, msg: 'paire inconnue' }); continue; }
        if (code === OP.TANTQUE) stack.push(at);
        if (code === OP.REFAIS && !stack.pop()) errors.push({ line: at, msg: 'ce « Meuh? Meuh! » ferme une boucle qui n\'a pas été ouverte par un « Meuh! Meuh? »' });
        const last = map[map.length - 1];
        if (last && last.line === at) last.len++; else map.push({ line: at, addr: cells.length, len: 1 });
        cells.push(code);
      }
    });
    if (half) errors.push({ line: half.line, msg: 'un « Meuh' + half.p + ' » tout seul : les Meuh vont par paires' });
    stack.forEach(l => errors.push({ line: l, msg: 'ce « Meuh! Meuh? » ouvre une boucle qui n\'est jamais fermée par un « Meuh? Meuh! »' }));
    if (cells.length > MAX_PROGRAM) errors.push({ line: 0, msg: 'programme trop long : ' + cells.length + ' cases (maximum ' + MAX_PROGRAM + ')' });
    if (cells.length === 0 && !errors.length) errors.push({ line: 0, msg: 'programme vide : la vache n\'a rien à brouter' });
    return { cells, start: 0, errors, map, labels: {} };
  }

  /** Des entiers écrits uniquement en Meuh! ? Renvoie le programme (une paire par ligne), sinon null. */
  function toMeuh(cells) {
    if (!cells.length || !cells.every(v => MEUH_PAIR[v])) return null;
    return cells.map(v => MEUH_PAIR[v]).join('\n');
  }

  /** Convertit l'ancienne écriture à huit lettres (m M e E u U h H) en paires de Meuh, commentaires compris. */
  function meuhFromLetters(src) {
    if (/m+e+u+h+[.?!]/i.test(src.replace(/;.*$/gm, ''))) return src; // déjà en paires
    return src.replace(/\r/g, '').split('\n').map(line => {
      const sc = line.indexOf(';');
      const body = sc >= 0 ? line.slice(0, sc) : line;
      const com = sc >= 0 ? line.slice(sc) : '';
      const indent = (body.match(/^\s*/) || [''])[0];
      const pairs = [...body].filter(ch => MEUH_LETTER[ch] !== undefined).map(ch => MEUH_PAIR[MEUH_LETTER[ch]]);
      if (!pairs.length) return line;
      // une paire par ligne ; le commentaire reste sur la première
      const first = indent + pairs[0];
      return [com ? first.padEnd(Math.max(first.length + 2, 16)) + com : first]
        .concat(pairs.slice(1).map(q => indent + q)).join('\n');
    }).join('\n');
  }

  // ======================================================================
  // Rendu (traduction)
  // ======================================================================

  function renderOperand(o, style, names) {
    if (style === 'moo') {
      let core;
      if (o.kind === 'num') core = mooNumber(o.value);
      else if (o.kind === 'reg') core = 'H' + 'e'.repeat(o.value + 1) + 'u';
      else if (o.kind === 'const') core = constValueMoo(o.value);
      else core = names && names[o.value] ? names[o.value] : o.value;
      if (o.addr && o.kind === 'num' && o.value === 0) core = 'Hmm';
      if (o.rnd && o.kind === 'num' && o.value === 0) core = '';
      return (o.addr === '+' ? 'a' : o.addr === '-' ? 'A' : '') + core + (o.rnd ? '?' : '');
    }
    let core;
    if (o.kind === 'num') core = o.rnd && o.value === 0 ? '' : String(o.value);
    else if (o.kind === 'reg') core = 'R' + (o.value + 1);
    else if (o.kind === 'const') core = OPS[o.value].name;
    else core = names && names[o.value] ? names[o.value] : o.value;
    core += o.rnd ? '?' : '';
    if (o.addr) return '[' + (o.addr === '-' ? '-' : '') + core + ']';
    return core;
  }

  function opWord(op, style) {
    if (op === 'DATA') return style === 'moo' ? 'Foin' : 'DATA';
    return style === 'moo' ? OPS[op].moo : OPS[op].name;
  }

  /**
   * Convertit un code meuglé d'une ancienne écriture (version 1 à 3, voir « dialect ») vers l'actuelle.
   * Renvoie le nouveau source, ou null si l'ancien code ne s'assemblait pas.
   */
  function fromLegacy(src, version) {
    dialect = version || 1;
    let parsed;
    try { parsed = parse(src); } finally { dialect = 4; }
    if (parsed.some(L => L.error)) return null;
    return render(parsed, 'moo', true);
  }

  /** Traduit un source (clair ou meuglé, mélangé) dans le style voulu : 'moo' ou 'clair'. */
  function translate(src, style) {
    return render(parse(src), style);
  }

  function render(parsed, style, keepLines) {
    // en meuglement, les étiquettes doivent être des O… : on les renomme dans l'ordre
    let names = null;
    if (style === 'moo') {
      names = {};
      let k = 0;
      parsed.forEach(L => L.labels.forEach(l => { if (!(l in names)) names[l] = 'H' + 'o'.repeat(++k); }));
    }
    const labelOf = L => L.labels.map(l => (names ? names[l] : l + ':')).join(' ');
    const labelW = Math.max(0, ...parsed.map(L => labelOf(L).length));
    const codes = parsed.map(L => {
      if (L.error) return null; // on laisse la ligne telle quelle
      if (keepLines && L.style === 'clair') return null;
      let s = '';
      const lab = labelOf(L);
      if (L.op !== null) {
        s = lab.padEnd(labelW) + '  ';
        const ops = L.op === 'DATA' ? L.dataWords : L.operands;
        s += (opWord(L.op, style) + ' ').padEnd(style === 'moo' ? 6 : 9);
        s += ops.map(o => renderOperand(o, style, names)).join(style === 'moo' ? ' ' : ', ');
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

  function operandFromMode(mode, raw) {
    const o = { kind: 'num', value: raw, addr: null, rnd: false };
    switch (mode) {
      case MODE.VALR: o.rnd = true; break;
      case MODE.REG: o.kind = 'reg'; break;
      case MODE.REGR: o.kind = 'reg'; o.rnd = true; break;
      case MODE.FWD: o.addr = '+'; break;
      case MODE.BWD: o.addr = '-'; break;
      case MODE.FWDR: o.kind = 'reg'; o.addr = '+'; break;
      case MODE.BWDR: o.kind = 'reg'; o.addr = '-'; break;
      case MODE.FWDRND: o.addr = '+'; o.rnd = true; break;
      case MODE.BWDRND: o.addr = '-'; o.rnd = true; break;
    }
    if (o.kind === 'reg') o.value = CW.mod(raw, 4);
    else if (o.addr && raw < 0) { o.value = -raw; o.addr = o.addr === '+' ? '-' : '+'; }
    return o;
  }

  /** Désassemble une suite d'entiers en lignes { addr, len, clair, moo, cells }. */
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
      for (let k = 0; k < d.def.arity; k++) operands.push(operandFromMode(d.modes[k], cells[i + 1 + k]));
      out.push({
        addr: i, len: 1 + d.def.arity,
        clair: (d.def.name + ' ' + operands.map(o => renderOperand(o, 'clair')).join(', ')).trim(),
        moo: (d.def.moo + ' ' + operands.map(o => renderOperand(o, 'moo')).join(' ')).trim(),
        meuh: d.def.meuh || null,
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
    if (!d) {
      const letter = v >= 32 && v <= 90 ? `, la lettre « ${String.fromCharCode(v)} » en ASCII` : '';
      return { clair: 'DATA ' + v + '  (incompréhensible : la vache avance' + letter + ')', moo: 'Foin ' + mooNumber(v) };
    }
    const cells = [v];
    for (let k = 0; k < d.def.arity; k++) cells.push(core[CW.mod(addr + 1 + k, n)]);
    return disassemble(cells, { wrap: true })[0];
  }

  // ======================================================================
  // Partage (QR code)
  // Format compact : CW2|nom|couleur|départ|entiers séparés par des virgules
  // ======================================================================
  function pack(program) {
    const name = (program.name || 'Vache').replace(/[|]/g, '/').slice(0, 24);
    return ['CW2', name, program.color || '#c0392b', program.start || 0, program.cells.join(',')].join('|');
  }
  function unpack(str) {
    const parts = String(str).trim().split('|');
    if (parts[0] === 'CW1') throw new Error('Ce QR code vient de l\'ancienne version du jeu (ancien meuglement) : il faut le refaire.');
    if (parts[0] !== 'CW2' || parts.length < 5) throw new Error('Ce QR code ne contient pas un programme Cow War.');
    const cells = parts[4] ? parts[4].split(',').map(x => parseInt(x, 10)) : [];
    if (!cells.length || cells.some(x => !Number.isFinite(x))) throw new Error('Programme illisible.');
    if (cells.length > MAX_PROGRAM) throw new Error('Programme trop long.');
    const color = /^#[0-9a-fA-F]{3,8}$/.test(parts[2]) ? parts[2] : '#c0392b';
    return { name: parts[1] || 'Vache', color, start: Math.max(0, Math.min(cells.length - 1, parseInt(parts[3], 10) || 0)), cells };
  }

  CW.MAX_PROGRAM = MAX_PROGRAM;
  /** Assemble un source selon sa langue : 'moo' (meuglement, par défaut) ou 'meuh'. */
  function build(src, lang) { return lang === 'meuh' ? assembleMeuh(src) : assemble(src); }

  CW.asm = { parse, assemble, assembleMeuh, build, toMeuh, meuhFromLetters, MEUH, translate, fromLegacy, disassemble, describeCell, mooNumber, parseMooNumber, pack, unpack, ACTIONS, MNEMONICS };
})(typeof window !== 'undefined' ? window : globalThis);
