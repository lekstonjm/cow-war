/* Tests de Cow War : node tests/run.js */
'use strict';
const assert = require('assert');
require('../js/vm.js');
require('../js/asm.js');
require('../js/examples.js');
const CW = globalThis.CW;
const A = CW.asm;

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✔ ' + name); }
  catch (e) { console.error('  ✖ ' + name + '\n    ' + e.message); process.exitCode = 1; }
}
function prog(src, lang) { const r = A.build(src, lang); assert.deepStrictEqual(r.errors, []); return r; }
const MOO_EXAMPLES = CW.EXAMPLES.filter(e => e.lang !== 'meuh');
function machineWith(src, opts, lang) {
  const r = prog(src, lang);
  const m = new CW.Machine(Object.assign({ seed: 1, burgers: 0, burgerEvery: 0 }, opts));
  m.load([{ name: 't', cells: r.cells, start: r.start }]);
  return m;
}

console.log('Valeurs meuglées');
test('e = 10, u = 1 ; gr = négatif', () => {
  assert.strictEqual(A.parseMooNumber('eeeuuuuu'), 35);
  assert.strictEqual(A.parseMooNumber('eu'), 11);
  assert.strictEqual(A.parseMooNumber('greuu'), -12);
  assert.strictEqual(A.parseMooNumber('gru'), -1);
  assert.strictEqual(A.parseMooNumber('Euu'), null);
  assert.strictEqual(A.parseMooNumber('gr'), null);
  assert.strictEqual(A.parseMooNumber('uuu'), 3);
  assert.strictEqual(A.parseMooNumber('ue'), null);
  assert.strictEqual(A.parseMooNumber('eh'), null);
  assert.strictEqual(A.mooNumber(99), 'eeeeeeeeeuuuuuuuuu');
  assert.strictEqual(A.mooNumber(-340), '-340');
});
test('h est un silence', () => {
  assert.deepStrictEqual(prog('Meehuuu Heu').cells, [20004, 20, 3, 0]);
  assert.deepStrictEqual(prog('MHeuhuuhuuu').cells, [204, 0, 2, 3]);
  assert.deepStrictEqual(prog('mhhhProuthaHeu').cells, [6003, 1, 0]);
  assert.deepStrictEqual(prog('Hooh mmmmhHoo').cells, [11, 0]);
});
test('? tout seul : n\'importe où sur le ruban', () => {
  assert.deepStrictEqual(prog('m ? Heu').cells, [2103, 0, 0]);
  assert.deepStrictEqual(prog('mProuta?').cells, [8003, 1, 0]);
  assert.deepStrictEqual(prog('MOV BOUSE, [?]').cells, [8003, 1, 0]);
  assert.strictEqual(A.translate('MOV ?, [?]', 'moo').trim(), 'm     ? a?');
  const m = machineWith('m ? Heu\nmmmm Hmm');
  const seen = new Set();
  for (let k = 0; k < 600; k++) { m.step(); m.step(); seen.add(m.players[0].cows[0].regs[0]); }
  assert.ok(Math.max(...seen) > 300 && Math.min(...seen) >= 0 && Math.max(...seen) < 400);
});
test('conversion de l\'ancienne écriture (e = 100, u = 10, h = 1)', () => {
  const old = 'O m uh Huuu ; onze\nOo m eeuuuuuuu? Hu\n  mgruhhHuu\n  mProutwHu\nOoo';
  const conv = A.fromLegacy(old);
  assert.deepStrictEqual(prog(conv).cells, [2003, 11, 2, 2103, 270, 0, 2003, -12, 1, 6003, 1, 0]);
  assert.ok(/; onze/.test(conv));
});
test('aller-retour de -500 à 500', () => {
  for (let v = -500; v <= 500; v++) {
    const t = A.mooNumber(v);
    if (v !== 0 && Math.abs(v) < 100) assert.strictEqual(A.parseMooNumber(t), v);
    assert.deepStrictEqual(prog('m ' + t + ' Heu').cells, [2003, v, 0]);
  }
});

