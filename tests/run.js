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
function prog(src) { const r = A.assemble(src); assert.deepStrictEqual(r.errors, []); return r; }
function machineWith(src, opts) {
  const r = prog(src);
  const m = new CW.Machine(Object.assign({ seed: 1, burgers: 0, burgerEvery: 0 }, opts));
  m.load([{ name: 't', cells: r.cells, start: r.start }]);
  return m;
}

console.log('Valeurs meuglées');
test('e = 100, u = 10, h = 1 ; gr = négatif', () => {
  assert.strictEqual(A.parseMooNumber('eeeuuuuu'), 350);
  assert.strictEqual(A.parseMooNumber('uh'), 11);
  assert.strictEqual(A.parseMooNumber('gruhh'), -12);
  assert.strictEqual(A.parseMooNumber('grh'), -1);
  assert.strictEqual(A.parseMooNumber('Uhh'), null);
  assert.strictEqual(A.parseMooNumber('gr'), null);
  assert.strictEqual(A.parseMooNumber('hhh'), 3);
  assert.strictEqual(A.parseMooNumber('ehu'), null);
});
test('aller-retour de -500 à 500', () => {
  for (let v = -500; v <= 500; v++) {
    const t = A.mooNumber(v);
    assert.strictEqual(v === 0 ? 0 : A.parseMooNumber(t), v);
    assert.deepStrictEqual(prog('m ' + t + ' Hu').cells, [2003, v, 0]);
  }
});

console.log('Actions meuglées');
test('le tableau des actions', () => {
  const want = { m: 'MOV', M: 'COPIE', Mm: 'ADD', mm: 'SUB', Mmm: 'MUL', mmm: 'DIV', mmM: 'MOD', MM: 'INSTALLE', mM: 'VEAU',
    mmmm: 'SAUT', Mmmm: 'SAUTZ', MMmm: 'SAUTNZ', MMMm: 'DECSAUT', mmmmm: 'SIEGAL', Mmmmm: 'SIDIFF', MMmmm: 'SIINF' };
  for (const [w, name] of Object.entries(want)) assert.strictEqual(A.ACTIONS[w], CW.OP[name], w);
});
test('action inconnue', () => {
  assert.ok(/action inconnue/.test(A.assemble('mMmM Hu').errors[0].msg));
});

