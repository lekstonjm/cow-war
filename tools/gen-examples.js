// Régénère js/examples.js à partir des sources en clair de examples/ : node tools/gen-examples.js
require(__dirname + '/../js/vm.js'); require(__dirname + '/../js/asm.js');
const fs=require('fs');
const meta = {
 bouze: {id:'bouze-land', name:'Bouze Land', color:'#8e5a2b', level:'facile', short:'Lance des bouses au hasard dans tout le pré.',
  explain:`La stratégie la plus simple de toutes : le « bombardier ». La vache range dans Heeu la distance jusqu'à la fin de son programme (m Hooo Heeu), tire un nombre au hasard dans Heu (m eeeuuuuu? Heu), le multiplie par 10 (Mmm e Heu), additionne les deux (Mm Heeu Heu) et lâche une bouse à cette adresse (m Prout aHeu). Comme elle vise toujours après sa propre fin, elle ne se touche jamais. Redoutable contre les programmes longs et immobiles, impuissante contre ceux qui bougent sans arrêt.`},
 jjf: {id:'jumping-jack-flash', name:'Jumping Jack Flash', color:'#2c6fbb', level:'facile', short:'Se recopie ailleurs et se téléporte sans cesse.',
  explain:`Une vache insaisissable. Elle commence par s'installer (MM : sa maison devient la case où elle se trouve). Elle tire une destination au hasard au moins 50 cases plus loin, y recopie tout son programme d'un coup (M Ho aHeu Hoo : « copie depuis Ho, vers aHeu, autant de cases que la distance jusqu'à Hoo »), puis saute sur sa copie (mmmm aHeu). La copie recommence par MM : la vache s'installe dans sa nouvelle maison. L'ancienne copie reste derrière comme un leurre pour les bombardiers.`},
 burger: {id:'burger-passion', name:'Burger is my Passion', color:'#e0a106', level:'moyen', short:'Fait le tour du pré et mange tous les burgers.',
  explain:`Une gourmande méthodique. Elle fait le tour complet du pré à reculons (Heu part de 400 et descend jusqu'à 0) avec seulement deux instructions par case : « est-ce un burger ? » (mmmmm aHeu Heeeeu) puis « case précédente » (MMMm Hooo Heu). Quand elle en trouve un, elle recopie juste derrière lui le saut de la ligne Hoooooo (mmmm Hoooo : « reprends la recherche »), bondit sur le burger et le mange (+1 point). Le saut qu'elle vient de poser la ramène exactement là où elle s'était arrêtée : elle ne perd jamais de temps à recommencer depuis le début. Astuce : elle range 2, la valeur d'un burger, dans Heeeeu en faisant 1 + 1, et n'utilise pas l'estomac Heeeu (qui s'écrit 2 sur le ruban). Aucune case de son code ne vaut donc 2 : sinon, en passant sur elle-même, elle se prendrait pour un burger ! Imbattable en solo… mais très vulnérable aux bouses.`},
 gooout: {id:'go-out-of-my-land', name:'Go Out of My Land', color:'#3c8d40', level:'moyen', short:'Surveille ses alentours et bousille les intrus.',
  explain:`La propriétaire jalouse. Elle fait sans arrêt le tour de son terrain : 12 cases devant et 12 cases derrière son programme (greuu = −12 : le grognement « gr » rend le nombre négatif). Si une case n'est plus de l'herbe (Mmmmm aHeu Hmm : « est-ce différent de l'herbe ? »), c'est qu'un intrus s'est installé : elle y dépose une bouse. Parfait contre les vaches qui marchent droit devant elles, beaucoup moins contre les bombardiers qui tirent de loin.`},
 imp: {id:'transhumance', name:'Transhumance', color:'#7d3cb5', level:'facile', short:'Le plus petit programme du monde : il marche.',
  explain:`Deux instructions ! MM : la vache s'installe sur la case où elle est. M Hmm uuuuu uuuuu : elle copie 5 cases depuis sa maison (Hmm = 0) vers 5 cases plus loin. Puis elle avance… et tombe sur la copie qu'elle vient de faire, qui recommence par MM : elle s'installe un peu plus loin et recommence. Elle marche ainsi pour toujours en laissant une traînée derrière elle. Très difficile à tuer : il faut tomber pile sur la case où elle se trouve.`},
 famille: {id:'grande-famille', name:'La Grande Famille', color:'#c0392b', level:'avancé', short:'Une maman bombardière et son veau voyageur.',
  explain:`Démonstration du vêlage (mM). La vache met bas un veau sur la ligne Hooo, qui s'installe (MM) et part en transhumance, pendant que sa mère bombarde au hasard comme Bouze Land. Le troupeau joue à tour de rôle : à chaque tour du joueur, c'est une tête différente qui avance. Pour éliminer ce joueur, il faut embourber la mère ET le veau.`},
 tapis: {id:'tapis-de-bouses', name:'Le Tapis de Bouses', color:'#5d4037', level:'hardcore', lang:'meuh', short:'Huit paires de Meuh pour couvrir le pré de bouses.',
  explain:`Le Meuh! en action. « Meuh. Meuh. » ajoute 1 à la case sous le museau : de l'herbe (0) devient une bouse (1). « Meuh. Meuh! » l'avale : la panse contient maintenant une bouse. Puis vient la boucle, entre « Meuh! Meuh? » et « Meuh? Meuh! » : le museau avance de 3 cases (trois « Meuh. Meuh? ») et recrache la bouse (« Meuh! Meuh. »). La case sous le museau vient de recevoir une bouse : ce n'est pas de l'herbe, donc la boucle recommence, sans fin. Elle pose une bouse toutes les 5 instructions, en tapis bien serré. Mais c'est une kamikaze : après un tour de pré, son museau revient sur son propre programme… et elle finit par s'embourber elle-même.`},
 ruminante: {id:'ruminante', name:'La Ruminante', color:'#6a8f3a', level:'hardcore', lang:'meuh', short:'Fait le tour du pré du bout du museau et avale les burgers.',
  explain:`Une gourmande en Meuh! pur. Elle ne bouge pas : c'est son museau qui fait le tour du pré, et « Meuh. Meuh! » avale ce qu'il touche. Un burger du fermier avalé, c'est +1 point. Pour que la boucle ne s'arrête jamais, la case sous le museau ne doit pas être de l'herbe au moment du « Meuh? Meuh! » : elle la marque avec « Meuh. Meuh. » juste avant, et efface la marque avec « Meuh! Meuh! » juste après. Astuce : le museau avance de 2 cases par tour de boucle et le programme a une longueur impaire (9 cases). Les marques tombent donc toujours sur des cases impaires de son propre code, jamais sur la fin de boucle ni sur l'effacement, qui sont sur des cases paires. Sinon, en passant sur elle-même, elle se déréglerait !`},
 jjfmeuh: {id:'jumping-jack-flash-meuh', file:'jjf', name:'Jumping Jack Flash (Meuh!)', color:'#1f8fa8', level:'hardcore', lang:'meuh', short:'Saute sur sa truffe, encore et encore.',
  explain:`La version Meuh! de Jumping Jack Flash, grâce à la paire « Meuh? Meuh? » : la vache saute sur sa truffe en emportant tout son programme. Huit « Meuh. Meuh? » envoient d'abord la truffe 8 cases après la fin du programme. Puis une petite boucle, entre « Meuh! Meuh? » et « Meuh? Meuh! », continue d'avancer tant que la truffe n'est pas sur de l'herbe, en avalant au passage ce qu'elle touche (« Meuh. Meuh! ») : un burger du fermier, c'est +1 point. Enfin « Meuh? Meuh? » : le programme est recopié sur la truffe, la vache y saute et tout recommence, 21 cases plus loin. Elle ne s'arrête jamais, écrase ce qui se trouve sur son point d'atterrissage, et laisse derrière elle des copies inertes, autant de leurres pour les bombardiers.`},
};
let out = `/*
 * COW WAR — le grimoire du fermier : programmes d'exemple (mode facile).
 * Fichier généré à partir des versions en clair, puis traduit en meuglements.
 */
(function (root) {
  'use strict';
  const CW = root.CW = root.CW || {};
  CW.EXAMPLES = [
`;
for (const k of ['bouze','jjf','burger','gooout','imp','famille','tapis','ruminante','jjfmeuh']) {
  const m = meta[k];
  const lang = m.lang || 'moo';
  const src = fs.readFileSync(__dirname + '/../examples/' + (m.file || k) + (lang === 'meuh' ? '.meuh' : '.txt'),'utf8').replace(/\n+$/,'');
  const moo = lang === 'meuh' ? src + '\n' : CW.asm.translate(src,'moo');
  const check = lang === 'meuh' ? CW.asm.assembleMeuh(moo) : CW.asm.assemble(moo);
  if (check.errors.length) throw new Error(k + ' : ' + JSON.stringify(check.errors));
  out += `    {
      id: ${JSON.stringify(m.id)},
      name: ${JSON.stringify(m.name)},
      color: ${JSON.stringify(m.color)},
      level: ${JSON.stringify(m.level)},
      lang: ${JSON.stringify(lang)},
      short: ${JSON.stringify(m.short)},
      explain: ${JSON.stringify(m.explain)},
      source: ${JSON.stringify('; ' + m.name.toUpperCase() + ' — ' + m.short + '\n' + moo)},
    },
`;
}
out += `  ];
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(__dirname + '/../js/examples.js', out);
