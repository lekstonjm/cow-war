/* COW WAR — le manuel du parfait meugleur */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};

  function opRows() {
    const operands = ['', 'A', 'A B', 'A B C'];
    const casse = w => w.replace(/M/g, '<b>M</b>');
    return CW.OPS.filter(o => !o.meuh).map(o => `<tr>
      <td class="moo">${/^[mM]+$/.test(o.moo) ? casse(o.moo) : o.moo}</td>
      <td><code>${o.name}${o.arity ? ' ' + operands[o.arity].split(' ').join(', ') : ''}</code></td>
      <td>${o.code}</td><td>${o.glyph || '·'}</td><td>${o.desc}</td></tr>`).join('');
  }

  function meuhRows() {
    return CW.OPS.filter(o => o.meuh).map(o => `<tr><td class="moo">${o.meuh}</td><td><code>${o.name}</code></td>
      <td>${o.code}</td><td>${o.glyph}</td><td>${o.desc}</td></tr>`).join('');
  }

  CW.renderManual = function (el) {
    el.innerHTML = `
<h2>Le manuel du parfait meugleur</h2>
<p><b>Cow War</b> est un pastiche de <i>Core War</i>, le vieux jeu de programmeurs où des programmes s'affrontent
dans la mémoire d'un ordinateur. Ici, la mémoire est un <b>ruban d'herbe circulaire</b> de 400 cases qui serpente dans
l'enclos, et chaque programme est conduit par une <b>vache</b> : c'est sa tête de lecture. Elle broute le ruban case par
case et exécute les instructions qu'elle rencontre.</p>
<p class="dedication">🐄 En hommage à <b>Alan Turing</b>, dont la machine à ruban fait brouter nos vaches, et à tous les
développeurs de logiciels qui sont chers à mon cœur.</p>

<div class="cols">
<div>
<h3>Le déroulement d'une partie</h3>
<ol>
  <li>Chaque joueur écrit son programme dans l'étable. En <b>mode débutant</b> (bouton 🎓 en haut), il peut aussi reprendre
      un exemple du grimoire, en bas de l'étable ; en <b>mode expert</b>, plus d'exemples : il faut tout écrire soi-même.</li>
  <li>Les programmes sont <b>posés au hasard</b> sur le ruban, loin les uns des autres. Le fermier sème quelques burgers.</li>
  <li>Chacun son tour, la vache de chaque joueur exécute <b>une seule instruction</b>.</li>
  <li>Tant qu'il reste au moins deux joueurs en lice, on recommence.</li>
  <li>Il reste une seule vache ? Elle a gagné ! Au bout de 6000 tours, la survivante qui a mangé le plus de burgers l'emporte.</li>
</ol>
<p>En <b>solo</b>, une seule vache dans le pré : le but est de manger un maximum de burgers sans finir dans une bouse.</p>
<p>En <b>multi</b>, chaque joueur écrit son programme sur son téléphone, affiche son QR code (étable → « Mon QR code »),
et l'organisateur le scanne (pré → « Scanner le QR d'un joueur »).</p>
</div>
<div>
<h3>Les règles du pré</h3>
<ul>
  <li><b>Hmm</b> (0) : de l'herbe. La vache broute et avance.</li>
  <li><b>Prout</b> (1) : une bouse. La vache qui l'exécute est <b>embourbée</b> : éliminée. Pour éliminer un adversaire,
      il faut donc écrire des bouses là où sa vache va passer.</li>
  <li><b>Miam</b> (2) : un burger. Manger un vrai burger du fermier rapporte <b>1 point</b>. Les burgers écrits par une vache
      sont en plastique : ils ne rapportent rien.</li>
  <li>Un entier que la vache <b>ne comprend pas</b> ? Elle l'ignore et avance d'une case.</li>
  <li>Le ruban est <b>circulaire</b> : après la case 399 vient la case 0.</li>
  <li>Chaque vache a une <b>maison</b> : au départ, le début de son programme. Toutes ses adresses sont comptées depuis
      sa maison. Avec <b>MM</b>, elle s'installe ailleurs : sa maison devient la case où elle se trouve.</li>
  <li>Avec <b>mM</b>, une vache met bas un veau (8 têtes max par troupeau), qui hérite de ses estomacs et de sa maison.
      Le troupeau joue à tour de rôle : une seule tête avance par tour de joueur. Le joueur est éliminé quand toutes ses
      têtes sont embourbées.</li>
</ul>
</div>
</div>

<h3>Les actions</h3>
<p>Une action, c'est la lettre <b>m</b>. Ce qui compte : le <b>nombre</b> de m et la <b>casse</b> de chacun. Une seule
lettre pour déplacer ou copier, deux pour ajouter ou soustraire, trois pour multiplier ou diviser, quatre pour sauter,
cinq pour comparer. Chaque instruction s'écrit aussi en clair (<code>MOV</code>, <code>ADD</code>…), et on peut mélanger
les deux écritures d'une ligne à l'autre. Une instruction occupe une case pour son action, puis une case par opérande.</p>
<table><tr><th>Meuglement</th><th>En clair</th><th>Code</th><th>Sur le pré</th><th>Effet</th></tr>${opRows()}
<tr><td class="moo">Foin</td><td><code>DATA n…</code></td><td>—</td><td></td><td>Pas une instruction : pose directement des nombres sur le ruban.</td></tr>
</table>

<div class="cols">
<div>
<h3>Les valeurs</h3>
<p>Une valeur se compte avec <b>e</b> = 10 et <b>u</b> = 1, dans cet ordre.
Les chiffres s'écrivent en minuscules. Un <b>gr</b> devant (un grognement) rend le nombre négatif. Un <b>?</b> derrière une valeur la tire au hasard ;
un <b>?</b> tout seul tire n'importe où sur le ruban.</p>
<table>
<tr><td class="moo">u</td><td>1</td><td class="moo">eeeuuuuu</td><td>35</td></tr>
<tr><td class="moo">uuuuu</td><td>5</td><td class="moo">eeeuuuuu?</td><td>au hasard, de 0 à 34</td></tr>
<tr><td class="moo">eu</td><td>11</td><td class="moo">greuu</td><td>−12</td></tr>
<tr><td class="moo">Hmm</td><td>0 (l'herbe)</td><td class="moo">?</td><td>au hasard, de 0 à 399 (tout le ruban)</td></tr>
<tr><td class="moo">Prout · Miam</td><td>1 (la bouse) · 2 (le burger)</td><td class="moo">h</td><td>un silence (voir « Coller »)</td></tr>
</table>
<p>Pas de centaines : pour viser loin, on multiplie (<span class="moo">m eeeuuuuu? Heu</span> puis <span class="moo">Mmm e Heu</span> :
un multiple de 10 jusqu'à 340). Au-delà de 99, la vache affiche les nombres en chiffres (<code>2003</code>), et on peut aussi
les écrire ainsi dans un meuglement.</p>
<p>En clair : <code>35</code>, <code>35?</code>, <code>?</code>, <code>-12</code>, <code>BOUSE</code>. Le <b>H majuscule</b> commence les estomacs (<span class="moo">Heu</span>…), les étiquettes (<span class="moo">Ho</span>…) et le zéro (<span class="moo">Hmm</span>) ;
le h minuscule est un silence.</p>

<h3>Les étiquettes</h3>
<p>Un <b>H</b> suivi de <b>o</b> : <span class="moo">Ho</span>, <span class="moo">Hoo</span>, <span class="moo">Hooo</span>…
En début de ligne, une étiquette marque la ligne. Ailleurs, elle vaut sa <b>distance depuis le début du programme</b> :
<span class="moo">mmmm Hoo</span> saute à la ligne <span class="moo">Hoo</span>, <span class="moo">m Hooo Heeu</span> range dans Heeu la
distance jusqu'à <span class="moo">Hooo</span>. En clair, on écrit <code>boucle:</code> et <code>boucle</code>.</p>

<h3>Les quatre estomacs</h3>
<p>Une vache a quatre estomacs, qui lui servent de registres. On les meugle <b>H</b>, des <b>e</b> puis un <b>u</b> :</p>
<table>
<tr><th>Meuglement</th><th>En clair</th><th>Nom</th></tr>
<tr><td class="moo">Heu</td><td><code>R1</code></td><td>la Panse</td></tr>
<tr><td class="moo">Heeu</td><td><code>R2</code></td><td>le Bonnet</td></tr>
<tr><td class="moo">Heeeu</td><td><code>R3</code></td><td>le Feuillet</td></tr>
<tr><td class="moo">Heeeeu</td><td><code>R4</code></td><td>la Caillette</td></tr>
</table>
</div>
<div>
<h3>Les adresses</h3>
<p>Une valeur seule est une <b>valeur</b>. Pour désigner une <b>case</b>, on met <b>a</b> (en avant) ou <b>A</b>
(en arrière) devant. Les cases sont toujours comptées <b>depuis la maison</b> de la vache.</p>
<table>
<tr><th>Meuglement</th><th>En clair</th><th>Signification</th></tr>
<tr><td class="moo">eee</td><td><code>30</code></td><td>la valeur 30</td></tr>
<tr><td class="moo">aeee</td><td><code>[30]</code></td><td>la case 30 cases après la maison</td></tr>
<tr><td class="moo">Aeee</td><td><code>[-30]</code></td><td>la case 30 cases avant la maison</td></tr>
<tr><td class="moo">Heu</td><td><code>R1</code></td><td>la valeur rangée dans la panse</td></tr>
<tr><td class="moo">aHeu</td><td><code>[R1]</code></td><td>la case à Heu cases après la maison</td></tr>
<tr><td class="moo">AHeu</td><td><code>[-R1]</code></td><td>la case à Heu cases avant la maison</td></tr>
<tr><td class="moo">aeee?</td><td><code>[30?]</code></td><td>une case au hasard dans les 30 après la maison</td></tr>
<tr><td class="moo">a?</td><td><code>[?]</code></td><td>une case au hasard n'importe où sur le ruban</td></tr>
<tr><td class="moo">aHooo</td><td><code>[fin]</code></td><td>la case de l'étiquette Hooo</td></tr>
</table>
<p>Quand une action a besoin d'une case (un saut, une copie, une destination) et qu'on lui donne une simple valeur,
c'est la case à cette distance de la maison : <span class="moo">mmmm Hoo</span> et <span class="moo">mmmm aHoo</span> font la
même chose. Tout ce qui suit un <code>;</code> est un commentaire.</p>

<h3>Coller les meuglements</h3>
<p>Les espaces sont facultatives tant qu'il n'y a pas d'ambiguïté : une étiquette commence par <b>Ho</b>, un estomac par
<b>He</b> et finit au premier u, une adresse par <b>a</b> ou <b>A</b>. Ces deux lignes sont identiques :</p>
<pre>Hoo  m Prout aHeu
HoomProutaHeu</pre>
<p>Entre deux nombres, il faut une séparation, sinon tout se mélange (<span class="moo">eeuuu</span> = 23). On met une
espace… ou un <b>h</b>, le silence de la vache qui reprend son souffle : <span class="moo">eehuuu</span> = 20 puis 3.
Un h se place n'importe où entre deux mots, et on peut en mettre autant qu'on veut : <span class="moo">mhhhProuthaHeu</span>.
Un estomac s'arrête à son premier u : <span class="moo">Heeuuu</span> = Heeu puis 2.</p>
</div>
</div>

<h3>Un premier programme : le lanceur de bouses</h3>
<pre>
Ho    m     Hooo Heeu         ; Heeu ← la distance jusqu'à ma fin
Hoo   m     eeeuuuuu? Heu     ; Heu  ← un nombre au hasard (0 à 34)
      Mmm   e Heu             ; Heu  ← Heu × 10 : jusqu'à 340
      Mm    Heeu Heu          ; Heu  ← Heu + Heeu : je vise après ma fin
      m     Prout aHeu        ; une bouse dans la case visée !
      mmmm  Hoo               ; et on recommence
Hooo
</pre>
<p>La même chose, toute collée :</p>
<pre>
HomHoooHeeu
Hoomeeeuuuuu?Heu
  MmmehHeu
  MmHeeuHeu
  mProutaHeu
  mmmmHoo
Hooo
</pre>
<p>Et en clair :</p>
<pre>
debut:   MOV   fin, R2
boucle:  MOV   35?, R1
         MUL   10, R1
         ADD   R2, R1
         MOV   BOUSE, [R1]
         SAUT  boucle
fin:
</pre>
<p>Ce programme occupe 17 cases sur le ruban : <code>2003 17 1 2103 35 0 2007 10 0 2205 1 0 6003 1 0 11 3</code>. Regarde l'onglet
<b>Étable</b> pour voir la traduction en entiers de tes propres programmes.</p>

<h3>Hello world ! (écrire sur l'herbe)</h3>
<p>Le premier programme de tout langage affiche « Hello world ». Une vache n'a pas d'écran… mais elle a l'herbe ! Les
entiers de 32 à 90 sont les codes <b>ASCII</b> des lettres majuscules, des chiffres et de la ponctuation (72 = H,
69 = E, 32 = l'espace…). Ce ne sont jamais des instructions : la vache les ignore. Et quand une vache les pose une à une sur l'herbe,
le pré les affiche comme des <b>lettres tondues</b> (dans le code d'un programme, ce sont juste des nombres). Il suffit
donc de les poser juste après soi :</p>
<div class="hello">
  <canvas id="helloField" class="hello-field" aria-label="Le Hello world s'écrit sur l'herbe"></canvas>
  <div class="row wrap"><button class="btn small primary" id="helloRun">▶ Faire meugler « Hello world »</button>
  <span class="hint" id="helloMsg">12 instructions, puis la vache rumine.</span></div>
</div>
<div class="cols">
<div><p>En meuglements :</p><pre id="helloMoo"></pre></div>
<div><p>En clair :</p><pre id="helloClair"></pre></div>
</div>

<div class="meuh-only">
<h3>Le Meuh! : le pré des puristes (mode hardcore)</h3>
<p>Pour les amateurs de casse-tête, l'étable parle une deuxième langue : le <b>Meuh!</b>. On n'y dit que « Meuh »,
suivi d'un point, d'un point d'interrogation ou d'un point d'exclamation, et les Meuh vont <b>par paires</b> :
chaque paire est une instruction. C'est le langage <i>Ook!</i> (le cousin de <i>brainfuck</i>, écrit pour les
orangs-outans) avec l'accent du pré : huit paires suivent exactement sa table, et la neuvième est une spécialité de la ferme. Pas de nombres, pas d'étiquettes,
pas d'adresses. Choisis « Meuh! » comme langue dans l'étable ; les boutons écrivent les paires pour toi.</p>
<p>La nouveauté, c'est le <b>museau</b> : en plus de sa tête qui lit le programme, chaque vache flaire une case du ruban
avec son museau (une truffe rose sur le pré). Au départ, le museau est posé juste après le programme. Toutes les
instructions du Meuh! agissent sur cette case.</p>
<table><tr><th>Meuh!</th><th>En clair</th><th>Code</th><th>Sur le pré</th><th>Effet</th></tr>${meuhRows()}</table>
<p>« Meuh? Meuh? », la paire que <i>Ook!</i> n'utilise pas, fait <b>sauter la vache sur sa truffe</b> : elle recopie
tout son programme à partir de la case du museau, y saute et recommence depuis le début, le museau de nouveau posé juste
après. C'est ainsi qu'un programme Meuh! déménage (voir <i>Jumping Jack Flash (Meuh!)</i> dans le grimoire). L'ancienne
copie reste derrière, inerte. Les répétitions et les majuscules ne comptent pas
(<span class="moo">MEUUUH!</span> vaut <span class="moo">Meuh!</span>), et une vache comprend même « Ook » : un vrai
programme Ook! tourne tel quel. Tout ce qui suit un <code>;</code> est un commentaire.</p>
<p>Comme tout est nombre, ajouter 1 change une instruction en une autre : l'herbe (0) devient une bouse (1), une bouse
devient un burger (2)… Le museau peut donc réécrire le programme des voisines, ou le sien ! Le Meuh! et le meuglement se
codent avec les mêmes entiers : une vache du Meuh! affronte une vache du meuglement sur le même pré, et en meuglement, on
peut aussi écrire ces neuf instructions en clair (<code>AVANCE</code>, <code>PLUS</code>…).</p>
<pre>
Meuh. Meuh.        ; herbe + 1 : une bouse sous mon museau
Meuh. Meuh!        ; je l'avale : ma panse contient une bouse
Meuh! Meuh?        ; tant que la case sous le museau n'est pas de l'herbe…
  Meuh. Meuh?      ;   le museau avance…
  Meuh. Meuh?      ;   …avance…
  Meuh. Meuh?      ;   …avance (3 cases)
  Meuh! Meuh.      ;   je recrache la bouse
Meuh? Meuh!        ; …je recommence
</pre>
<p>Huit paires pour couvrir le pré de bouses : c'est <b>Le Tapis de Bouses</b>, dans le grimoire.</p>

</div>
<p class="meuh-locked-only hint">🤫 Les vieilles vaches racontent qu'il existe un pré secret où l'on ne dit que des « Meuh ». Il paraît qu'il s'ouvre à la vache qui porte le nom de son cri… en le criant bien fort.</p>

<h3>Le codage des entiers (pour les curieux)</h3>
<p>La case d'action d'une instruction vaut <code>op + 100 × modeA + 1000 × modeB + 10000 × modeC</code>. Les modes :
0 = valeur, 1 = valeur au hasard, 2 = estomac, 3 = hasard d'un estomac, 4 = <b>a</b>n, 5 = <b>A</b>n, 6 = <b>a</b>Heu,
7 = <b>A</b>Heu, 8 = <b>a</b>n?, 9 = <b>A</b>n?. Les cases suivantes contiennent les opérandes bruts. Par exemple
<span class="moo">m Prout aHeu</span> s'écrit <code>3 + 1000 × 6 = 6003</code>, puis <code>1</code> (Prout), puis
<code>0</code> (le premier estomac). Comme tout est nombre, une vache peut lire, calculer et réécrire du code — le sien
ou celui des autres !</p>
`;
    setupHello(el);
  };

  // ---- le Hello world, sur un petit pré de 57 cases ---------------------
  const HELLO = `debut:  MOV   72, 38   ; « H »  (72 en ASCII), 38 cases après ma maison : juste après moi
        MOV   69, 39   ; « E »
        MOV   76, 40   ; « L »
        MOV   76, 41   ; « L »
        MOV   79, 42   ; « O »
        MOV   32, 43   ; l'espace
        MOV   87, 44   ; « W »
        MOV   79, 45   ; « O »
        MOV   82, 46   ; « R »
        MOV   76, 47   ; « L »
        MOV   68, 48   ; « D »
        MOV   33, 49   ; « ! »
fin:    SAUT  fin      ; et je rumine sur place pour toujours`;
  function setupHello(el) {
    const canvas = el.querySelector('#helloField');
    if (!canvas || !CW.asm) return;
    const moo = CW.asm.translate(HELLO, 'moo');
    el.querySelector('#helloMoo').textContent = moo;
    el.querySelector('#helloClair').textContent = HELLO;
    const cells = CW.asm.assemble(moo).cells;
    const COLS = 19, ROWS = 3, N = COLS * ROWS; // 38 cases de programme, puis le message sur la 3e ligne
    let m, base, timer = null;
    const reset = () => {
      m = new CW.Machine({ size: 64, seed: 7, burgers: 0, burgerEvery: 0 });
      m.load([{ name: 'Hello', color: '#c0392b', cells }]);
      base = m.players[0].base;
    };
    const draw = () => {
      const w = canvas.clientWidth || 600, cs = w / COLS, dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(cs * ROWS * dpr);
      canvas.style.height = (cs * ROWS) + 'px';
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#7cc24f'; g.fillRect(0, 0, w, cs * ROWS);
      for (let k = 0; k < N; k++) {
        const a = (base + k) % m.size, v = m.core[a];
        const x = (k % COLS + 0.5) * cs, y = (Math.floor(k / COLS) + 0.5) * cs;
        g.strokeStyle = 'rgba(255,255,255,0.18)'; g.strokeRect(x - cs / 2, y - cs / 2, cs, cs);
        if (m.inked[a] && CW.isLetter(v) && !CW.decode(v)) { CW.drawGrassLetter(g, x, y, cs, v); continue; }
        if (v === 0) continue;
        const d = CW.decode(v);
        g.fillStyle = 'rgba(192, 57, 43, 0.35)'; g.fillRect(x - cs * 0.42, y - cs * 0.42, cs * 0.84, cs * 0.84);
        g.fillStyle = '#2b2a1a'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `600 ${Math.max(7, cs * 0.3)}px ui-monospace, monospace`;
        g.fillText(d && d.def.glyph ? d.def.glyph : String(v), x, y + 1);
      }
      const pc = ((m.players[0].cows[0].pc - base) % m.size + m.size) % m.size;
      if (pc < N) {
        g.font = `${cs * 0.8}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('🐄', (pc % COLS + 0.5) * cs, (Math.floor(pc / COLS) + 0.2) * cs);
      }
    };
    reset(); draw();
    if (window.ResizeObserver) new ResizeObserver(draw).observe(canvas); else window.addEventListener('resize', draw);
    el.querySelector('#helloRun').addEventListener('click', () => {
      clearInterval(timer); reset(); draw();
      let n = 0;
      if (CW.audio) CW.audio.unlock();
      timer = setInterval(() => {
        const ev = m.step();
        if (CW.audio && ev) CW.audio.playEvent(ev, 0);
        draw();
        if (++n >= 13) { clearInterval(timer); el.querySelector('#helloMsg').textContent = 'Hello world ! La vache rumine maintenant sur place.'; }
      }, 280);
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
