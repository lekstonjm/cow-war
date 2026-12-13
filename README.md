# 🐄 Cow War — La Bataille du Pré

Un pastiche de **Core War** avec la peau champêtre de **Cow War** : des programmes s'affrontent
sur un **ruban d'herbe circulaire**, chacun conduit par une **vache** qui est sa tête d'exécution.
Les vaches broutent le ruban, sautent, lisent, écrivent, calculent, recopient des morceaux de ruban…
et lancent des **bouses** pour embourber les vaches adverses. Le langage machine s'écrit en **meuglements**.

> 🐄 En hommage à **Alan Turing**, dont la machine à ruban fait brouter nos vaches, et à tous les développeurs
> de logiciels qui sont chers à mon cœur.

```
Ho    m     Hooo Heeu         ; Heeu = la distance jusqu'à ma fin
Hoo   m     eeeuuuuu? Heu     ; Heu  = un nombre au hasard (0 à 34)
      Mmm   e Heu             ; Heu  = Heu × 10
      Mm    Heeu Heu          ; Heu  = Heu + Heeu : je vise après ma fin
      m     Prout aHeu        ; Prout ! une bouse là-bas
      mmmm  Hoo               ; et on recommence
Hooo
```

## Jouer

Aucun outil de build : c'est une page aeb statique.

```sh
python3 -m http.server 8000     # puis ouvrir http://localhost:8000
```

(Ouvrir `index.html` directement fonctionne aussi, sauf la caméra pour scanner les QR codes,
qui exige `https` ou `localhost`.)

- **Le Pré** : l'enclos. Ajoute des vaches, lâche-les, règle la vitesse, survole une case avec la loupe.
  Espace = lancer/pause, → = une instruction.
  Téléphone tourné en paysage (ou bouton « ⛶ Plein pré ») : il ne reste que le pré, le menu ☰ lance et met en pause.
- **L'Étable** : l'éditeur. Écris en meuglements ou en clair, traduis dans un sens ou dans l'autre,
  écoute ton programme, vois les entiers qui seront posés sur le ruban, affiche ton **QR code**.
- **Le Grimoire**, en bas de l'étable (mode débutant) : neuf programmes expliqués — *Bouze Land*, *Jumping Jack Flash*,
  *Burger is my Passion*, *Go Out of My Land*, *Transhumance*, *La Grande Famille*, et trois en Meuh! :
  *Le Tapis de Bouses*, *La Ruminante* et *Jumping Jack Flash (Meuh!)*.
- **Le Manuel** : toutes les règles et toutes les instructions, avec un *Hello world* qui s'écrit en lettres tondues
  dans l'herbe : les entiers 32 à 90 (l'ASCII des majuscules, des chiffres et de la ponctuation) ne sont jamais des
  instructions, et quand une vache les pose un à un, le pré les affiche comme des lettres.
- **Mode débutant / expert** (bouton 🎓 en haut) : en débutant, le grimoire et les exemples sont proposés ; en expert,
  ils disparaissent et il faut tout écrire soi-même.

### Solo et multi