console.log('Assembleur');
test('le lanceur de bouses du manuel', () => {
  const want = [2003, 14, 1, 2103, 350, 0, 2205, 1, 0, 6003, 1, 0, 11, 3];
  assert.deepStrictEqual(prog('O    m Ooo Huu\nOo   m eeeuuuuu? Hu\n     Mm Huu Hu\n     m prout! wHu\n     mmmm Oo\nOoo').cells, want);
  assert.deepStrictEqual(prog('OmOooHuu\nOomeeeuuuuu?Hu\n  MmHuuHu\n  mProutwHu\n  mmmmOo\nOoo').cells, want);
  assert.deepStrictEqual(prog('debut: MOV fin, R2\nboucle: MOV 350?, R1\n ADD R2, R1\n MOV BOUSE, [R1]\n SAUT boucle\nfin:').cells, want);
});
test('adresses w / W', () => {
  assert.deepStrictEqual(prog('m WHuu Hu').cells, [2703, 1, 0]);
  assert.deepStrictEqual(prog('m wuu Hu').cells, [2403, 20, 0]);
  assert.deepStrictEqual(prog('m Wuu Hu').cells, [2503, 20, 0]);
  assert.deepStrictEqual(prog('m weee? Hu').cells, [2803, 300, 0]);
  assert.deepStrictEqual(prog('MOV [-20], R1').cells, [2503, 20, 0]);
  assert.deepStrictEqual(prog('mMiam wHu').cells, [6003, 2, 0]);
});
test('pas de confusion entre négatifs et estomacs', () => {
  assert.deepStrictEqual(prog('m grhhh Hu').cells, [2003, -3, 0]);
  assert.deepStrictEqual(prog('mgrhhhHu').cells, [2003, -3, 0]);
  assert.deepStrictEqual(prog('m grh uu').cells, [3, -1, 20]);
  assert.deepStrictEqual(prog('mgrhuu').cells, [3, -1, 20]); // collé : plus d'ambiguïté avec l'estomac Huu
  for (const t of ['m Hhh Hu', 'm H uu', 'm Uhh Huu']) assert.ok(/minuscules/.test(A.assemble(t).errors[0].msg), t);
});
test('erreurs en français', () => {
  const r = A.assemble('m uu\nBlabla 3\nmmmm Ooooooo\nm Huuuuu Hu');
  assert.ok(r.errors.some(e => e.line === 1 && /attend 2/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 2 && /action commence par m/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 3 && /étiquette inconnue/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 4 && /quatre estomacs/.test(e.msg)));
});
test('traduction clair ⇄ meuglement conserve le programme', () => {
  for (const ex of CW.EXAMPLES) {
    const a = prog(ex.source).cells;
    const clair = A.translate(ex.source, 'clair');
    assert.deepStrictEqual(prog(clair).cells, a, ex.name + ' (clair)');
    assert.deepStrictEqual(prog(A.translate(clair, 'moo')).cells, a, ex.name + ' (moo)');
  }
});
test('désassemblage', () => {
  for (const ex of CW.EXAMPLES) {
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
  const m = machineWith('m Miam whhhh\nHmm\nHmm\nHmm');
  m.step(); // écrit un burger en plastique en maison + 4
  const home = m.players[0].cows[0].home;
  m.core[CW.mod(home + 3, m.size)] = CW.OP.BURGER; m.natural[CW.mod(home + 3, m.size)] = 1;
  m.step(); m.step(); m.step();
  assert.strictEqual(m.players[0].score, 1);
});
test('sauts, décompte et comparaison', () => {
  const m = machineWith('m hhh Hu\nO MMMm O Hu\nmmmmm Hu Hmm\nmmmm Hmm');
  for (let i = 0; i < 5; i++) m.step();
  const c = m.players[0].cows[0];
  assert.strictEqual(c.regs[0], 0);
  assert.strictEqual(m.core[c.pc] % 100, CW.OP.SAUT); // mmmmm vrai : on exécute la suite
  m.step();
  assert.strictEqual(c.pc, c.home); // mmmm Hmm : retour à la maison
});
test('les adresses sont comptées depuis la maison', () => {
  const m = machineWith('m hhhhh Hu\nm uuu wHu\nm h Whh');
  m.step(); m.step(); m.step();
  const base = m.players[0].base;
  assert.strictEqual(m.core[CW.mod(base + 5, m.size)], 30);
  assert.strictEqual(m.core[CW.mod(base - 2, m.size)], 1);
});
test('MM : la vache s\'installe ailleurs', () => {
  const m = machineWith('Hmm\nHmm\nMM\nm hh wh');
  m.step(); m.step(); m.step();
  const c = m.players[0].cows[0];
  assert.strictEqual(c.home, CW.mod(m.players[0].base + 2, m.size));
  m.step();
  assert.strictEqual(m.core[CW.mod(c.home + 1, m.size)], 2);
});
test('M recopie un bloc', () => {
  const m = machineWith('M Hmm uu hhhh');
  const base = m.players[0].base;
  m.step();
  for (let k = 0; k < 4; k++) assert.strictEqual(m.core[CW.mod(base + 20 + k, m.size)], m.core[CW.mod(base + k, m.size)]);
});
test('mM : un veau hérite de la maison', () => {
  const m = machineWith('mM hh\nHmm\nHmm');
  m.step();
  const [mere, veau] = m.players[0].cows;
  assert.strictEqual(m.players[0].cows.length, 2);
  assert.strictEqual(veau.home, mere.home);
  assert.strictEqual(veau.pc, CW.mod(mere.home + 2, m.size));
});
test('le hasard ? reste dans ses bornes', () => {
  const m = machineWith('O m uuu? Hu\nmmmm O');
  for (let i = 0; i < 200; i++) { m.step(); const r = m.players[0].cows[0].regs[0]; assert.ok(r >= 0 && r < 30); }
});
test('le ruban est circulaire', () => {
  const m = machineWith('m hhhhhhh Wh');
  m.step();
  assert.strictEqual(m.core[CW.mod(m.players[0].base - 1, m.size)], 7);
});

console.log('Exemples');
test('tous les exemples s\'assemblent', () => CW.EXAMPLES.forEach(ex => prog(ex.source)));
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
  assert.ok(total >= 50, 'score total ' + total);
});
test('les combats se terminent', () => {
  for (let i = 0; i < CW.EXAMPLES.length; i++) for (let j = i + 1; j < CW.EXAMPLES.length; j++) {
    const a = prog(CW.EXAMPLES[i].source), b = prog(CW.EXAMPLES[j].source);
    const m = new CW.Machine({ seed: i * 10 + j });
    m.load([{ cells: a.cells, start: a.start }, { cells: b.cells, start: b.start }]);
    const r = m.runToEnd();
    assert.ok(m.over && r);
  }
});

console.log(`\n${passed} tests réussis` + (process.exitCode ? ' — certains ont échoué' : ' — Meuh !'));