test('estomacs Heu… et étiquettes Ho…', () => {
  assert.deepStrictEqual(prog('m Heeeeu Heeu').cells, [2203, 3, 1]);
  assert.deepStrictEqual(prog('M Heeuuu Heu').cells, A.assemble('COPIE R2, 2, R1').cells); // l'estomac s'arrête au premier u
  assert.deepStrictEqual(prog('Ho m Hoo Heu\nHoo mmmm Ho').cells, [2003, 3, 0, 11, 0]);
  assert.deepStrictEqual(prog('Home').cells, [10]); // un mot en clair n'est pas une étiquette
  assert.ok(/Heu, Heeu/.test(A.assemble('m uu Hu').errors[0].msg));
  assert.ok(/Ho, Hoo/.test(A.assemble('mmmm Oo').errors[0].msg));
  assert.ok(/quatre estomacs/.test(A.assemble('m uu Heeeeeu').errors[0].msg));
  assert.deepStrictEqual(prog('MOV 3, Heu').cells, [2003, 3, 0]);
});
test('conversion de l\'écriture précédente (Hu…, O…)', () => {
  const conv = A.fromLegacy('O m Ooo Huu ; reste\nOo m eee? Hu\n  MmmehHu\n  mProutwHu\n  mmmm Oo\nOoo', 2);
  assert.ok(/Ho/.test(conv) && /Heeu/.test(conv) && /; reste/.test(conv));
  assert.deepStrictEqual(prog(conv).cells, [2003, 14, 1, 2103, 30, 0, 2007, 10, 0, 6003, 1, 0, 11, 3]);
});

console.log('Actions meuglées');
test('le tableau des actions', () => {
  const want = { m: 'MOV', M: 'COPIE', Mm: 'ADD', mm: 'SUB', Mmm: 'MUL', mmm: 'DIV', mmM: 'MOD', MM: 'INSTALLE', mM: 'VEAU',
    mmmm: 'SAUT', Mmmm: 'SAUTZ', MMmm: 'SAUTNZ', MMMm: 'DECSAUT', mmmmm: 'SIEGAL', Mmmmm: 'SIDIFF', MMmmm: 'SIINF' };
  for (const [w, name] of Object.entries(want)) assert.strictEqual(A.ACTIONS[w], CW.OP[name], w);
});
test('action inconnue', () => {
  assert.ok(/action inconnue/.test(A.assemble('mMmM Heu').errors[0].msg));
});