- **Solo** : une seule vache dans le pré ; il faut manger un maximum de burgers sans s'embourber.
- **Multi** (jusqu'à 8) : chaque joueur écrit son programme sur son téléphone et affiche son QR code ;
  l'organisateur le scanne (caméra, photo du QR, ou code texte collé). À chaque tour, chaque vache
  exécute **une** instruction, chacune son tour. La dernière vache debout gagne ; au bout de 6000
  tours, c'est la survivante qui a mangé le plus de burgers.

## La machine

- Ruban circulaire de 400 cases, chaque case contient un entier.
- Une instruction = une case d'action `op + 100·modeA + 1000·modeB + 10000·modeC`, suivie de ses opérandes.
- Chaque vache a une **maison** (au départ le début de son programme) : toutes ses adresses sont comptées depuis
  sa maison. `MM` l'installe ailleurs.
- Quatre registres : les quatre estomacs (Panse `Heu`, Bonnet `Heeu`, Feuillet `Heeeu`, Caillette `Heeeeu`).
- Entier incompréhensible → la vache avance. **Bouse** (`Prout`, 1) → elle est éliminée. **Burger** (`Miam`, 2) → +1 point
  s'il a été semé par le fermier (ceux écrits par les vaches sont en plastique).

## Le langage meuglé

**Les actions** sont des `m` : le nombre de lettres et la casse de chacune choisissent l'action.

| Meuglement | Clair | Effet |
|---|---|---|
| `m A B` / `M A B C` | `MOV` / `COPIE` | B ← A / copie C cases de A vers B |
| `Mm` / `mm` | `ADD` / `SUB` | B ← B + A / B ← B − A |
| `Mmm` / `mmm` / `mmM` | `MUL` / `DIV` / `MOD` | multiplier / quotient / reste |
| `mM A` / `MM` | `VEAU` / `INSTALLE` | mettre bas un veau en A / s'installer ici |
| `mmmm A` | `SAUT` | sauter en A |
| `Mmmm` / `MMmm` / `MMMm` | `SAUTZ` / `SAUTNZ` / `DECSAUT` | sauter si zéro / si non zéro / décrémenter et sauter si non zéro |
| `mmmmm` / `Mmmmm` / `MMmmm` | `SIEGAL` / `SIDIFF` / `SIINF` | exécuter la suite seulement si A = B / A ≠ B / A < B |
| `Hmm` / `Prout` / `Miam` | `HERBE` / `BOUSE` / `BURGER` | rien / embourbée ! / +1 point |
| `Foin n…` | `DATA` | nombres bruts |

**Les valeurs** : `e` = 10, `u` = 1 (`eeeuuuuu` = 35, `eu` = 11) ; `gr` devant rend le
nombre négatif (`greuu` = −12) ; `Hmm` = 0 ; `?` derrière une valeur la tire au hasard (`eeeuuuuu?`),
un `?` tout seul tire n'importe où sur le ruban (0 à 399). Pas de centaines : on multiplie, ou on écrit en chiffres.

**Les étiquettes** : `Ho`, `Hoo`, `Hooo`… en début de ligne ; ailleurs elles valent leur distance depuis le début du programme.

**Les adresses** : `a` (« à », en avant) ou `A` (en arrière) devant une valeur, une étiquette ou un estomac, comptées depuis
la maison : `aHeu`, `Aee`, `aeee?`, `a?`, `aHooo`. En clair : `[R1]`, `[-20]`, `[30?]`, `[?]`, `[fin]`.

Tout peut se coller quand ce n'est pas ambigu : `Hoo m Prout aHeu` s'écrit aussi `HoomProutaHeu`.
Le `h` est un silence qui sépare deux mots collés : `eehuuu` = 20 puis 3. Un estomac s'arrête à son premier `u` : `Heeuuu` = `Heeu` puis 2.

### Le Meuh!, pour les puristes (mode hardcore, caché)

Le Meuh! est un pré secret : il n'apparaît (langue de l'étable, exemples, chapitre du manuel) qu'une fois débloqué,
en appelant sa vache « Meuh! » dans l'étable. Le manuel en glisse un indice.

Une deuxième langue, à la façon d'*Ook!* (le cousin de *brainfuck*) : on n'y dit que `Meuh.`, `Meuh?` et `Meuh!`,
par paires. Chaque vache a un **museau** qui flaire une case du ruban (au départ, juste après son programme).

| Meuh! | Ook! / brainfuck | En clair | Effet |
|---|---|---|---|
| `Meuh. Meuh?` / `Meuh? Meuh.` | `>` / `<` | `AVANCE` / `RECULE` | le museau avance / recule d'une case |
| `Meuh. Meuh.` / `Meuh! Meuh!` | `+` / `-` | `PLUS` / `MOINS` | ajouter / retirer 1 à la case sous le museau |
| `Meuh! Meuh?` / `Meuh? Meuh!` | `[` / `]` | `TANTQUE` / `REFAIS` | boucle, tant que la case sous le museau n'est pas de l'herbe |
| `Meuh. Meuh!` / `Meuh! Meuh.` | `,` / `.` | `AVALE` / `CRACHE` | avaler la case dans la panse (un burger est mangé) / la recracher |
| `Meuh? Meuh?` | — | `NEZ` | sauter sur sa truffe : la vache recopie tout son programme à partir du museau et y recommence depuis le début |

Les répétitions et la casse ne comptent pas (`MEUUUH!`), et `Ook.` est accepté aussi. Le Meuh! se code avec les mêmes
entiers que le meuglement : les deux sortes de vaches s'affrontent sur le même pré.

Tous les sons (meuglements, *prrt*, *miam*, *mooow* des sauts) sont synthétisés en Aeb Audio.

## Code

| Fichier | Rôle |
|---|---|
| `js/vm.js` | la machine : ruban, vaches, instructions, tours de jeu |
| `js/asm.js` | l'assembleur meuglant, la traduction clair ⇄ meuglement, le format des QR codes |
| `js/examples.js` | le grimoire (généré par `node tools/gen-examples.js` depuis les sources en clair de `examples/`) |
| `js/render.js` | le pré en canvas (ruban en serpentin, vaches, sauts, bulles) |
| `js/audio.js` | la chorale (synthèse des meuglements) |
| `js/manual.js` | le manuel |
| `js/app.js` | l'interface |
| `vendor/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) et [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0) |

Tests : `node tests/run.js`.

## En ligne

Chaque push sur `main` lance les tests puis publie le jeu sur GitHub Pages
(workflow `.github/workflows/pages.yml`) : https://lekstonjm.github.io/cow-war/
Sur GitHub Pages (https), la caméra fonctionne pour scanner les QR codes des joueurs.
