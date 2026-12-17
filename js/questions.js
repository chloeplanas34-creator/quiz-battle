// Banque de questions — Quiz Battle
// Types : "qcm", "truefalse", "image", "order", "type"
//  qcm      : { q, choices:[4], answer: index }
//  truefalse: { q, answer: true|false }
//  image    : { q, visual:"emoji", choices:[4], answer: index }
//  order    : { q, items:[...]  (dans le BON ordre, mélangés à l'affichage) }
//  type     : { q, accept:[...] réponses acceptées en minuscules sans accents }

export const CATEGORIES = [
  { id: "culture",   name: "Culture générale", emoji: "🧠", color: "#8b5cf6" },
  { id: "geo",       name: "Géographie",       emoji: "🌍", color: "#06b6d4" },
  { id: "histoire",  name: "Histoire",         emoji: "🏛️", color: "#d97706" },
  { id: "sciences",  name: "Sciences & Nature",emoji: "🔬", color: "#10b981" },
  { id: "sport",     name: "Sport",            emoji: "⚽", color: "#ef4444" },
  { id: "cinema",    name: "Cinéma & Séries",  emoji: "🎬", color: "#ec4899" },
  { id: "musique",   name: "Musique",          emoji: "🎵", color: "#f59e0b" },
  { id: "jeuxvideo", name: "Jeux vidéo",       emoji: "🎮", color: "#3b82f6" },
];