console.log('Assembleur');
test('le lanceur de bouses du manuel', () => {
  const want = [2003, 17, 1, 2103, 35, 0, 2007, 10, 0, 2205, 1, 0, 6003, 1, 0, 11, 3];
  assert.deepStrictEqual(prog('Ho    m Hooo Heeu\nHoo   m eeeuuuuu? Heu\n     Mmm e Heu\n     Mm Heeu Heu\n     m prout! aHeu\n     mmmm Hoo\nHooo').cells, want);
  assert.deepStrictEqual(prog('HomHoooHeeu\nHoomeeeuuuuu?Heu\n  MmmehHeu\n  MmHeeuHeu\n  mProutaHeu\n  mmmmHoo\nHooo').cells, want);
  assert.deepStrictEqual(prog('debut: MOV fin, R2\nboucle: MOV 35?, R1\n MUL 10, R1\n ADD R2, R1\n MOV BOUSE, [R1]\n SAUT boucle\nfin:').cells, want);
});
test('adresses w / W', () => {
  assert.deepStrictEqual(prog('m AHeeu Heu').cells, [2703, 1, 0]);
  assert.deepStrictEqual(prog('m aee Heu').cells, [2403, 20, 0]);
  assert.deepStrictEqual(prog('m Aee Heu').cells, [2503, 20, 0]);
  assert.deepStrictEqual(prog('m aeee? Heu').cells, [2803, 30, 0]);
  assert.deepStrictEqual(prog('MOV [-20], R1').cells, [2503, 20, 0]);
  assert.deepStrictEqual(prog('mMiam aHeu').cells, [6003, 2, 0]);
});
test('pas de confusion entre négatifs et estomacs', () => {
  assert.deepStrictEqual(prog('m gruuu Heu').cells, [2003, -3, 0]);
  assert.deepStrictEqual(prog('mgruuuHeu').cells, [2003, -3, 0]);
  assert.deepStrictEqual(prog('m gru ee').cells, [3, -1, 20]);
  assert.deepStrictEqual(prog('mgruhee').cells, [3, -1, 20]); // le silence h sépare les deux nombres
  for (const t of ['m Euu Heu', 'm H ee', 'm Ueu Heeu']) assert.ok(/minuscules/.test(A.assemble(t).errors[0].msg), t);
});
test('erreurs en français', () => {
  const r = A.assemble('m uu\nBlabla 3\nmmmm Hooooooo\nm Heeeeeu Heu');
  assert.ok(r.errors.some(e => e.line === 1 && /attend 2/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 2 && /action commence par m/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 3 && /étiquette inconnue/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 4 && /quatre estomacs/.test(e.msg)));
});
test('traduction clair ⇄ meuglement conserve le programme', () => {
  for (const ex of MOO_EXAMPLES) {
    const a = prog(ex.source).cells;
    const clair = A.translate(ex.source, 'clair');
    assert.deepStrictEqual(prog(clair).cells, a, ex.name + ' (clair)');
    assert.deepStrictEqual(prog(A.translate(clair, 'moo')).cells, a, ex.name + ' (moo)');
  }
});
test('désassemblage', () => {
  for (const ex of MOO_EXAMPLES) {
    const cells = prog(ex.source).cells;
    const moo = A.disassemble(cells).map(l => l.moo).join('\n');
    assert.deepStrictEqual(prog(moo).cells, cells, ex.name);
  }
});
test('QR : pack / unpack', () => {
  const r = prog(CW.EXAMPLES[0].source);
  const p = A.unpack(A.pack({ name: 'Noiraude', color: '#222222', start: r.start, cells: r.cells }));
  assert.deepStrictEqual(p.cells, r.cells);
  assert.strictEqual(p.name, 'Noiraude');
  assert.throws(() => A.unpack('bonjour'));
  assert.throws(() => A.unpack('CW1|x|#fff|0|1,2'), /ancienne version/);
});

console.log('Machine');
test('une instruction incomprise fait avancer', () => {
  const m = machineWith('DATA 99 -4 123456');
  const ev = m.step();
  assert.strictEqual(ev.op, -1);
  assert.strictEqual(ev.to, CW.mod(ev.from + 1, m.size));
});
test('la bouse élimine', () => {
  const m = machineWith('Prout');
  m.step();
  assert.strictEqual(m.over, true);
  assert.strictEqual(m.result.reason, 'solo-mort');
});
test('burger du fermier = 1 point, burger en plastique = 0', () => {
  const m = machineWith('m Miam auuuu\nHmm\nHmm\nHmm');
  m.step(); // écrit un burger en plastique en maison + 4
  const home = m.players[0].cows[0].home;
  m.core[CW.mod(home + 3, m.size)] = CW.OP.BURGER; m.natural[CW.mod(home + 3, m.size)] = 1;
  m.step(); m.step(); m.step();
  assert.strictEqual(m.players[0].score, 1);
});
test('sauts, décompte et comparaison', () => {
  const m = machineWith('m uuu Heu\nHo MMMm Ho Heu\nmmmmm Heu Hmm\nmmmm Hmm');
  for (let i = 0; i < 5; i++) m.step();
  const c = m.players[0].cows[0];
  assert.strictEqual(c.regs[0], 0);
  assert.strictEqual(m.core[c.pc] % 100, CW.OP.SAUT); // mmmmm vrai : on exécute la suite
  m.step();
  assert.strictEqual(c.pc, c.home); // mmmm Hmm : retour à la maison
});
test('les adresses sont comptées depuis la maison', () => {
  const m = machineWith('m uuuuu Heu\nm eee aHeu\nm u Auu');
  m.step(); m.step(); m.step();
  const base = m.players[0].base;
  assert.strictEqual(m.core[CW.mod(base + 5, m.size)], 30);
  assert.strictEqual(m.core[CW.mod(base - 2, m.size)], 1);
});
test('MM : la vache s\'installe ailleurs', () => {
  const m = machineWith('Hmm\nHmm\nMM\nm uu au');
  m.step(); m.step(); m.step();
  const c = m.players[0].cows[0];
  assert.strictEqual(c.home, CW.mod(m.players[0].base + 2, m.size));
  m.step();
  assert.strictEqual(m.core[CW.mod(c.home + 1, m.size)], 2);
});
test('M recopie un bloc', () => {
  const m = machineWith('M Hmm ee uuuu');
  const base = m.players[0].base;
  m.step();
  for (let k = 0; k < 4; k++) assert.strictEqual(m.core[CW.mod(base + 20 + k, m.size)], m.core[CW.mod(base + k, m.size)]);
});
test('mM : un veau hérite de la maison', () => {
  const m = machineWith('mM uu\nHmm\nHmm');
  m.step();
  const [mere, veau] = m.players[0].cows;
  assert.strictEqual(m.players[0].cows.length, 2);
  assert.strictEqual(veau.home, mere.home);
  assert.strictEqual(veau.pc, CW.mod(mere.home + 2, m.size));
});
test('le hasard ? reste dans ses bornes', () => {
  const m = machineWith('Ho m eee? Heu\nmmmm Ho');
  for (let i = 0; i < 200; i++) { m.step(); const r = m.players[0].cows[0].regs[0]; assert.ok(r >= 0 && r < 30); }
});
test('le ruban est circulaire', () => {
  const m = machineWith('m uuuuuuu Au');
  m.step();
  assert.strictEqual(m.core[CW.mod(m.players[0].base - 1, m.size)], 7);
});

