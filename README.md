# 🐄 Cow War — La Bataille du Pré

Un pastiche de **Core War** avec la peau champêtre de **Cow War** : des programmes s'affrontent
sur un **ruban d'herbe circulaire**, chacun conduit par une **vache** qui est sa tête d'exécution.
Les vaches broutent le ruban, sautent, lisent, écrivent, calculent, recopient des morceaux de ruban…
et lancent des **bouses** pour embourber les vaches adverses. Le langage machine s'écrit en **meuglements**.

```
debut:   Ouh       fin Roo           ; Roo = l'adresse juste après mon programme
boucle:  Meuh?     Mmmmeeeeee! Ro    ; Ro  = un nombre au hasard (0..359)
         Gromf     Roo Ro            ; compté depuis ma fin : je ne me vise jamais
         Meuh      Prrt! @Ro         ; Prrt ! une bouse là-bas
         Moow      boucle            ; et on recommence
fin:
```

## Jouer

Aucun outil de build : c'est une page web statique.

```sh
python3 -m http.server 8000     # puis ouvrir http://localhost:8000
```

(Ouvrir `index.html` directement fonctionne aussi, sauf la caméra pour scanner les QR codes,
qui exige `https` ou `localhost`.)

- **Le Pré** : l'enclos. Ajoute des vaches, lâche-les, règle la vitesse, survole une case avec la loupe.
  Espace = lancer/pause, → = une instruction.
- **L'Étable** : l'éditeur. Écris en meuglements ou en clair, traduis dans un sens ou dans l'autre,
  écoute ton programme, vois les entiers qui seront posés sur le ruban, affiche ton **QR code**.
- **Le Grimoire** (mode facile) : six programmes expliqués — *Bouze Land*, *Jumping Jack Flash*,
  *Burger is my Passion*, *Go Out of My Land*, *Transhumance*, *La Grande Famille*.
- **Le Manuel** : toutes les règles et toutes les instructions.

### Solo et multi

- **Solo** : une seule vache dans le pré ; il faut manger un maximum de burgers sans s'embourber.
- **Multi** (jusqu'à 8) : chaque joueur écrit son programme sur son téléphone et affiche son QR code ;
  l'organisateur le scanne (caméra, photo du QR, ou code texte collé). À chaque tour, chaque vache
  exécute **une** instruction, chacune son tour. La dernière vache debout gagne ; au bout de 6000
  tours, c'est la survivante qui a mangé le plus de burgers.

## La machine

- Ruban circulaire de 400 cases, chaque case contient un entier.
- Une instruction = une case de code `op + 100·modeA + 1000·modeB + 10000·modeC`, suivie de ses opérandes.
- Modes : relatif, immédiat (`#` / `!`), absolu (`*`), indirect (`@`), estomac (registre), par l'estomac (`@Ro`).
- Quatre registres : les quatre estomacs (Panse `Ro`, Bonnet `Roo`, Feuillet `Rooo`, Caillette `Roooo`).
- Entier incompréhensible → la vache avance. **Bouse** (1) → elle est éliminée. **Burger** (2) → +1 point
  s'il a été semé par le fermier (ceux écrits par les vaches sont en plastique).

| Meuglement | Clair | Effet |
|---|---|---|
| `Hmm` | `HERBE` | rien, on avance |
| `Prrt` | `BOUSE` | embourbée ! |
| `Miam` | `BURGER` | +1 point |
| `Meuh A B` | `MOV` | B ← A |
| `Meuhmeuh A B C` | `COPIE` | copie C cases de A vers B |
| `Gromf` … `Grooooomf` | `ADD SUB MUL DIV MOD` | arithmétique (le nombre de *o* choisit l'opération) |
| `Meuh? A B` | `HASARD` | B ← hasard(A) |
| `Moow` … `Moowwww` | `SAUT SAUTZ SAUTNZ DECSAUT` | sauts (le nombre de *w* choisit la condition) |
| `Rumph` … `Ruuumph` | `SIEGAL SIDIFF SIINF` | exécute la suite seulement si A = B, A ≠ B, A < B |
| `Veuh A` | `VEAU` | met bas un veau (nouvelle tête) en A |
| `Ouh A B` | `OU` | B ← adresse absolue de A |
| `Foin n…` | `DATA` | nombres bruts |

**Nombres meuglés** : `M` = positif, `m` = négatif, puis chaque `m` vaut 100, chaque `e` 10, chaque `u` 1 :
`Meeeuuuu` = 34, `mmmmeuuu` = −313, `M` = 0.

Tous les sons (meuglements, *prrt*, *miam*, *mooow* des sauts) sont synthétisés en Web Audio.

## Code

| Fichier | Rôle |
|---|---|
| `js/vm.js` | la machine : ruban, vaches, instructions, tours de jeu |
| `js/asm.js` | l'assembleur meuglant, la traduction clair ⇄ meuglement, le format des QR codes |
| `js/examples.js` | le grimoire |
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