// Chaque entrée du bank reçoit sa catégorie via "cat".
export const BANK = {
  geo: [
    { type:"image", q:"Quel est ce pays ?", visual:"🇯🇵", choices:["Chine","Japon","Corée du Sud","Thaïlande"], answer:1 },
    { type:"image", q:"Quel est ce pays ?", visual:"🇧🇷", choices:["Argentine","Portugal","Brésil","Mexique"], answer:2 },
    { type:"image", q:"Quel est ce pays ?", visual:"🇨🇦", choices:["Canada","États-Unis","Royaume-Uni","Australie"], answer:0 },
    { type:"image", q:"Quel est ce pays ?", visual:"🇮🇹", choices:["Espagne","Italie","Irlande","Hongrie"], answer:1 },
    { type:"qcm", q:"Quelle est la capitale de l'Australie ?", choices:["Sydney","Melbourne","Canberra","Perth"], answer:2 },
    { type:"qcm", q:"Quel est le plus long fleuve du monde ?", choices:["Le Nil","L'Amazone","Le Mississippi","Le Yangtsé"], answer:1 },
    { type:"qcm", q:"Dans quel pays se trouve le Taj Mahal ?", choices:["Pakistan","Inde","Népal","Bangladesh"], answer:1 },
    { type:"qcm", q:"Quel désert est le plus grand du monde ?", choices:["Le Sahara","Le Gobi","L'Antarctique","Le Kalahari"], answer:2 },
    { type:"truefalse", q:"Le mont Everest est la plus haute montagne du monde.", answer:true },
    { type:"truefalse", q:"La Russie est le plus grand pays du monde par la superficie.", answer:true },
    { type:"truefalse", q:"Lisbonne est la capitale de l'Espagne.", answer:false },
    { type:"type", q:"Quelle est la capitale de la France ?", accept:["paris"] },
    { type:"type", q:"Sur quel continent se trouve l'Égypte ?", accept:["afrique","l afrique"] },
    { type:"type", q:"Quel océan borde la côte ouest de la France ?", accept:["atlantique","l atlantique","ocean atlantique"] },
    { type:"order", q:"Classe ces pays du plus grand au plus petit (superficie) :", items:["Russie","Canada","France","Belgique"] },
    { type:"order", q:"Classe ces villes du nord au sud :", items:["Oslo","Paris","Rome","Le Caire"] },
    { type:"qcm", q:"Quelle mer sépare l'Europe de l'Afrique ?", choices:["La mer Rouge","La Méditerranée","La mer Noire","La mer Baltique"], answer:1 },
    { type:"qcm", q:"Quel est le plus petit État du monde ?", choices:["Monaco","Vatican","Nauru","Malte"], answer:1 },
    { type:"image", q:"Quel est ce pays ?", visual:"🇩🇪", choices:["Belgique","Allemagne","Autriche","Pays-Bas"], answer:1 },
    { type:"qcm", q:"La tour Eiffel se trouve dans quelle ville ?", choices:["Lyon","Paris","Marseille","Bordeaux"], answer:1 },
    { type:"qcm", q:"Quel pays a la forme d'une botte ?", choices:["Grèce","Italie","Croatie","Norvège"], answer:1 },
    { type:"order", q:"Classe ces montagnes de la plus haute à la plus basse :", items:["Everest","Mont Blanc","Kilimandjaro","Fuji"] },
  ],

  culture: [
    { type:"qcm", q:"Combien y a-t-il de couleurs dans un arc-en-ciel ?", choices:["5","6","7","8"], answer:2 },
    { type:"qcm", q:"Quel est le symbole chimique de l'or ?", choices:["Or","Au","Ag","Go"], answer:1 },
    { type:"qcm", q:"Combien de côtés a un hexagone ?", choices:["5","6","7","8"], answer:1 },
    { type:"qcm", q:"Quelle langue compte le plus de locuteurs natifs ?", choices:["Anglais","Espagnol","Mandarin","Hindi"], answer:2 },
    { type:"truefalse", q:"Une année bissextile compte 366 jours.", answer:true },
    { type:"truefalse", q:"Le Soleil tourne autour de la Terre.", answer:false },
    { type:"truefalse", q:"Il y a 60 minutes dans une heure.", answer:true },
    { type:"type", q:"Combien font 7 × 8 ?", accept:["56"] },
    { type:"type", q:"Quel animal est le roi de la jungle ?", accept:["lion","le lion"] },
    { type:"type", q:"De quelle couleur devient-on quand on a froid, selon l'expression ? (bleu de...)", accept:["froid"] },
    { type:"order", q:"Classe ces nombres du plus petit au plus grand :", items:["7","42","108","1000"] },
    { type:"order", q:"Classe ces unités de la plus petite à la plus grande :", items:["Milligramme","Gramme","Kilogramme","Tonne"] },
    { type:"image", q:"Que représente cet emoji ?", visual:"⚓", choices:["Un bateau","Une ancre","Un phare","Une boussole"], answer:1 },
    { type:"image", q:"Quel métier fait référence à cet emoji ?", visual:"👨‍🚒", choices:["Policier","Pompier","Médecin","Facteur"], answer:1 },
    { type:"qcm", q:"Combien de minutes dans une demi-journée (12 h) ?", choices:["600","720","360","840"], answer:1 },
    { type:"qcm", q:"Quel est le contraire de « éphémère » ?", choices:["Durable","Fragile","Rapide","Léger"], answer:0 },
    { type:"qcm", q:"Dans un jeu de 52 cartes, combien y a-t-il de rois ?", choices:["2","3","4","6"], answer:2 },
    { type:"truefalse", q:"Le pluriel de « cheval » est « chevals ».", answer:false },
    { type:"type", q:"Quelle planète habitons-nous ?", accept:["terre","la terre"] },
    { type:"qcm", q:"Combien de pattes a une araignée ?", choices:["6","8","10","12"], answer:1 },
    { type:"order", q:"Classe ces moments de la journée dans l'ordre :", items:["Aube","Midi","Crépuscule","Minuit"] },
  ],

  histoire: [
    { type:"qcm", q:"En quelle année a eu lieu la Révolution française ?", choices:["1689","1789","1815","1848"], answer:1 },
    { type:"qcm", q:"Qui était le premier empereur des Français ?", choices:["Louis XVI","Napoléon Bonaparte","Charlemagne","Louis XIV"], answer:1 },
    { type:"qcm", q:"Quelle civilisation a construit les pyramides de Gizeh ?", choices:["Les Romains","Les Grecs","Les Égyptiens","Les Mayas"], answer:2 },
    { type:"qcm", q:"En quelle année l'homme a-t-il marché sur la Lune ?", choices:["1965","1969","1972","1958"], answer:1 },
    { type:"truefalse", q:"La Seconde Guerre mondiale s'est terminée en 1945.", answer:true },
    { type:"truefalse", q:"Jeanne d'Arc a vécu au XIXe siècle.", answer:false },
    { type:"truefalse", q:"Le mur de Berlin est tombé en 1989.", answer:true },
    { type:"type", q:"Quel roi de France était surnommé le Roi-Soleil ?", accept:["louis xiv","louis 14","louis quatorze"] },
    { type:"type", q:"Quel monument parisien a été construit pour l'Exposition de 1889 ?", accept:["tour eiffel","la tour eiffel"] },
    { type:"order", q:"Classe ces événements du plus ancien au plus récent :", items:["Antiquité","Moyen Âge","Renaissance","Révolution française"] },
    { type:"order", q:"Classe ces inventions dans l'ordre chronologique :", items:["La roue","L'imprimerie","L'ampoule","Internet"] },
    { type:"image", q:"Quel pays évoque ce monument ?", visual:"🗽", choices:["France","États-Unis","Italie","Grèce"], answer:1 },
    { type:"image", q:"Quelle Antiquité évoque ce monument ?", visual:"🏛️", choices:["Égypte","Grèce antique","Chine","Maya"], answer:1 },
    { type:"qcm", q:"Qui a peint la Joconde ?", choices:["Michel-Ange","Léonard de Vinci","Raphaël","Botticelli"], answer:1 },
    { type:"qcm", q:"Quelle guerre opposa le Nord et le Sud des États-Unis ?", choices:["L'Indépendance","La Sécession","Le Vietnam","La Corée"], answer:1 },
    { type:"truefalse", q:"Les dinosaures et les humains ont vécu à la même époque.", answer:false },
    { type:"type", q:"Quel navire a coulé en 1912 après avoir heurté un iceberg ?", accept:["titanic","le titanic"] },
    { type:"qcm", q:"De quel pays Christophe Colomb est-il parti en 1492 ?", choices:["Portugal","Italie","Espagne","Angleterre"], answer:2 },
    { type:"order", q:"Classe ces rois de France dans l'ordre :", items:["Louis XIV","Louis XV","Louis XVI","Napoléon"] },
    { type:"qcm", q:"Quelle ville a été détruite par l'éruption du Vésuve en 79 ?", choices:["Rome","Pompéi","Naples","Athènes"], answer:1 },
  ],

  sciences: [
    { type:"qcm", q:"Quelle planète est la plus proche du Soleil ?", choices:["Vénus","Mercure","Mars","Terre"], answer:1 },
    { type:"qcm", q:"Quel gaz les plantes absorbent-elles pour la photosynthèse ?", choices:["Oxygène","Azote","Dioxyde de carbone","Hydrogène"], answer:2 },
    { type:"qcm", q:"Combien d'os compte le corps humain adulte ?", choices:["106","206","306","406"], answer:1 },
    { type:"qcm", q:"Quel est l'organe qui pompe le sang ?", choices:["Le foie","Le cœur","Les poumons","Le cerveau"], answer:1 },
    { type:"truefalse", q:"L'eau bout à 100 °C au niveau de la mer.", answer:true },
    { type:"truefalse", q:"Les chauves-souris sont aveugles.", answer:false },
    { type:"truefalse", q:"Le diamant est le matériau naturel le plus dur.", answer:true },
    { type:"type", q:"Quel est le symbole chimique de l'eau ?", accept:["h2o","h20"] },
    { type:"type", q:"Comment appelle-t-on les animaux qui ne mangent que des plantes ?", accept:["herbivores","herbivore"] },
    { type:"type", q:"Quelle est l'étoile la plus proche de la Terre ?", accept:["soleil","le soleil"] },
    { type:"order", q:"Classe ces planètes de la plus proche à la plus éloignée du Soleil :", items:["Mercure","Vénus","Terre","Mars"] },
    { type:"order", q:"Classe ces animaux du plus léger au plus lourd :", items:["Souris","Chat","Humain","Éléphant"] },
    { type:"image", q:"Quel animal est-ce ?", visual:"🦋", choices:["Abeille","Papillon","Libellule","Coccinelle"], answer:1 },
    { type:"image", q:"Quelle planète cet emoji représente-t-il souvent ?", visual:"🪐", choices:["Mars","Jupiter","Saturne","Neptune"], answer:2 },
    { type:"qcm", q:"Combien de chambres (cavités) compte le cœur humain ?", choices:["2","3","4","5"], answer:2 },
    { type:"qcm", q:"Quelle vitamine le soleil nous aide-t-il à produire ?", choices:["Vitamine A","Vitamine C","Vitamine D","Vitamine K"], answer:2 },
    { type:"truefalse", q:"Le son se déplace plus vite que la lumière.", answer:false },
    { type:"type", q:"Quel est le plus grand mammifère du monde ?", accept:["baleine bleue","baleine","la baleine bleue"] },
    { type:"qcm", q:"Que mesure un sismographe ?", choices:["La pluie","Les tremblements de terre","Le vent","La température"], answer:1 },
    { type:"order", q:"Classe ces étapes du cycle de l'eau :", items:["Évaporation","Condensation","Précipitation","Ruissellement"] },
  ],

  sport: [
    { type:"qcm", q:"Combien de joueurs composent une équipe de football sur le terrain ?", choices:["9","10","11","12"], answer:2 },
    { type:"qcm", q:"Tous les combien de temps ont lieu les Jeux olympiques d'été ?", choices:["2 ans","3 ans","4 ans","5 ans"], answer:2 },
    { type:"qcm", q:"Dans quel sport marque-t-on un « touchdown » ?", choices:["Rugby","Football américain","Basket","Hockey"], answer:1 },
    { type:"qcm", q:"Quel pays a inventé le judo ?", choices:["Chine","Corée","Japon","Thaïlande"], answer:2 },
    { type:"truefalse", q:"Un marathon fait environ 42 kilomètres.", answer:true },
    { type:"truefalse", q:"Au tennis, « love » signifie zéro.", answer:true },
    { type:"truefalse", q:"Le Tour de France se déroule uniquement en France.", answer:false },
    { type:"type", q:"Avec quelle partie du corps n'a-t-on pas le droit de toucher le ballon au football (hors gardien) ?", accept:["main","les mains","la main","mains"] },
    { type:"type", q:"Combien de points vaut un panier à 3 points au basket ?", accept:["3","trois"] },
    { type:"order", q:"Classe ces distances de course de la plus courte à la plus longue :", items:["100 m","400 m","5 000 m","Marathon"] },
    { type:"image", q:"Quel sport évoque ce ballon ?", visual:"🏀", choices:["Football","Basket-ball","Volley","Handball"], answer:1 },
    { type:"image", q:"Quel sport évoque cet emoji ?", visual:"🎾", choices:["Ping-pong","Tennis","Badminton","Squash"], answer:1 },
    { type:"image", q:"Quel sport pratique-t-on avec ceci ?", visual:"🏓", choices:["Tennis","Tennis de table","Badminton","Golf"], answer:1 },
    { type:"qcm", q:"Combien d'anneaux compose le logo olympique ?", choices:["4","5","6","7"], answer:1 },
    { type:"qcm", q:"Dans quel sport utilise-t-on un « green » et un « par » ?", choices:["Tennis","Golf","Cricket","Polo"], answer:1 },
    { type:"truefalse", q:"Au rugby, un essai vaut 5 points.", answer:true },
    { type:"type", q:"Quel sport se joue à Roland-Garros ?", accept:["tennis","le tennis"] },
    { type:"qcm", q:"Combien de temps dure un match de football (temps réglementaire) ?", choices:["60 min","80 min","90 min","100 min"], answer:2 },
    { type:"order", q:"Classe ces médailles de la plus prestigieuse à la moins :", items:["Or","Argent","Bronze","Chocolat"] },
  ],

  cinema: [
    { type:"qcm", q:"Dans quel film trouve-t-on un personnage nommé Jack Dawson ?", choices:["Avatar","Titanic","Gladiator","Rocky"], answer:1 },
    { type:"qcm", q:"Quel studio a créé Mickey Mouse ?", choices:["Pixar","Disney","DreamWorks","Warner"], answer:1 },
    { type:"qcm", q:"Quelle couleur est le sabre laser de Dark Vador ?", choices:["Bleu","Vert","Rouge","Violet"], answer:2 },
    { type:"qcm", q:"Dans « Le Roi Lion », comment s'appelle le lionceau héros ?", choices:["Nala","Simba","Mufasa","Scar"], answer:1 },
    { type:"truefalse", q:"Harry Potter étudie à l'école de Poudlard.", answer:true },
    { type:"truefalse", q:"Shrek est un prince charmant.", answer:false },
    { type:"truefalse", q:"« La Reine des neiges » est un film Disney.", answer:true },
    { type:"type", q:"Complète : « Que la Force soit avec... »", accept:["toi","vous"] },
    { type:"type", q:"Dans quelle saga trouve-t-on l'Anneau unique ?", accept:["le seigneur des anneaux","seigneur des anneaux","lord of the rings","lotr"] },
    { type:"order", q:"Classe ces films Disney du plus ancien au plus récent :", items:["Blanche-Neige","Le Roi Lion","La Reine des neiges","Encanto"] },
    { type:"image", q:"Quel personnage cet emoji évoque-t-il ?", visual:"🕷️", choices:["Batman","Spider-Man","Iron Man","Hulk"], answer:1 },
    { type:"image", q:"Quel film d'animation évoque ce poisson ?", visual:"🐠", choices:["Shrek","Le Monde de Nemo","Madagascar","Bambi"], answer:1 },
    { type:"qcm", q:"Qui joue dans de nombreux films en incarnant « Iron Man » ?", choices:["Chris Evans","Robert Downey Jr.","Chris Hemsworth","Mark Ruffalo"], answer:1 },
    { type:"qcm", q:"Dans quelle ville vit Batman ?", choices:["Metropolis","Gotham","Central City","Star City"], answer:1 },
    { type:"truefalse", q:"Yoda est un personnage de Star Wars.", answer:true },
    { type:"type", q:"Comment s'appelle le robot jaune ami de R2-D2 et doré ? (C-3...)", accept:["c3po","c-3po","3po"] },
    { type:"qcm", q:"Quel animal est Baloo dans « Le Livre de la jungle » ?", choices:["Un tigre","Un ours","Une panthère","Un singe"], answer:1 },
    { type:"order", q:"Classe ces épisodes de Star Wars (ordre de sortie) :", items:["Un nouvel espoir","Le Retour du Jedi","La Menace fantôme","Le Réveil de la Force"] },
    { type:"qcm", q:"Quelle série suit la famille Stark et la maison Targaryen ?", choices:["The Witcher","Game of Thrones","Vikings","The Crown"], answer:1 },
  ],

  musique: [
    { type:"qcm", q:"Combien de cordes possède une guitare classique ?", choices:["4","5","6","7"], answer:2 },
    { type:"qcm", q:"Quel instrument possède des touches noires et blanches ?", choices:["Violon","Piano","Trompette","Batterie"], answer:1 },
    { type:"qcm", q:"Quel groupe britannique comptait John, Paul, George et Ringo ?", choices:["The Rolling Stones","The Beatles","Queen","Pink Floyd"], answer:1 },
    { type:"qcm", q:"Comment appelle-t-on une chanson chantée seul ?", choices:["Un duo","Un solo","Un chœur","Un trio"], answer:1 },
    { type:"truefalse", q:"Mozart était un célèbre compositeur de musique classique.", answer:true },
    { type:"truefalse", q:"Le rap est né dans les années 1920.", answer:false },
    { type:"truefalse", q:"Une guitare électrique a besoin d'électricité pour sonner fort.", answer:true },
    { type:"type", q:"Quel instrument joue-t-on avec un archet et qu'on pose sous le menton ?", accept:["violon","le violon"] },
    { type:"type", q:"Combien de notes y a-t-il dans la gamme (do, ré, mi...) ?", accept:["7","sept"] },
    { type:"order", q:"Classe ces notes de musique dans l'ordre :", items:["Do","Ré","Mi","Fa"] },
    { type:"image", q:"Quel instrument évoque cet emoji ?", visual:"🎸", choices:["Violon","Guitare","Harpe","Banjo"], answer:1 },
    { type:"image", q:"Quel instrument évoque cet emoji ?", visual:"🎺", choices:["Flûte","Saxophone","Trompette","Clarinette"], answer:2 },
    { type:"image", q:"Quel instrument évoque cet emoji ?", visual:"🥁", choices:["Batterie","Piano","Guitare","Violon"], answer:0 },
    { type:"qcm", q:"Quel style musical est associé à l'artiste Bob Marley ?", choices:["Jazz","Reggae","Rock","Techno"], answer:1 },
    { type:"qcm", q:"Combien de musiciens dans un quatuor ?", choices:["2","3","4","5"], answer:2 },
    { type:"truefalse", q:"Le saxophone est un instrument à vent.", answer:true },
    { type:"type", q:"Quel appareil servait autrefois à écouter des disques vinyles ?", accept:["tourne-disque","tourne disque","platine","electrophone"] },
    { type:"order", q:"Classe ces sons du plus grave au plus aigu :", items:["Contrebasse","Violoncelle","Alto","Violon"] },
    { type:"qcm", q:"Quelle famille d'instruments regroupe le violon et la harpe ?", choices:["Cuivres","Cordes","Vents","Percussions"], answer:1 },
  ],

  jeuxvideo: [
    { type:"qcm", q:"Quel plombier moustachu est la mascotte de Nintendo ?", choices:["Luigi","Mario","Wario","Toad"], answer:1 },
    { type:"qcm", q:"Dans quel jeu construit-on avec des blocs cubiques ?", choices:["Fortnite","Minecraft","Roblox","Among Us"], answer:1 },
    { type:"qcm", q:"De quelle couleur est le hérisson Sonic ?", choices:["Rouge","Bleu","Vert","Jaune"], answer:1 },
    { type:"qcm", q:"Dans « Among Us », comment appelle-t-on le traître ?", choices:["Le Crewmate","L'Imposteur","Le Ghost","Le Captain"], answer:1 },
    { type:"truefalse", q:"Pac-Man mange des fantômes et des pac-gommes.", answer:true },
    { type:"truefalse", q:"Tetris se joue en empilant des lettres.", answer:false },
    { type:"truefalse", q:"La PlayStation est fabriquée par Sony.", answer:true },
    { type:"type", q:"Quelle créature attrape-t-on dans des Poké Balls ?", accept:["pokemon","les pokemon","un pokemon"] },
    { type:"type", q:"Comment s'appelle le frère de Mario, habillé en vert ?", accept:["luigi"] },
    { type:"order", q:"Classe ces consoles de la plus ancienne à la plus récente :", items:["NES","Game Boy","PlayStation 2","Nintendo Switch"] },
    { type:"image", q:"Quel jeu évoque ce fantôme ?", visual:"👾", choices:["Space Invaders","Mario","Zelda","Sonic"], answer:0 },
    { type:"image", q:"Quelle manette évoque le jeu vidéo ?", visual:"🎮", choices:["La cuisine","Le jeu vidéo","Le cinéma","La musique"], answer:1 },
    { type:"qcm", q:"Dans « The Legend of Zelda », quel est le nom du héros ?", choices:["Zelda","Link","Ganon","Navi"], answer:1 },
    { type:"qcm", q:"Quelle entreprise a créé la Xbox ?", choices:["Sony","Nintendo","Microsoft","Sega"], answer:2 },
    { type:"truefalse", q:"Fortnite est un jeu de type « battle royale ».", answer:true },
    { type:"type", q:"Quel célèbre jeu de blocs qui tombent faut-il aligner en lignes ?", accept:["tetris"] },
    { type:"qcm", q:"Dans Minecraft, quel monstre vert explose près de toi ?", choices:["Zombie","Creeper","Squelette","Enderman"], answer:1 },
    { type:"order", q:"Classe ces jeux par univers, du plus ancien au plus récent :", items:["Pac-Man","Super Mario Bros","Minecraft","Fortnite"] },
    { type:"qcm", q:"Combien de couleurs principales a un Rubik's Cube ?", choices:["4","5","6","8"], answer:2 },
  ],
};