console.log('Adresses a / A');
test('a en avant, A en arrière ; w / W refusés', () => {
  assert.deepStrictEqual(prog('m Prout aHeu').cells, [6003, 1, 0]);
  assert.deepStrictEqual(prog('mProutAHeeu').cells, [7003, 1, 1]);
  assert.deepStrictEqual(prog('maeu Heu').cells, [2403, 11, 0]);
  assert.deepStrictEqual(prog('mMiamaHeu').cells, [6003, 2, 0]);
  assert.ok(/a \(en avant\)/.test(A.assemble('m Prout wHeu').errors[0].msg));
  assert.strictEqual(A.translate('MOV BOUSE, [-R1]', 'moo').trim(), 'm     Prout AHeu');
});
test('conversion de l\'écriture w / W', () => {
  const conv = A.fromLegacy('Ho m Hooo Heeu\nHoo mProutwHeu\n mmmm Hoo\nHooo', 3);
  assert.ok(/aHeu/.test(conv));
  assert.deepStrictEqual(prog(conv).cells, [2003, 8, 1, 6003, 1, 0, 11, 3]);
});

console.log('Le Meuh');
const L = s => A.meuhFromLetters(s); // ancienne forme en lettres -> paires
test('huit paires, des commentaires, des boucles bien fermées', () => {
  assert.deepStrictEqual(prog('Meuh? Meuh. Meuh. Meuh? ; recule, avance\nMeuh! Meuh! Meuh. Meuh.\nMeuh! Meuh? Meuh? Meuh!\nMeuh! Meuh? Meuh? Meuh!\nMeuh. Meuh! Meuh! Meuh.', 'meuh').cells, [19, 20, 21, 22, 23, 24, 23, 24, 25, 26]);
  assert.deepStrictEqual(prog(L('mM eE ; uU\nuU hH'), 'meuh').cells, [19, 20, 21, 22, 23, 24, 25, 26]);
  assert.deepStrictEqual(prog('MEUUUH. meuh? Ook! Ook.', 'meuh').cells, [20, 26]); // on tolère les longs meuh et le Ook!
  assert.ok(/on ne dit que/.test(A.assembleMeuh('Meuh. Meuh? Moo').errors[0].msg));
  assert.deepStrictEqual(prog('Meuh? Meuh?', 'meuh').cells, [27]); // la neuvième paire : NEZ
  assert.ok(/par paires/.test(A.assembleMeuh('Meuh. Meuh? Meuh.').errors[0].msg));
  assert.ok(/jamais fermée/.test(A.assembleMeuh(L('uMU u')).errors[0].msg));
  assert.ok(/pas été ouverte/.test(A.assembleMeuh(L('U')).errors[0].msg));
  assert.strictEqual(A.toMeuh([22, 25, 23]), 'Meuh. Meuh.\nMeuh. Meuh!\nMeuh! Meuh?');
  assert.deepStrictEqual(A.assembleMeuh(A.toMeuh([22, 25, 23, 20, 26, 24])).cells, [22, 25, 23, 20, 26, 24]);
  assert.strictEqual(A.meuhFromLetters('Meuh. Meuh?'), 'Meuh. Meuh?');
  assert.strictEqual(A.toMeuh([22, 3]), null);
  assert.deepStrictEqual(prog('AVANCE\nPLUS\nm uu Heu').cells, [20, 22, 2003, 2, 0]); // en clair dans un meuglement
});
test('le museau : déplacer, ajouter, avaler, recracher', () => {
  const m = machineWith(L('MEEEhmH'), {}, 'meuh');
  const cow = m.players[0].cows[0], base = m.players[0].base;
  assert.strictEqual(cow.muzzle, (base + 7) % 400); // juste après le programme
  m.step(); assert.strictEqual(cow.muzzle, (base + 8) % 400);
  m.step(); m.step(); m.step(); assert.strictEqual(m.core[(base + 8) % 400], 3);
  m.step(); assert.strictEqual(cow.regs[0], 3);
  m.step(); m.step(); assert.strictEqual(m.core[(base + 7) % 400], 3);
});
test('les boucles Meuh! Meuh? … Meuh? Meuh!', () => {
  // u saute après le U quand le museau est sur de l'herbe
  const m = machineWith(L('uEUM'), {}, 'meuh');
  const cow = m.players[0].cows[0], base = m.players[0].base;
  m.step(); assert.strictEqual(cow.pc, (base + 3) % 400);
  // U revient après le u tant que ce n'est pas de l'herbe : EEE puis u e U compte jusqu'à 0
  const m2 = machineWith(L('EEEueUM'), {}, 'meuh');
  for (let k = 0; k < 3 + 1 + 3 * 2; k++) m2.step();
  assert.strictEqual(m2.core[(m2.players[0].base + 7) % 400], 0);
  assert.strictEqual(m2.players[0].cows[0].pc, (m2.players[0].base + 6) % 400);
});
test('Meuh. Meuh! avale un vrai burger : +1 point', () => {
  const m = machineWith(L('h'), {}, 'meuh');
  const at = m.players[0].cows[0].muzzle;
  m.core[at] = CW.OP.BURGER; m.natural[at] = 1;
  const ev = m.step();
  assert.ok(ev.ate && ev.natural);
  assert.strictEqual(m.players[0].score, 1);
  assert.strictEqual(m.core[at], 0);
  assert.strictEqual(m.players[0].cows[0].regs[0], 2);
});
test('les lettres : une valeur posée une à une est marquée, une copie de code non', () => {
  const m = machineWith('m eeeeeeeuu eeeeu\nM Hmm eeeee eee\nmmmm aHmm');
  m.step(); m.step();
  const base = m.players[0].base;
  assert.strictEqual(m.core[(base + 41) % 400], 72);
  assert.strictEqual(m.inked[(base + 41) % 400], 1);
  assert.strictEqual(m.inked[(base + 50) % 400], 0); // la copie des 3 premières cases
  assert.ok(/lettre « H »/.test(A.describeCell(m.core, (base + 41) % 400).clair));
});
test('Meuh? Meuh? : la vache saute sur sa truffe avec tout son programme', () => {
  const m = machineWith('Meuh. Meuh?\nMeuh. Meuh?\nMeuh? Meuh?', {}, 'meuh');
  const p = m.players[0], cow = p.cows[0], base = p.base;
  m.step(); m.step();
  assert.strictEqual(cow.muzzle, (base + 5) % 400);
  const ev = m.step();
  assert.ok(ev.jump);
  assert.strictEqual(cow.pc, (base + 5) % 400);           // elle recommence au début de la copie
  assert.strictEqual(cow.home, (base + 5) % 400);
  assert.strictEqual(cow.muzzle, (base + 8) % 400);       // museau juste après la copie
  assert.deepStrictEqual([0, 1, 2].map(k => m.core[(base + 5 + k) % 400]), [20, 20, 27]);
  assert.deepStrictEqual([0, 1, 2].map(k => m.core[(base + k) % 400]), [20, 20, 27]); // l'ancienne copie reste
});
test('Jumping Jack Flash (Meuh!) saute sans fin et mange des burgers', () => {
  const j = prog(CW.EXAMPLES.find(e => e.id === 'jumping-jack-flash-meuh').source, 'meuh');
  let total = 0;
  for (let s = 0; s < 6; s++) {
    const m = new CW.Machine({ seed: s });
    m.load([{ name: 'J', cells: j.cells }]);
    while (!m.over) m.step();
    assert.ok(m.players[0].alive);
    total += m.players[0].score;
  }
  assert.ok(total / 6 > 10, 'moyenne ' + total / 6);
});
test('La Ruminante mange les burgers en solo, Le Tapis de Bouses bombarde', () => {
  const rum = prog(CW.EXAMPLES.find(e => e.id === 'ruminante').source, 'meuh');
  let total = 0;
  for (let s = 0; s < 10; s++) {
    const m = new CW.Machine({ seed: s, maxRounds: 3000 });
    m.load([{ cells: rum.cells }]);
    m.runToEnd();
    assert.ok(m.players[0].alive);
    total += m.players[0].score;
  }
  assert.ok(total >= 600, 'score total ' + total);
  const tapis = prog(CW.EXAMPLES.find(e => e.id === 'tapis-de-bouses').source, 'meuh');
  const burger = prog(CW.EXAMPLES.find(e => e.id === 'burger-passion').source);
  let wins = 0;
  for (let s = 0; s < 10; s++) {
    const m = new CW.Machine({ seed: s });
    m.load([{ cells: tapis.cells }, { cells: burger.cells }]);
    if (m.runToEnd().winner === 0) wins++;
  }
  assert.ok(wins >= 8, 'victoires du tapis : ' + wins);
});

