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

console.log('Nombres meuglés');
test('exemples du manuel', () => {
  assert.strictEqual(A.parseMooNumber('Meeeuuuu'), 34);
  assert.strictEqual(A.parseMooNumber('mmmmeuuu'), -313);
  assert.strictEqual(A.parseMooNumber('M'), 0);
  assert.strictEqual(A.parseMooNumber('mu'), -1);
  assert.strictEqual(A.parseMooNumber('Meuh'), null);
});
test('aller-retour de -500 à 500', () => {
  for (let v = -500; v <= 500; v++) assert.strictEqual(A.parseMooNumber(A.mooNumber(v)), v);
});

console.log('Opcodes meuglés');
test('répétitions', () => {
  assert.strictEqual(A.opFromToken('Groommmfff'), CW.OP.SUB);
  assert.strictEqual(A.opFromToken('Gromf'), CW.OP.ADD);
  assert.strictEqual(A.opFromToken('Grooooomf'), CW.OP.MOD);
  assert.strictEqual(A.opFromToken('Moooowwww'), CW.OP.DECSAUT);
  assert.strictEqual(A.opFromToken('Mow'), CW.OP.SAUT);
  assert.strictEqual(A.opFromToken('Ruuumph'), CW.OP.SIINF);
  assert.strictEqual(A.opFromToken('Meuh?'), CW.OP.HASARD);
  assert.strictEqual(A.opFromToken('Meuhmeuh'), CW.OP.COPIE);
  assert.strictEqual(A.opFromToken('Prrrrrt'), CW.OP.BOUSE);
  assert.strictEqual(A.opFromToken('mov'), CW.OP.MOV);
  assert.strictEqual(A.opFromToken('Gromfff'), CW.OP.ADD);
  assert.strictEqual(A.opFromToken('Groooooomf'), null);
});

console.log('Assembleur');
test('encodage des modes', () => {
  const r = prog('MOV #BOUSE, @R1');
  assert.deepStrictEqual(r.cells, [5103, 1, 0]);
  assert.deepStrictEqual(prog('Meuh Prrt! @Ro').cells, [5103, 1, 0]);
  assert.deepStrictEqual(prog('MOV *7, @3').cells, [3 + 200 + 4000, 7, 3]);
});
test('étiquettes relatives et départ', () => {
  const r = prog('x: DATA 5\ndebut: SAUT x');
  assert.deepStrictEqual(r.cells, [5, 11, -1]);
  assert.strictEqual(r.start, 1);
});
test('erreurs en français', () => {
  const r = A.assemble('Meuh Mu\nBlabla 3\nSAUT nulle_part');
  assert.ok(r.errors.some(e => e.line === 1 && /attend 2/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 2 && /inconnue/.test(e.msg)));
  assert.ok(r.errors.some(e => e.line === 3 && /étiquette inconnue/.test(e.msg)));
});
test('traduction clair ⇄ meuglement conserve le programme', () => {
  for (const ex of CW.EXAMPLES) {
    const a = prog(ex.source).cells;
    const clair = A.translate(ex.source, 'clair');
    assert.deepStrictEqual(prog(clair).cells, a, ex.name + ' (clair)');
    assert.deepStrictEqual(prog(A.translate(clair, 'moo')).cells, a, ex.name + ' (moo)');
  }
});
test('QR : pack / unpack', () => {
  const r = prog(CW.EXAMPLES[0].source);
  const p = A.unpack(A.pack({ name: 'Noiraude', color: '#222222', start: r.start, cells: r.cells }));
  assert.deepStrictEqual(p.cells, r.cells);
  assert.strictEqual(p.name, 'Noiraude');
  assert.throws(() => A.unpack('bonjour'));
});

console.log('Machine');
test('une instruction incomprise fait avancer', () => {
  const m = machineWith('DATA 99 -4 123456');
  const ev = m.step();
  assert.strictEqual(ev.op, -1);
  assert.strictEqual(ev.to, CW.mod(ev.from + 1, m.size));
});
test('la bouse élimine', () => {
  const m = machineWith('BOUSE');
  m.step();
  assert.strictEqual(m.over, true);
  assert.strictEqual(m.result.reason, 'solo-mort');
});
test('burger du fermier = 1 point, burger en plastique = 0', () => {
  const m = machineWith('MOV #BURGER, 3\nHERBE\nHERBE\nHERBE');
  m.step(); // écrit un burger en plastique en +3
  const pc = m.players[0].cows[0].pc;
  m.core[CW.mod(pc + 1, m.size)] = CW.OP.BURGER; m.natural[CW.mod(pc + 1, m.size)] = 1;
  m.step(); m.step(); m.step();
  assert.strictEqual(m.players[0].score, 1);
});
test('SAUT, DECSAUT, SIEGAL', () => {
  const m = machineWith('MOV #3, R1\nb: DECSAUT b, R1\nSIEGAL R1, #0\nSAUT 0');
  for (let i = 0; i < 6; i++) m.step();
  const c = m.players[0].cows[0];
  assert.strictEqual(c.regs[0], 0);
  assert.strictEqual(m.core[c.pc], CW.OP.SAUT); // SIEGAL vrai : on exécute la suite
});
test('COPIE recopie un bloc', () => {
  const m = machineWith('COPIE 0, 10, #4');
  const base = m.players[0].base;
  m.step();
  for (let k = 0; k < 4; k++) assert.strictEqual(m.core[CW.mod(base + 10 + k, m.size)], m.core[CW.mod(base + k, m.size)]);
});
test('VEAU ajoute une tête au troupeau', () => {
  const m = machineWith('VEAU 2\nHERBE\nHERBE');
  m.step();
  assert.strictEqual(m.players[0].cows.length, 2);
});
test('OU donne l\'adresse absolue', () => {
  const m = machineWith('OU 5, R2');
  m.step();
  assert.strictEqual(m.players[0].cows[0].regs[1], CW.mod(m.players[0].base + 5, m.size));
});
test('le ruban est circulaire', () => {
  const m = machineWith('MOV #7, *-1');
  m.step();
  assert.strictEqual(m.core[m.size - 1], 7);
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
