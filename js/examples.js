/*
 * COW WAR — le grimoire du fermier : programmes d'exemple (mode facile).
 * Fichier généré à partir des versions en clair, puis traduit en meuglements.
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};
  CW.EXAMPLES = [
    {
      id: "bouze-land",
      name: "Bouze Land",
      color: "#8e5a2b",
      level: "facile",
      short: "Lance des bouses au hasard dans tout le pré.",
      explain: "La stratégie la plus simple de toutes : le « bombardier ». La vache range dans Huu la distance jusqu'à la fin de son programme (m Ooo Huu), tire un nombre au hasard dans Hu (m eeeuuuuu? Hu), le multiplie par 10 (Mmm e Hu), additionne les deux (Mm Huu Hu) et lâche une bouse à cette adresse (m Prout wHu). Comme elle vise toujours après sa propre fin, elle ne se touche jamais. Redoutable contre les programmes longs et immobiles, impuissante contre ceux qui bougent sans arrêt.",
      source: "; BOUZE LAND — Lance des bouses au hasard dans tout le pré.\nO    m     Ooo Huu        ; Huu = la distance jusqu'à ma fin\nOo   m     eeeuuuuu? Hu   ; Hu = un nombre au hasard (0 à 34)...\n     Mmm   e Hu           ; ...fois 10 : jusqu'à 340 cases plus loin\n     Mm    Huu Hu         ; compté après ma fin : je ne me vise jamais\n     m     Prout wHu      ; Prout ! une bouse là-bas\n     mmmm  Oo             ; et on recommence, sans fin\nOoo",
    },
    {
      id: "jumping-jack-flash",
      name: "Jumping Jack Flash",
      color: "#2c6fbb",
      level: "facile",
      short: "Se recopie ailleurs et se téléporte sans cesse.",
      explain: "Une vache insaisissable. Elle commence par s'installer (MM : sa maison devient la case où elle se trouve). Elle tire une destination au hasard au moins 50 cases plus loin, y recopie tout son programme d'un coup (M O wHu Oo : « copie depuis O, vers wHu, autant de cases que la distance jusqu'à Oo »), puis saute sur sa copie (mmmm wHu). La copie recommence par MM : la vache s'installe dans sa nouvelle maison. L'ancienne copie reste derrière comme un leurre pour les bombardiers.",
      source: "; JUMPING JACK FLASH — Se recopie ailleurs et se téléporte sans cesse.\nO   MM               ; je m'installe ici : ma maison, c'est ici\n    m     eee? Hu    ; Hu = un saut au hasard (0 à 29)...\n    Mmm   e Hu       ; ...fois 10...\n    Mm    eeeee Hu   ; ...plus 50 : entre 50 et 340 cases\n    M     O wHu Oo   ; je recopie tout mon programme là-bas\n    mmmm  wHu        ; et hop ! téléportation\nOo",
    },
    {
      id: "burger-passion",
      name: "Burger is my Passion",
      color: "#e0a106",
      level: "moyen",
      short: "Renifle les burgers et file les manger.",
      explain: "Une gourmande. Elle renifle le ruban case par case après la fin de son programme (mmmmm wHuu Miam : « est-ce un burger ? »). Quand elle en trouve un, elle prépare son retour : elle recopie juste derrière le burger la ligne Oooo (mmmm O : « saute à la maison »). Puis elle bondit sur le burger, le mange (+1 point) et le saut qu'elle a posé la ramène chez elle. Comme les adresses sont comptées depuis sa maison, ce saut la ramène toujours au bon endroit. Idéale en solo… mais très vulnérable aux bouses.",
      source: "; BURGER IS MY PASSION — Renifle les burgers et file les manger.\nO      m     Ooooo Huu       ; Huu = je renifle à partir de ma fin\n       m     eeeuuuu Huuu    ; Huuu = 34...\n       Mmm   e Huuu          ; ...fois 10 : je regarde 340 cases au plus\nOo     Mm    u Huu\n       mmmmm wHuu Miam       ; un burger ici ?\n       mmmm  Ooo             ; oui !\n       MMMm  Oo Huuu         ; non : case suivante\n       mmmm  O               ; rien en vue : on recommence\nOoo    m     Huu Huuu\n       Mm    u Huuu          ; Huuu = la case juste après le burger\n       M     Oooo wHuuu uu   ; on y pose « retour à la maison »\n       mmmm  wHuu            ; et on fonce manger le burger !\nOooo   mmmm  O               ; (modèle à recopier, jamais exécuté ici)\nOoooo",
    },
    {
      id: "go-out-of-my-land",
      name: "Go Out of My Land",
      color: "#3c8d40",
      level: "moyen",
      short: "Surveille ses alentours et bousille les intrus.",
      explain: "La propriétaire jalouse. Elle fait sans arrêt le tour de son terrain : 12 cases devant et 12 cases derrière son programme (greuu = −12 : le grognement « gr » rend le nombre négatif). Si une case n'est plus de l'herbe (Mmmmm wHu Hmm : « est-ce différent de l'herbe ? »), c'est qu'un intrus s'est installé : elle y dépose une bouse. Parfait contre les vaches qui marchent droit devant elles, beaucoup moins contre les bombardiers qui tirent de loin.",
      source: "; GO OUT OF MY LAND — Surveille ses alentours et bousille les intrus.\nO    m     Ooo Hu       ; Hu = la zone devant moi\n     m     greuu Huu    ; Huu = la zone derrière moi (12 cases)\n     m     euu Huuu     ; Huuu = 12 cases de chaque côté\nOo   Mmmmm wHu Hmm      ; quelque chose devant ?\n     m     Prout wHu    ; dehors ! une bouse dessus\n     Mmmmm wHuu Hmm     ; quelque chose derrière ?\n     m     Prout wHuu   ; dehors aussi !\n     Mm    u Hu\n     Mm    u Huu\n     MMMm  Oo Huuu      ; on fait le tour du propriétaire\n     mmmm  O            ; et on recommence la ronde\nOoo",
    },
    {
      id: "transhumance",
      name: "Transhumance",
      color: "#7d3cb5",
      level: "facile",
      short: "Le plus petit programme du monde : il marche.",
      explain: "Deux instructions ! MM : la vache s'installe sur la case où elle est. M Hmm uuuuu uuuuu : elle copie 5 cases depuis sa maison (Hmm = 0) vers 5 cases plus loin. Puis elle avance… et tombe sur la copie qu'elle vient de faire, qui recommence par MM : elle s'installe un peu plus loin et recommence. Elle marche ainsi pour toujours en laissant une traînée derrière elle. Très difficile à tuer : il faut tomber pile sur la case où elle se trouve.",
      source: "; TRANSHUMANCE — Le plus petit programme du monde : il marche.\nO  MM                      ; je m'installe ici...\n   M     Hmm uuuuu uuuuu   ; ...je me recopie 5 cases plus loin, et j'y marche",
    },
    {
      id: "grande-famille",
      name: "La Grande Famille",
      color: "#c0392b",
      level: "avancé",
      short: "Une maman bombardière et son veau voyageur.",
      explain: "Démonstration du vêlage (mM). La vache met bas un veau sur la ligne Ooo, qui s'installe (MM) et part en transhumance, pendant que sa mère bombarde au hasard comme Bouze Land. Le troupeau joue à tour de rôle : à chaque tour du joueur, c'est une tête différente qui avance. Pour éliminer ce joueur, il faut embourber la mère ET le veau.",
      source: "; LA GRANDE FAMILLE — Une maman bombardière et son veau voyageur.\nO     mM    Ooo               ; un veau naît et part en transhumance\nOo    m     eee? Hu           ; maman lance des bouses\n      Mmm   e Hu\n      Mm    Oooo Hu\n      m     Prout wHu\n      mmmm  Oo\nOoo   MM                      ; le veau s'installe...\n      M     Hmm uuuuu uuuuu   ; ...et marche droit devant lui\nOooo",
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