// Mélange Fisher-Yates
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Construit une liste de questions prêtes à jouer.
// topic = id de catégorie, ou "mix" pour mélangé.
// count = nombre visé (défaut 30).
export function buildQuiz(topic, count = 30) {
  let pool = [];
  if (topic === "mix" || !BANK[topic]) {
    for (const cat of Object.keys(BANK)) {
      for (const q of BANK[cat]) pool.push({ ...q, cat });
    }
  } else {
    for (const q of BANK[topic]) pool.push({ ...q, cat: topic });
  }
  pool = shuffle(pool).slice(0, count);
  // Prépare chaque question (mélange des choix / items, index de bonne réponse recalculé)
  return pool.map(prepareQuestion);
}

function prepareQuestion(q) {
  const base = { type: q.type, q: q.q, cat: q.cat };
  if (q.type === "qcm" || q.type === "image") {
    // On mélange les choix tout en suivant la bonne réponse.
    const correct = q.choices[q.answer];
    const choices = shuffle(q.choices);
    base.choices = choices;
    base.answer = choices.indexOf(correct);
    if (q.type === "image") base.visual = q.visual;
  } else if (q.type === "truefalse") {
    base.answer = q.answer; // booléen
  } else if (q.type === "order") {
    base.correct = q.items.slice();          // bon ordre
    base.items = shuffle(q.items);            // ordre affiché
    // sécurité : éviter d'afficher déjà trié
    if (base.items.join("|") === base.correct.join("|") && base.items.length > 1) {
      base.items = shuffle(base.items);
    }
  } else if (q.type === "type") {
    base.accept = q.accept.map(normalize);
  }
  return base;
}

// Normalise une réponse tapée : minuscules, sans accents, espaces réduits.
export function normalize(s) {
  return String(s)
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