console.log('Exemples');
test('tous les exemples s\'assemblent', () => CW.EXAMPLES.forEach(ex => prog(ex.source, ex.lang)));
test('Burger is my Passion mange des burgers en solo', () => {
  let total = 0;
  for (let s = 0; s < 10; s++) {
    const r = prog(CW.EXAMPLES.find(e => e.id === 'burger-passion').source);
    const m = new CW.Machine({ seed: s, maxRounds: 3000 });
    m.load([{ name: 'b', cells: r.cells, start: r.start }]);
    m.runToEnd();
    assert.ok(m.players[0].alive);
    total += m.players[0].score;
  }
  assert.ok(total >= 800, 'score total ' + total);
  assert.ok(!prog(CW.EXAMPLES.find(e => e.id === 'burger-passion').source).cells.includes(2), 'aucune case de son code ne vaut 2');
});
test('les combats se terminent', () => {
  for (let i = 0; i < CW.EXAMPLES.length; i++) for (let j = i + 1; j < CW.EXAMPLES.length; j++) {
    const a = prog(CW.EXAMPLES[i].source, CW.EXAMPLES[i].lang), b = prog(CW.EXAMPLES[j].source, CW.EXAMPLES[j].lang);
    const m = new CW.Machine({ seed: i * 10 + j });
    m.load([{ cells: a.cells, start: a.start }, { cells: b.cells, start: b.start }]);
    const r = m.runToEnd();
    assert.ok(m.over && r);
  }
});

console.log(`\n${passed} tests réussis` + (process.exitCode ? ' — certains ont échoué' : ' — Meuh !'));
