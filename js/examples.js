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
      explain: "La stratégie la plus simple de toutes : le « bombardier ». La vache tire une distance au hasard (Meuh?), l'ajoute à l'adresse de la fin de son propre programme (obtenue avec Ouh) pour ne jamais se viser elle-même, puis écrit une bouse à cet endroit (Meuh Prrt! @Ro). Une vache adverse qui marche un jour sur une de ces bouses est embourbée. Redoutable contre les programmes longs et immobiles, impuissante contre ceux qui bougent sans arrêt.",
      source: "; BOUZE LAND — Lance des bouses au hasard dans tout le pré.\ndebut:   Ouh       fin Roo          ; Roo = l'adresse juste après mon programme\nboucle:  Meuh?     Mmmmeeeeee! Ro   ; Ro = une distance au hasard\n         Gromf     Roo Ro           ; comptée depuis ma fin : je ne me vise jamais\n         Meuh      Prrt! @Ro        ; Prrt ! une bouse là-bas\n         Moow      boucle           ; et on recommence, sans fin\nfin:",
    },
    {
      id: "jumping-jack-flash",
      name: "Jumping Jack Flash",
      color: "#2c6fbb",
      level: "facile",
      short: "Se recopie ailleurs et se téléporte sans cesse.",
      explain: "Une vache insaisissable : elle choisit une destination au hasard (au moins 50 cases plus loin), y recopie ses 18 cases d'un seul coup grâce à Meuhmeuh (COPIE), puis saute sur sa copie avec Moow @Ro. L'ancienne copie reste derrière elle comme un leurre : les bombardiers perdent leur temps à la bousiller. Regarde bien : la vache fait de grands bonds à travers le pré !",
      source: "; JUMPING JACK FLASH — Se recopie ailleurs et se téléporte sans cesse.\ndebut:  Meuh?     Mmmm! Ro                ; Ro = un saut au hasard...\n        Gromf     Meeeee! Ro              ; ...d'au moins 50 cases\n        Ouh       debut Roo               ; Roo = où suis-je ?\n        Gromf     Roo Ro                  ; Ro = ma destination\n        Meuhmeuh  debut @Ro Meuuuuuuuu!   ; je me recopie là-bas (18 cases)\n        Moow      @Ro                     ; et hop ! téléportation",
    },
    {
      id: "burger-passion",
      name: "Burger is my Passion",
      color: "#e0a106",
      level: "moyen",
      short: "Renifle les burgers et file les manger.",
      explain: "Une gourmande. Elle renifle le ruban case par case à partir de la fin de son programme (Rumph @Roo Miam! : « est-ce un burger ? »). Quand elle en trouve un, elle prépare son retour : juste derrière le burger elle écrit une instruction de saut (Moow) dont la distance la ramène à la maison. Puis elle bondit sur le burger, le mange (+1 point) et le saut qu'elle a posé la ramène chez elle. Idéale en solo pour faire du score… mais très vulnérable aux bouses.",
      source: "; BURGER IS MY PASSION — Renifle les burgers et file les manger.\ndebut:    Ouh       debut Ro         ; Ro = ma maison\n          Ouh       fin Roo          ; Roo = je renifle après mon programme\n          Meuh      Mmmmeeee! Rooo   ; Rooo = je regarde 340 cases au plus\nrenifle:  Gromf     Mu! Roo\n          Rumph     @Roo Miam!       ; un burger ici ?\n          Moow      trouve           ; oui !\n          Moowwww   renifle Rooo     ; non : case suivante\n          Moow      debut            ; rien en vue : on recommence\ntrouve:   Meuh      Roo Rooo\n          Gromf     Mu! Rooo         ; Rooo = la case juste après le burger\n          Meuh      Moow! @Rooo      ; on y pose un SAUT...\n          Meuh      Ro Roooo\n          Groomf    Rooo Roooo       ; ...dont la distance ramène à la maison\n          Gromf     Mu! Rooo\n          Meuh      Roooo @Rooo\n          Moow      @Roo             ; on fonce manger le burger !\nfin:",
    },
    {
      id: "go-out-of-my-land",
      name: "Go Out of My Land",
      color: "#3c8d40",
      level: "moyen",
      short: "Surveille ses alentours et bousille les intrus.",
      explain: "La propriétaire jalouse. Elle fait sans arrêt le tour de son terrain : 12 cases devant et 12 cases derrière son programme. Si une case n'est plus de l'herbe (Ruumph @Ro Hmm! : « ce n'est pas de l'herbe ? »), c'est qu'un intrus s'est installé : elle y dépose une bouse. Parfait contre les vaches qui marchent droit devant elles comme la Transhumance, beaucoup moins contre les bombardiers qui tirent de loin.",
      source: "; GO OUT OF MY LAND — Surveille ses alentours et bousille les intrus.\ndebut:  Ouh       fin Ro       ; Ro = la zone devant moi\n        Ouh       debut Roo\n        Groomf    Meuu! Roo    ; Roo = la zone derrière moi (12 cases)\n        Meuh      Meuu! Rooo   ; Rooo = 12 cases de chaque côté\ngarde:  Ruumph    @Ro Hmm!     ; quelque chose devant ?\n        Meuh      Prrt! @Ro    ; dehors ! une bouse dessus\n        Ruumph    @Roo Hmm!    ; quelque chose derrière ?\n        Meuh      Prrt! @Roo   ; dehors aussi !\n        Gromf     Mu! Ro\n        Gromf     Mu! Roo\n        Moowwww   garde Rooo   ; on fait le tour du propriétaire\n        Moow      debut        ; et on recommence la ronde\nfin:",
    },
    {
      id: "transhumance",
      name: "Transhumance",
      color: "#7d3cb5",
      level: "facile",
      short: "Le plus petit programme du monde : il marche.",
      explain: "Une seule instruction ! Meuhmeuh M Muuuu Muuuu! signifie : « copie 4 cases (Muuuu!) depuis ici (M = 0) vers 4 cases plus loin (Muuuu) ». La vache exécute la copie, avance de 4 cases… et tombe sur la copie qu'elle vient de faire, qu'elle exécute à son tour. Elle marche ainsi pour toujours en laissant une traînée derrière elle. Très difficile à tuer : il faut tomber pile sur la case où elle se trouve.",
      source: "; TRANSHUMANCE — Le plus petit programme du monde : il marche.\ndebut:  Meuhmeuh  M Muuuu Muuuu!   ; je me recopie 4 cases plus loin... et j'y marche",
    },
    {
      id: "grande-famille",
      name: "La Grande Famille",
      color: "#c0392b",
      level: "avancé",
      short: "Une maman bombardière et son veau voyageur.",
      explain: "Démonstration du vêlage (Veuh). La vache met bas un veau qui part en transhumance, puis elle se met à bombarder au hasard comme Bouze Land. Le troupeau joue à tour de rôle : à chaque tour du joueur, c'est une tête différente qui avance. Pour éliminer ce joueur, il faut embourber la mère ET le veau.",
      source: "; LA GRANDE FAMILLE — Une maman bombardière et son veau voyageur.\ndebut:   Veuh      imp              ; Veuh ! un veau naît et part en transhumance\n         Ouh       fin Roo\nboucle:  Meuh?     Mmmm! Ro         ; maman lance des bouses\n         Gromf     Roo Ro\n         Meuh      Prrt! @Ro\n         Moow      boucle\nimp:     Meuhmeuh  M Muuuu Muuuu!   ; le veau marche droit devant lui\nfin:",
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
