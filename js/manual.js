/* COW WAR — le manuel du parfait meugleur */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};

  function opRows() {
    const variants = {
      5: 'Gr<b>o</b>mf', 6: 'Gr<b>oo</b>mf', 7: 'Gr<b>ooo</b>mf', 8: 'Gr<b>oooo</b>mf', 9: 'Gr<b>ooooo</b>mf',
      11: 'Moo<b>w</b>', 12: 'Moo<b>ww</b>', 13: 'Moo<b>www</b>', 14: 'Moo<b>wwww</b>',
      15: 'R<b>u</b>mph', 16: 'R<b>uu</b>mph', 17: 'R<b>uuu</b>mph',
    };
    const operands = ['', 'A', 'A B', 'A B C'];
    return CW.OPS.map(o => `<tr>
      <td class="moo">${variants[o.code] || o.moo}</td>
      <td><code>${o.name}${o.arity ? ' ' + operands[o.arity].split(' ').join(', ') : ''}</code></td>
      <td>${o.code}</td><td>${o.glyph || '·'}</td><td>${o.desc}</td></tr>`).join('');
  }

  CW.renderManual = function (el) {
    el.innerHTML = `
<h2>Le manuel du parfait meugleur</h2>
<p><b>Cow War</b> est un pastiche de <i>Core War</i>, le vieux jeu de programmeurs où des programmes s'affrontent
dans la mémoire d'un ordinateur. Ici, la mémoire est un <b>ruban d'herbe circulaire</b> de 400 cases qui serpente dans
l'enclos, et chaque programme est conduit par une <b>vache</b> : c'est sa tête de lecture. Elle broute le ruban case par
case et exécute les instructions qu'elle rencontre.</p>

<div class="cols">
<div>
<h3>Le déroulement d'une partie</h3>
<ol>
  <li>Chaque joueur écrit son programme dans l'étable (ou en choisit un dans le grimoire).</li>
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
  <li><b>Prrt</b> (1) : une bouse. La vache qui l'exécute est <b>embourbée</b> : éliminée. Pour éliminer un adversaire,
      il faut donc écrire des bouses là où sa vache va passer.</li>
  <li><b>Miam</b> (2) : un burger. Manger un vrai burger du fermier rapporte <b>1 point</b>. Les burgers écrits par une vache
      sont en plastique : ils ne rapportent rien.</li>
  <li>Un entier que la vache <b>ne comprend pas</b> ? Elle l'ignore et avance d'une case.</li>
  <li>Le ruban est <b>circulaire</b> : après la case 399 vient la case 0.</li>
  <li>Avec <b>Veuh</b>, une vache peut mettre bas des veaux (8 têtes max par troupeau). Le troupeau joue à tour de rôle :
      une seule tête avance par tour de joueur. Le joueur est éliminé quand toutes ses têtes sont embourbées.</li>
</ul>
</div>
</div>

<h3>Les instructions</h3>
<p>Chaque instruction s'écrit en meuglement <i>ou</i> en clair (on peut mélanger). Elle occupe une case pour son code,
puis une case par opérande. Les <b>répétitions</b> de lettres comptent : le nombre de <i>o</i> de <i>Gromf</i> choisit
l'opération arithmétique, le nombre de <i>w</i> de <i>Moow</i> la sorte de saut, le nombre de <i>u</i> de <i>Rumph</i>
la comparaison (les autres lettres peuvent être répétées librement : <i>Mooooow</i>, <i>Groommmfff</i>…).</p>
<table><tr><th>Meuglement</th><th>En clair</th><th>Code</th><th>Sur le pré</th><th>Effet</th></tr>${opRows()}
<tr><td class="moo">Foin</td><td><code>DATA n…</code></td><td>—</td><td></td><td>Pas une instruction : pose directement des nombres sur le ruban.</td></tr>
</table>

<div class="cols">
<div>
<h3>Les nombres meuglés</h3>
<p>La <b>première lettre</b> donne le sens : <b>M</b> majuscule = vers l'avant (positif), <b>m</b> minuscule = vers
l'arrière (négatif). Ensuite chaque <b>m</b> vaut 100, chaque <b>e</b> vaut 10 et chaque <b>u</b> vaut 1, dans cet ordre.</p>
<table>
<tr><td class="moo">Mu</td><td>+1</td><td class="moo">Meeeuuuu</td><td>+34</td></tr>
<tr><td class="moo">Muuuuu</td><td>+5</td><td class="moo">mmmmeuuu</td><td>−313</td></tr>
<tr><td class="moo">Meu</td><td>+11</td><td class="moo">Mmmmeeeeee</td><td>+360</td></tr>
<tr><td class="moo">mu</td><td>−1</td><td class="moo">M</td><td>0</td></tr>
</table>
<p>En clair, on écrit simplement les nombres : <code>34</code>, <code>-313</code>.</p>

<h3>Les quatre estomacs</h3>
<p>Une vache a quatre estomacs, qui lui servent de registres (chaque veau reçoit une copie de ceux de sa mère) :</p>
<table>
<tr><th>Meuglement</th><th>En clair</th><th>Nom</th></tr>
<tr><td class="moo">Ro</td><td><code>R1</code></td><td>la Panse</td></tr>
<tr><td class="moo">Roo</td><td><code>R2</code></td><td>le Bonnet</td></tr>
<tr><td class="moo">Rooo</td><td><code>R3</code></td><td>le Feuillet</td></tr>
<tr><td class="moo">Roooo</td><td><code>R4</code></td><td>la Caillette</td></tr>
</table>
</div>
<div>
<h3>Les façons de désigner une case (adressage)</h3>
<table>
<tr><th>Meuglement</th><th>En clair</th><th>Signification</th></tr>
<tr><td class="moo">Meee</td><td><code>30</code></td><td><b>Relatif</b> : la case 30 plus loin que l'instruction en cours.</td></tr>
<tr><td class="moo">Meee!</td><td><code>#30</code></td><td><b>Immédiat</b> : la valeur 30 elle-même (on meugle fort !).</td></tr>
<tr><td class="moo">Meee*</td><td><code>*30</code></td><td><b>Absolu</b> : la case n°30 du ruban.</td></tr>
<tr><td class="moo">@Meee</td><td><code>@30</code></td><td><b>Indirect</b> : on lit le nombre rangé 30 cases plus loin, et on va encore aussi loin à partir de là.</td></tr>
<tr><td class="moo">Ro</td><td><code>R1</code></td><td><b>Estomac</b> : la valeur rangée dans la panse.</td></tr>
<tr><td class="moo">@Ro</td><td><code>@R1</code></td><td><b>Par l'estomac</b> : la case dont l'adresse absolue est dans la panse.</td></tr>
<tr><td class="moo">Prrt!</td><td><code>#BOUSE</code></td><td>Le code d'une instruction comme valeur immédiate (Prrt! = 1, Miam! = 2, Moow! = 11…).</td></tr>
<tr><td><code>boucle</code></td><td><code>boucle</code></td><td>Une <b>étiquette</b> : la distance relative jusqu'à la ligne <code>boucle:</code>.</td></tr>
</table>
<p>Pour un saut, un estomac (<code>Moow Ro</code>) désigne l'adresse absolue qu'il contient.
L'étiquette <code>debut:</code> (si elle existe) indique où la vache commence. Tout ce qui suit un <code>;</code> est un commentaire.</p>
</div>
</div>

<h3>Un premier programme : le lanceur de bouses</h3>
<pre>
debut:   Ouh       fin Roo           ; Roo ← l'adresse de la fin de mon programme
boucle:  Meuh?     Mmmmeeeeee! Ro    ; Ro  ← un nombre au hasard entre 0 et 359
         Gromf     Roo Ro            ; Ro  ← Ro + Roo  (je vise après moi)
         Meuh      Prrt! @Ro         ; une bouse dans la case visée !
         Moow      boucle            ; et on recommence
fin:
</pre>
<p>La même chose en clair :</p>
<pre>
debut:   OU      fin, R2
boucle:  HASARD  #360, R1
         ADD     R2, R1
         MOV     #BOUSE, @R1
         SAUT    boucle
fin:
</pre>
<p>Ce programme occupe 14 cases sur le ruban : <code>3019 14 1 3110 360 0 3305 1 0 5103 1 0 11 -9</code> — regarde l'onglet <b>Étable</b> pour voir la
traduction en entiers. Les programmes les plus redoutables tiennent souvent en quelques meuglements…</p>

<h3>Le codage des entiers (pour les curieux)</h3>
<p>La case de code d'une instruction vaut <code>op + 100 × modeA + 1000 × modeB + 10000 × modeC</code>, avec les modes
0 = relatif, 1 = immédiat, 2 = absolu, 3 = estomac, 4 = indirect, 5 = par l'estomac. Les cases suivantes contiennent
les opérandes bruts. Par exemple <code>MOV #BOUSE, @R1</code> s'écrit <code>3 + 100×1 + 1000×5 = 5103</code>, puis <code>1</code>, puis <code>0</code>.
Comme tout est nombre, une vache peut lire, calculer et réécrire du code — le sien ou celui des autres !</p>
`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
