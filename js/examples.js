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
      lang: "moo",
      short: "Lance des bouses au hasard dans tout le pré.",
      explain: "La stratégie la plus simple de toutes : le « bombardier ». La vache range dans Heeu la distance jusqu'à la fin de son programme (m Hooo Heeu), tire un nombre au hasard dans Heu (m eeeuuuuu? Heu), le multiplie par 10 (Mmm e Heu), additionne les deux (Mm Heeu Heu) et lâche une bouse à cette adresse (m Prout aHeu). Comme elle vise toujours après sa propre fin, elle ne se touche jamais. Redoutable contre les programmes longs et immobiles, impuissante contre ceux qui bougent sans arrêt.",
      source: "; BOUZE LAND — Lance des bouses au hasard dans tout le pré.\nHo    m     Hooo Heeu       ; Heeu = la distance jusqu'à ma fin\nHoo   m     eeeuuuuu? Heu   ; Heu = un nombre au hasard (0 à 34)...\n      Mmm   e Heu           ; ...fois 10 : jusqu'à 340 cases plus loin\n      Mm    Heeu Heu        ; compté après ma fin : je ne me vise jamais\n      m     Prout aHeu      ; Prout ! une bouse là-bas\n      mmmm  Hoo             ; et on recommence, sans fin\nHooo",
    },
    {
      id: "jumping-jack-flash",
      name: "Jumping Jack Flash",
      color: "#2c6fbb",
      level: "facile",
      lang: "moo",
      short: "Se recopie ailleurs et se téléporte sans cesse.",
      explain: "Une vache insaisissable. Elle commence par s'installer (MM : sa maison devient la case où elle se trouve). Elle tire une destination au hasard au moins 50 cases plus loin, y recopie tout son programme d'un coup (M Ho aHeu Hoo : « copie depuis Ho, vers aHeu, autant de cases que la distance jusqu'à Hoo »), puis saute sur sa copie (mmmm aHeu). La copie recommence par MM : la vache s'installe dans sa nouvelle maison. L'ancienne copie reste derrière comme un leurre pour les bombardiers.",
      source: "; JUMPING JACK FLASH — Se recopie ailleurs et se téléporte sans cesse.\nHo   MM                  ; je m'installe ici : ma maison, c'est ici\n     m     eee? Heu      ; Heu = un saut au hasard (0 à 29)...\n     Mmm   e Heu         ; ...fois 10...\n     Mm    eeeee Heu     ; ...plus 50 : entre 50 et 340 cases\n     M     Ho aHeu Hoo   ; je recopie tout mon programme là-bas\n     mmmm  aHeu          ; et hop ! téléportation\nHoo",
    },
    {
      id: "burger-passion",
      name: "Burger is my Passion",
      color: "#e0a106",
      level: "moyen",
      lang: "moo",
      short: "Fait le tour du pré et mange tous les burgers.",
      explain: "Une gourmande méthodique. Elle fait le tour complet du pré à reculons (Heu part de 400 et descend jusqu'à 0) avec seulement deux instructions par case : « est-ce un burger ? » (mmmmm aHeu Heeeeu) puis « case précédente » (MMMm Hooo Heu). Quand elle en trouve un, elle recopie juste derrière lui le saut de la ligne Hoooooo (mmmm Hoooo : « reprends la recherche »), bondit sur le burger et le mange (+1 point). Le saut qu'elle vient de poser la ramène exactement là où elle s'était arrêtée : elle ne perd jamais de temps à recommencer depuis le début. Astuce : elle range 2, la valeur d'un burger, dans Heeeeu en faisant 1 + 1, et n'utilise pas l'estomac Heeeu (qui s'écrit 2 sur le ruban). Aucune case de son code ne vaut donc 2 : sinon, en passant sur elle-même, elle se prendrait pour un burger ! Imbattable en solo… mais très vulnérable aux bouses.",
      source: "; BURGER IS MY PASSION — Fait le tour du pré et mange tous les burgers.\nHo        m     u Heeeeu\n          Mm    u Heeeeu               ; Heeeeu = 2, la valeur d'un burger (sans écrire de 2 dans mon code)\nHoo       m     eeee Heu\n          Mmm   e Heu                  ; Heu = 400 : je fais tout le tour du pré, à reculons\nHooo      mmmmm aHeu Heeeeu            ; un burger ici ?\n          mmmm  Hooooo                 ; oui !\nHoooo     MMMm  Hooo Heu               ; non : case précédente\n          mmmm  Hoo                    ; tour fini : on recommence\nHooooo    m     Heu Heeu\n          Mm    u Heeu                 ; Heeu = la case juste après le burger\n          M     Hoooooo aHeeu Heeeeu   ; on y pose « reprends la recherche »\n          mmmm  aHeu                   ; et on fonce manger le burger !\nHoooooo   mmmm  Hoooo                  ; (modèle à recopier, jamais exécuté ici)\nHooooooo",
    },
    {
      id: "go-out-of-my-land",
      name: "Go Out of My Land",
      color: "#3c8d40",
      level: "moyen",
      lang: "moo",
      short: "Surveille ses alentours et bousille les intrus.",
      explain: "La propriétaire jalouse. Elle fait sans arrêt le tour de son terrain : 12 cases devant et 12 cases derrière son programme (greuu = −12 : le grognement « gr » rend le nombre négatif). Si une case n'est plus de l'herbe (Mmmmm aHeu Hmm : « est-ce différent de l'herbe ? »), c'est qu'un intrus s'est installé : elle y dépose une bouse. Parfait contre les vaches qui marchent droit devant elles, beaucoup moins contre les bombardiers qui tirent de loin.",
      source: "; GO OUT OF MY LAND — Surveille ses alentours et bousille les intrus.\nHo    m     Hooo Heu      ; Heu = la zone devant moi\n      m     greuu Heeu    ; Heeu = la zone derrière moi (12 cases)\n      m     euu Heeeu     ; Heeeu = 12 cases de chaque côté\nHoo   Mmmmm aHeu Hmm      ; quelque chose devant ?\n      m     Prout aHeu    ; dehors ! une bouse dessus\n      Mmmmm aHeeu Hmm     ; quelque chose derrière ?\n      m     Prout aHeeu   ; dehors aussi !\n      Mm    u Heu\n      Mm    u Heeu\n      MMMm  Hoo Heeeu     ; on fait le tour du propriétaire\n      mmmm  Ho            ; et on recommence la ronde\nHooo",
    },
    {
      id: "transhumance",
      name: "Transhumance",
      color: "#7d3cb5",
      level: "facile",
      lang: "moo",
      short: "Le plus petit programme du monde : il marche.",
      explain: "Deux instructions ! MM : la vache s'installe sur la case où elle est. M Hmm uuuuu uuuuu : elle copie 5 cases depuis sa maison (Hmm = 0) vers 5 cases plus loin. Puis elle avance… et tombe sur la copie qu'elle vient de faire, qui recommence par MM : elle s'installe un peu plus loin et recommence. Elle marche ainsi pour toujours en laissant une traînée derrière elle. Très difficile à tuer : il faut tomber pile sur la case où elle se trouve.",
      source: "; TRANSHUMANCE — Le plus petit programme du monde : il marche.\nHo  MM                      ; je m'installe ici...\n    M     Hmm uuuuu uuuuu   ; ...je me recopie 5 cases plus loin, et j'y marche",
    },
    {
      id: "grande-famille",
      name: "La Grande Famille",
      color: "#c0392b",
      level: "avancé",
      lang: "moo",
      short: "Une maman bombardière et son veau voyageur.",
      explain: "Démonstration du vêlage (mM). La vache met bas un veau sur la ligne Hooo, qui s'installe (MM) et part en transhumance, pendant que sa mère bombarde au hasard comme Bouze Land. Le troupeau joue à tour de rôle : à chaque tour du joueur, c'est une tête différente qui avance. Pour éliminer ce joueur, il faut embourber la mère ET le veau.",
      source: "; LA GRANDE FAMILLE — Une maman bombardière et son veau voyageur.\nHo     mM    Hooo              ; un veau naît et part en transhumance\nHoo    m     eee? Heu          ; maman lance des bouses\n       Mmm   e Heu\n       Mm    Hoooo Heu\n       m     Prout aHeu\n       mmmm  Hoo\nHooo   MM                      ; le veau s'installe...\n       M     Hmm uuuuu uuuuu   ; ...et marche droit devant lui\nHoooo",
    },
    {
      id: "tapis-de-bouses",
      name: "Le Tapis de Bouses",
      color: "#5d4037",
      level: "hardcore",
      lang: "meuh",
      short: "Huit paires de Meuh pour couvrir le pré de bouses.",
      explain: "Le Meuh! en action. « Meuh. Meuh. » ajoute 1 à la case sous le museau : de l'herbe (0) devient une bouse (1). « Meuh. Meuh! » l'avale : la panse contient maintenant une bouse. Puis vient la boucle, entre « Meuh! Meuh? » et « Meuh? Meuh! » : le museau avance de 3 cases (trois « Meuh. Meuh? ») et recrache la bouse (« Meuh! Meuh. »). La case sous le museau vient de recevoir une bouse : ce n'est pas de l'herbe, donc la boucle recommence, sans fin. Elle pose une bouse toutes les 5 instructions, en tapis bien serré. Mais c'est une kamikaze : après un tour de pré, son museau revient sur son propre programme… et elle finit par s'embourber elle-même.",
      source: "; LE TAPIS DE BOUSES — Huit paires de Meuh pour couvrir le pré de bouses.\nMeuh. Meuh.        ; la case sous mon museau : herbe + 1 = une bouse\nMeuh. Meuh!        ; je l'avale : ma panse contient une bouse\nMeuh! Meuh?        ; tant que la case sous mon museau n'est pas de l'herbe…\n  Meuh. Meuh?      ;   mon museau avance…\n  Meuh. Meuh?      ;   …avance…\n  Meuh. Meuh?      ;   …avance (3 cases)\n  Meuh! Meuh.      ;   et je recrache une bouse\nMeuh? Meuh!        ; …je recommence (la bouse que je viens de cracher, ce n'est pas de l'herbe)\n",
    },
    {
      id: "ruminante",
      name: "La Ruminante",
      color: "#6a8f3a",
      level: "hardcore",
      lang: "meuh",
      short: "Fait le tour du pré du bout du museau et avale les burgers.",
      explain: "Une gourmande en Meuh! pur. Elle ne bouge pas : c'est son museau qui fait le tour du pré, et « Meuh. Meuh! » avale ce qu'il touche. Un burger du fermier avalé, c'est +1 point. Pour que la boucle ne s'arrête jamais, la case sous le museau ne doit pas être de l'herbe au moment du « Meuh? Meuh! » : elle la marque avec « Meuh. Meuh. » juste avant, et efface la marque avec « Meuh! Meuh! » juste après. Astuce : le museau avance de 2 cases par tour de boucle et le programme a une longueur impaire (9 cases). Les marques tombent donc toujours sur des cases impaires de son propre code, jamais sur la fin de boucle ni sur l'effacement, qui sont sur des cases paires. Sinon, en passant sur elle-même, elle se déréglerait !",
      source: "; LA RUMINANTE — Fait le tour du pré du bout du museau et avale les burgers.\nMeuh. Meuh.        ; je marque la case sous mon museau, pour entrer dans la boucle\nMeuh! Meuh?        ; une boucle sans fin :\n  Meuh! Meuh!      ;   j'efface la marque\n  Meuh. Meuh?      ;   case suivante…\n  Meuh. Meuh!      ;   …je l'avale (un burger ? miam !)\n  Meuh. Meuh?      ;   et la suivante…\n  Meuh. Meuh!      ;   …je l'avale aussi\n  Meuh. Meuh.      ;   je marque la case, pour que la boucle continue\nMeuh? Meuh!\n",
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
