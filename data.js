'use strict';
// ---------- rassen ----------
// eigenschappen 1 (laag) .. 5 (hoog)
// energie: hoeveel beweging een volwassen hond nodig heeft; hoofd: hersenwerk; leer: hoe snel hij leert; koppig; vacht: hoe snel de vacht vies/klitterig wordt (en verharen);
// eetlust: bedelen en stelen; blaf; jacht: achter dingen aan / weglopen; groot: gewrichten en maagtorsie.
const RASSEN = {
  herder: {
    naam:'Duitse herder', kort:'herder', em:'🐺', volw:34, start:7.5, leeftijd:'9 tot 13 jaar', prijs:1400, voerMaand:60,
    e:{energie:4, hoofd:5, leer:5, koppig:2, vacht:4, eetlust:3, blaf:4, jacht:3, groot:5},
    vorm:{poot:1.08, lijf:1.12, kop:1.02, snuit:15, oor:'groot', pupOor:'knik', staart:'sabel', dik:1.05, vacht:'kort'},
    kleuren:{
      zt:{naam:'Zwart met bruin', c:{patroon:'zadel', basis:'#b8783c', zadel:'#211b17', masker:'#2a211b', poten:'#c48544'}},
      zw:{naam:'Helemaal zwart', c:{patroon:'effen', basis:'#26221f', poten:'#26221f'}}
    },
    over:'Slim, trouw en waaks. Een herder wil werken: hij leert supersnel, maar verveelt zich als hij niks te doen heeft.',
    let:['Leert heel snel, wil elke dag iets nieuws leren (hersenwerk!).','Waakhond: blaft bij vreemde geluiden en mensen.','Verhaart veel: borstelen.','Groot ras: als pup voorzichtig met lange wandelingen en traplopen (heupen en ellebogen).','Groot ras: rust rond het eten (maagtorsie).','Als pup staan de oren nog niet: die gaan pas tussen 4 en 6 maanden rechtop.']
  },
  husky: {
    naam:'Siberische husky', kort:'husky', em:'🐾', volw:23, start:5.5, leeftijd:'12 tot 15 jaar', prijs:1200, voerMaand:40,
    e:{energie:5, hoofd:3, leer:2, koppig:5, vacht:3, eetlust:2, blaf:2, jacht:5, groot:3},
    vorm:{poot:1.05, lijf:1.0, kop:1.0, snuit:12, oor:'staand', staart:'krul', dik:1.0, vacht:'kort'},
    kleuren:{
      gw:{naam:'Grijs met wit', c:{patroon:'masker', basis:'#6e747b', wit:'#f3f3ef', poten:'#f3f3ef', oog:'#4e9ad6'}},
      rw:{naam:'Rood met wit', c:{patroon:'masker', basis:'#a85f31', wit:'#f6f1ea', poten:'#f6f1ea', oog:'#7a4a22'}}
    },
    over:'Een sledehond: hij wil rennen, rennen en nog eens rennen. Eigenwijs en een echte ontsnappingskunstenaar.',
    let:['Heel veel beweging nodig: een husky wil trekken en rennen.','Eigenwijs: leert langzaam en luistert niet altijd. Bijna nooit los laten lopen!','Jaagt op katten, kippen en konijnen.','Huilt liever dan dat hij blaft.','Graaft gaten en springt over hekken: tuin goed afsluiten.','Kan slecht tegen warmte. Twee keer per jaar rui: dan heel veel haar.','Eet minder dan je denkt voor zo\'n grote hond.']
  },
  golden: {
    naam:'Golden retriever', kort:'golden', em:'🦮', volw:30, start:6.5, leeftijd:'10 tot 12 jaar', prijs:1300, voerMaand:55,
    e:{energie:3, hoofd:3, leer:4, koppig:1, vacht:4, eetlust:5, blaf:2, jacht:2, groot:4},
    vorm:{poot:1.0, lijf:1.05, kop:1.05, snuit:13, oor:'hang', staart:'pluim', dik:1.08, vacht:'lang'},
    kleuren:{
      lg:{naam:'Licht goud', c:{patroon:'effen', basis:'#e6c38a', licht:'#f2dcb0', poten:'#e6c38a', veer:'#efd5a4'}},
      dg:{naam:'Donker goud', c:{patroon:'effen', basis:'#c8843d', licht:'#d99c58', poten:'#c8843d', veer:'#d79a55'}}
    },
    over:'Vriendelijk voor iedereen en gek op mensen. Draagt alles in zijn bek en is dol op water. En op eten!',
    let:['Super vriendelijk, ook voor bezoek: een slechte waakhond.','Leert graag en wil je blij maken.','Eet ALLES: bedelt en steelt. Let op zijn gewicht!','Draagt graag dingen in zijn bek en is gek op apporteren en zwemmen.','Lange vacht: veel borstelen, oren goed controleren.','Groot ras: als pup voorzichtig met lange wandelingen en traplopen.']
  },
  aussie: {
    naam:'Australian shepherd', kort:'aussie', em:'🐕', volw:24, start:5.5, leeftijd:'12 tot 15 jaar', prijs:1300, voerMaand:40,
    e:{energie:5, hoofd:5, leer:5, koppig:2, vacht:4, eetlust:3, blaf:3, jacht:3, groot:2},
    vorm:{poot:1.0, lijf:1.0, kop:1.0, snuit:12, oor:'knik', staart:'kort', dik:1.0, vacht:'lang'},
    kleuren:{
      bm:{naam:'Blue merle', c:{patroon:'merle', basis:'#a7afb6', vlek:'#2b2d31', wit:'#f5f3ee', tan:'#b5672e', poten:'#f5f3ee', oog:'#5aa0d8', veer:'#f5f3ee'}},
      rm:{naam:'Red merle', c:{patroon:'merle', basis:'#d2a587', vlek:'#7a3a1c', wit:'#f7f1ea', tan:'#c27a40', poten:'#f7f1ea', oog:'#c08a3a', veer:'#f7f1ea'}}
    },
    over:'Een herdershond uit Amerika: superslim, supersnel en altijd aan. Wil een baan en een baas die met hem werkt.',
    let:['Heel veel beweging EN hersenwerk nodig, anders verzint hij zelf iets (slopen!).','Leert heel snel: kunstjes, behendigheid, alles.','Hoedt: hapt in de hielen van kinderen, fietsers en joggers. Dat moet je hem afleren.','Gevoelig: werkt het best met rustige, vriendelijke training.','Vaak het MDR1-gendefect: sommige medicijnen (zoals ivermectine) zijn gevaarlijk. Altijd melden bij de dierenarts.','Lange vacht: veel borstelen.']
  },
  tekkel: {
    naam:'Tekkel', kort:'tekkel', em:'🌭', volw:9, start:2.2, leeftijd:'12 tot 16 jaar', prijs:1100, voerMaand:20,
    e:{energie:3, hoofd:3, leer:2, koppig:5, vacht:1, eetlust:4, blaf:5, jacht:4, groot:1},
    vorm:{poot:.42, lijf:1.38, kop:.9, snuit:15, oor:'lang', staart:'dun', dik:.95, vacht:'kort'},
    kleuren:{
      rd:{naam:'Rood', c:{patroon:'effen', basis:'#b0532a', poten:'#b0532a'}},
      zt:{naam:'Zwart met bruin', c:{patroon:'tan', basis:'#221d1b', tan:'#b8703a', poten:'#b8703a', poten2:'#8a5228'}}
    },
    over:'Klein, dapper en heel eigenwijs. Gefokt om in dassenholen te kruipen. Blaft graag en hard.',
    let:['Lange rug, korte pootjes: niet van de bank springen, trap liever niet. Til hem op (met steun onder de billen).','Heel eigenwijs: zindelijk maken en kunstjes duren langer. Veel geduld en snoepjes.','Blaft veel en hard voor zo\'n kleine hond.','Jager en graver: snuffelt en graaft graag.','Te dik is extra gevaarlijk voor zijn rug: let op snoepjes.','Korte vacht: weinig borstelen.']
  },
  corgi: {
    naam:'Welsh corgi', kort:'corgi', em:'👑', volw:12, start:3, leeftijd:'12 tot 14 jaar', prijs:1500, voerMaand:25, oud:true,
    e:{energie:4, hoofd:4, leer:4, koppig:3, vacht:4, eetlust:5, blaf:4, jacht:2, groot:1},
    vorm:{poot:.52, lijf:1.2, kop:1.02, snuit:12, oor:'groot', pupOor:'knik', staart:'kort', dik:1.08, vacht:'kort'},
    kleuren:{
      rw:{naam:'Rood met wit', c:{patroon:'witborst', basis:'#d27b3a', wit:'#fbf5ec', poten:'#fbf5ec'}},
      tr:{naam:'Driekleur', c:{patroon:'zadel', basis:'#c47a3c', zadel:'#231d1a', wit:'#fbf5ec', poten:'#fbf5ec', staart:'#231d1a'}}
    },
    over:'Een koeienhoeder uit Wales, met korte pootjes en een groot hart. De lievelingshond van de Engelse koningin.',
    let:['Hoedt: wil koeien (en kinderen) bij elkaar drijven en hapt in hielen.','Slim en leert graag, maar heeft een eigen mening.','Altijd honger: wordt snel te dik, en dat is slecht voor zijn lange rug.','Lange rug, korte pootjes: niet van hoogtes springen.','Verhaart verrassend veel (dubbele vacht).','Blaft graag.']
  },
  berner: {
    naam:'Berner sennen', kort:'berner', em:'🏔️', volw:45, start:7, leeftijd:'8 tot 10 jaar', prijs:1600, voerMaand:70,
    e:{energie:3, hoofd:3, leer:4, koppig:2, vacht:5, eetlust:4, blaf:2, jacht:1, groot:5},
    vorm:{poot:1.0, lijf:1.12, kop:1.12, snuit:13, oor:'hang', staart:'pluim', dik:1.15, vacht:'lang'},
    kleuren:{
      dk:{naam:'Klassiek driekleur', c:{patroon:'berner', basis:'#1d1a19', tan:'#a8542a', wit:'#f6f2ea', poten:'#a8542a', staart:'#1d1a19'}},
      bb:{naam:'Driekleur, brede bles', c:{patroon:'berner', basis:'#211d1b', tan:'#b0602f', wit:'#faf6ee', poten:'#b0602f', staart:'#211d1b', breed:1}}
    },
    over:'Een grote, zachte boerderijhond uit de Zwitserse bergen. Vroeger trok hij karren met melkbussen. Superlief en geduldig met kinderen.',
    let:['Wordt groot en zwaar (40 tot 50 kilo). Als pup heel voorzichtig met lange wandelingen, springen en traplopen: hij groeit tot hij 2 jaar is.','Altijd zwart, roestbruin en wit. Het verschil zit in hoeveel wit hij heeft.','Dikke lange vacht: verhaart veel, vaak borstelen.','Kan slecht tegen warmte: op hete dagen alleen vroeg of laat wandelen.','Rustig, lief en trouw. Wil altijd bij zijn gezin zijn, niet de hele dag alleen.','Groot ras: rust rond het eten (maagtorsie).','Leeft helaas korter dan veel andere honden: 8 tot 10 jaar.']
  }
};
const RAS_IDS = ['herder','husky','golden','aussie','tekkel','berner'];
// oude rassen: niet meer te kiezen, maar een bestaande hond blijft speelbaar
const ALLE_IDS = [...RAS_IDS, 'corgi'];

// ---------- dagdelen ----------
const DAGDELEN = {
  ochtend:{naam:'Ochtend', em:'🌅', van:7, tot:12},
  middag:{naam:'Middag', em:'☀️', van:12, tot:17},
  avond:{naam:'Avond', em:'🌆', van:17, tot:22},
  nacht:{naam:'Nacht', em:'🌙', van:22, tot:7}
};
const DD = ['ochtend','middag','avond','nacht'];

// ---------- inentingen en dierenarts ----------
// leeftijd in dagen (pup komt op dag 56 = 8 weken)
const ENTINGEN = [
  {id:'e6', wk:6, naam:'Eerste puppy-enting', tegen:'hondenziekte, parvo en hepatitis', bij:'fokker'},
  {id:'e9', wk:9, naam:'Tweede puppy-enting', tegen:'parvo en de ziekte van Weil (leptospirose)'},
  {id:'e12', wk:12, naam:'Derde puppy-enting', tegen:'hondenziekte, parvo, hepatitis en de ziekte van Weil'},
  {id:'e64', wk:64, naam:'Herhaling na een jaar', tegen:'hondenziekte, parvo, hepatitis en de ziekte van Weil'}
];

// ---------- kunstjes ----------
const KUNSTJES = {
  naam:{naam:'Luisteren naar zijn naam', em:'👂', moeilijk:1, nut:'Kijkt op als je zijn naam zegt. De basis van alles.'},
  zit:{naam:'Zit', em:'🪑', moeilijk:1, nut:'Handig voor het eten, bij de stoep en als er bezoek komt.'},
  hier:{naam:'Hier komen', em:'📣', moeilijk:3, nut:'Het belangrijkste commando: zo haal je hem terug als er gevaar is.'},
  af:{naam:'Af (liggen)', em:'⬇️', moeilijk:2, nut:'Rustig gaan liggen.'},
  mand:{naam:'In je mand', em:'🧺', moeilijk:2, nut:'Rustig naar zijn plek gaan, bijvoorbeeld als jullie eten.'},
  lijn:{naam:'Netjes aan de lijn', em:'🦮', moeilijk:4, nut:'Niet trekken tijdens de wandeling.'},
  blijf:{naam:'Blijf', em:'✋', moeilijk:4, nut:'Blijven zitten, ook als jij wegloopt.'},
  los:{naam:'Los (iets loslaten)', em:'🦴', moeilijk:3, nut:'Iets uit zijn bek loslaten. Belangrijk als hij iets gevaarlijks pakt!'},
  poot:{naam:'Pootje geven', em:'🐾', moeilijk:2, nut:'Een leuk kunstje. Handig bij het nagels knippen.'},
  rol:{naam:'Rollen', em:'🔄', moeilijk:4, nut:'Een moeilijk kunstje, voor slimme honden.'}
};
const KUNST_IDS = Object.keys(KUNSTJES);

// ---------- spelletjes ----------
// per ras: hoe leuk (1-5)
const SPELLEN = {
  trek:{naam:'Touwtje trekken', em:'🪢', uitleg:'Trek mee, maar niet te hard. Hij mag ook eens winnen.', leuk:{herder:4, husky:5, golden:4, aussie:4, tekkel:4, corgi:4, berner:4}, druk:2},
  snuffel:{naam:'Snoepjes zoeken', em:'👃', uitleg:'Laat hem snuffelen en kijk wat hij ruikt. Goed voor zijn hersens.', leuk:{herder:5, husky:3, golden:4, aussie:4, tekkel:5, corgi:4, berner:4}, druk:1, hoofd:true},
  apport:{naam:'Bal rollen en terugbrengen', em:'🎾', uitleg:'Rol de bal zo dicht mogelijk bij de ring.', leuk:{herder:4, husky:2, golden:5, aussie:5, tekkel:2, corgi:4, berner:3}, druk:3},
  puzzel:{naam:'Volg het bekertje', em:'🧩', uitleg:'Een voerpuzzel: onder welk bekertje ligt het snoepje?', leuk:{herder:5, husky:3, golden:4, aussie:5, tekkel:4, corgi:5, berner:4}, druk:1, hoofd:true},
  ren:{naam:'Rennen op het veld', em:'🏃', uitleg:'Lekker hard rennen en botjes pakken. Wel kort houden.', leuk:{herder:4, husky:5, golden:3, aussie:5, tekkel:3, corgi:4, berner:2}, druk:5},
  stoei:{naam:'Wild stoeien met je handen', em:'🤼', uitleg:'Hij leert zo dat bijten in handen een spelletje is. Niet doen!', leuk:{herder:4, husky:4, golden:4, aussie:4, tekkel:4, corgi:4, berner:4}, druk:5, fout:true}
};

// ---------- spullen (voor de start) ----------
const SPULLEN = {
  bench:{naam:'Bench', em:'🏠', prijs:70, nodig:true, uitleg:'Een veilig hol om te slapen. Helpt bij zindelijk worden: een pup plast niet graag waar hij slaapt.'},
  mand:{naam:'Mand met kussen', em:'🧺', prijs:40, nodig:true, uitleg:'Een eigen rustige plek in de kamer, niet in de tocht.'},
  bakken:{naam:'Voer- en waterbak', em:'🥣', prijs:20, nodig:true, uitleg:'Altijd vers water!'},
  voer:{naam:'Puppyvoer (zelfde als bij de fokker)', em:'🍖', prijs:30, nodig:true, uitleg:'Begin met hetzelfde voer als bij de fokker. Wisselen doe je langzaam, anders krijgt hij diarree.'},
  tuig:{naam:'Tuigje en lijn', em:'🦮', prijs:35, nodig:true, uitleg:'Een tuigje drukt niet op zijn keel. Geen slipketting!'},
  speel:{naam:'Kauw- en speelgoed', em:'🦴', prijs:25, nodig:true, uitleg:'Een pup moet kauwen, zeker als zijn tanden wisselen. Liever op een kauwbot dan op je schoenen.'},
  borstel:{naam:'Borstel en kam', em:'🪮', prijs:20, nodig:true, uitleg:'Begin meteen met wennen aan borstelen.'},
  tand:{naam:'Hondentandenborstel + hondentandpasta', em:'🪥', prijs:10, uitleg:'Nooit tandpasta voor mensen gebruiken!'},
  zakjes:{naam:'Poepzakjes', em:'🛍️', prijs:5, nodig:true, uitleg:'Poep ruim je altijd op.'},
  snoep:{naam:'Trainingssnoepjes', em:'🍪', prijs:8, uitleg:'Kleine stukjes om te belonen. Tel ze mee bij zijn eten!'},
  kleed:{naam:'Kleedjes en geurverwijderaar', em:'🧽', prijs:15, uitleg:'Voor ongelukjes. Met een geurverwijderaar ruikt hij de plek niet meer en plast hij er niet nog eens.'},
  hekje:{naam:'Traphekje', em:'🚧', prijs:30, uitleg:'Zo kan je pup niet zelf de trap op en af. Goed voor de gewrichten (en voor tekkels en corgi\'s altijd).'},
  slipketting:{naam:'Slipketting', em:'⛓️', prijs:15, fout:true, uitleg:'Niet doen! Een slipketting trekt zijn keel dicht. Het LICG raadt het af.'},
  piepbal:{naam:'Klein balletje', em:'⚪', prijs:5, fout:true, uitleg:'Te klein: een (grote) hond kan hem inslikken en stikken. Kies speelgoed dat groter is dan zijn bek.'}
};
const SPUL_IDS = Object.keys(SPULLEN);

// ---------- ziektes / problemen ----------
const ZIEKTES = {
  diarree:{naam:'Diarree', teken:'Hij heeft dunne poep.', oorzaak:'Te snel ander voer, te veel snoepjes of iets vies opgegeten.', beh:'Een dag licht verteerbaar eten en veel water. Duurt het langer dan een dag of is hij suf? Naar de dierenarts.', kosten:45},
  wormen:{naam:'Wormen', teken:'Hij heeft een dikke buik en wil niet goed eten.', oorzaak:'Niet op tijd ontwormd.', beh:'Ontwormen. Pups elke maand tot 6 maanden, daarna 4 keer per jaar.', kosten:35},
  vlooien:{naam:'Vlooien', teken:'Hij krabt de hele tijd.', oorzaak:'Geen vlooienmiddel.', beh:'Een vlooienmiddel voor pups, en de mand goed wassen.', kosten:30},
  teek:{naam:'Teek', teken:'Er zit een bultje in zijn vacht...', oorzaak:'Wandelen door hoog gras.', beh:'Met een tekentang voorzichtig losdraaien. Na elke wandeling even nakijken.', kosten:0},
  oor:{naam:'Oorontsteking', teken:'Hij schudt met zijn kop en krabt aan zijn oor.', oorzaak:'Hangende oren worden warm en vochtig. Niet gecontroleerd.', beh:'Oordruppels van de dierenarts. Daarna elke week de oren controleren.', kosten:55},
  gewricht:{naam:'Pijn in zijn poten', teken:'Hij loopt een beetje mank na de wandeling.', oorzaak:'Te lang gewandeld, te wild gespeeld of te veel traplopen voor een pup.', beh:'Rust! Kortere wandelingen: ongeveer 10 minuten per maand dat hij oud is. Niet springen.', kosten:60},
  rug:{naam:'Rugpijn', teken:'Hij loopt met een bolle rug en piept als je hem optilt.', oorzaak:'Van de bank gesprongen of trap gelopen. Lange rug, korte pootjes!', beh:'Meteen naar de dierenarts en veel rust. Laat hem nooit meer van hoogtes springen.', kosten:90},
  dik:{naam:'Te dik', teken:'Je voelt zijn ribben niet meer.', oorzaak:'Te veel eten en snoepjes, te weinig beweging.', beh:'Snoepjes meetellen, voer afwegen, genoeg bewegen.', kosten:25},
  vergif:{naam:'Vergiftiging', teken:'Hij is suf en moet overgeven!', oorzaak:'Hij heeft chocolade, druiven of rozijnen gegeten.', beh:'Spoed! Meteen naar de dierenarts. Hij laat hem overgeven. Zet zulk eten altijd hoog weg.', kosten:150},
  maag:{naam:'Opgezwollen buik (maagtorsie)', teken:'Zijn buik is bol en hij probeert over te geven maar er komt niks uit!', oorzaak:'Wild gespeeld vlak na het eten. Grote honden met een diepe borst hebben dit risico.', beh:'Levensgevaarlijk: METEEN naar de dierenarts. Daarna: 1 uur voor en 2 uur na het eten rustig.', kosten:900}
};

// ---------- weetjes (worden vrijgespeeld) ----------
const WEETJES = {
  zindelijk:['Zindelijk maken','Neem je pup meteen naar buiten na het slapen, na het eten en na het spelen. En om de 1 à 2 uur. Plast hij buiten? Meteen belonen!'],
  ongeluk:['Ongelukje? Niet boos worden','Een pup begrijpt niet waarom je boos bent. Ruim het rustig op met een geurverwijderaar, en ga de volgende keer eerder naar buiten.'],
  nacht:['De eerste nachten','Laat je pup niet alleen beneden. Zet de bench naast je bed. Piept hij? Even geruststellen, en kort naar buiten om te plassen. Geen feestje!'],
  bench:['Waarom een bench?','Een hond plast niet graag in zijn eigen bed. In de bench leert hij het plasje op te houden. Maar: nooit urenlang opsluiten.'],
  slapen:['Slaap, slaap, slaap','Een pup slaapt 18 tot 20 uur per dag! Te weinig slaap maakt hem druk en bijterig, net als een moe kind.'],
  enten:['Inentingen','Een pup krijgt rond 6, 9 en 12 weken een enting tegen hondenziekte, parvo, hepatitis en de ziekte van Weil. Na een jaar komt er een herhaling, en de ziekte van Weil elk jaar.'],
  wormen:['Ontwormen','Tot 8 weken elke 2 weken (dat doet de fokker), van 8 weken tot 6 maanden elke maand, daarna 4 keer per jaar.'],
  chip:['Chip en registratie','Elke hond in Nederland heeft een chip. Als je een pup koopt, moet je hem binnen 14 dagen op jouw naam laten registreren. Anders kun je een boete krijgen.'],
  wandel:['Hoe ver mag een pup lopen?','Ongeveer 10 minuten per maand dat hij oud is, per wandeling. Een pup van 3 maanden: zo\'n 30 minuten. Liever vaak kort dan één keer lang.'],
  trap:['Traplopen','Een pup leert traplopen pas vanaf ongeveer 3 maanden, rustig en een paar treden. Kleine honden en tekkels draag je liever.'],
  maag:['Rust rond het eten','Grote honden kunnen een maagtorsie krijgen. Daarom: 1 uur voor en 2 uur na het eten niet wild spelen of rennen.'],
  eten:['Hoe vaak eten?','Een jonge pup eet 4 keer per dag, vanaf 3 maanden 3 keer, vanaf 6 maanden 2 keer.'],
  gif:['Gevaarlijk eten','Chocolade, druiven, rozijnen en gekookte botjes zijn gevaarlijk voor honden. Zet ze altijd hoog weg.'],
  socialisatie:['Socialiseren','Een pup moet van alles leren kennen: mensen, kinderen, andere honden, fietsen, de stofzuiger, de auto. Rustig en met iets lekkers. Doe dit minstens tot hij een half jaar oud is.'],
  bijten:['Puppybijten','Pups onderzoeken alles met hun tanden. Bijt hij in je hand? Stop het spel en geef hem een kauwspeeltje. Nooit terugbijten of slaan.'],
  tanden:['Tandenwissel','Tussen 4 en 6 maanden krijgt een pup zijn grote-hondentanden. Dan wil hij nog meer kauwen.'],
  belonen:['Belonen werkt','Honden leren het best als je goed gedrag beloont: met een snoepje, een blije stem of een spelletje. Straffen maakt ze bang.'],
  alleen:['Alleen thuis','Een pup kan eerst maar heel even alleen zijn. Oefen het rustig. Een volwassen hond mag hooguit 4 tot 6 uur alleen.'],
  vuurwerk:['Vuurwerk','Veel honden zijn bang voor vuurwerk. Ga op oudejaarsdag overdag lang wandelen op een rustige plek, en daarna alleen nog kort, aan de lijn. Doe de gordijnen op tijd dicht, zet muziek aan en geef iets om op te kauwen. Je hond mag zelf kiezen waar hij gaat liggen, ook bij jou.'],
  kerst:['Veilig Kerstmis','Chocolade, druiven en rozijnen zijn giftig voor honden. Dus geen kerstkransjes en geen kerstbrood! Ook planten als kerstster, hulst en maretak zijn giftig. Hang breekbare ballen hoog in de boom.'],
  winter:['Sneeuw en kou','Spoel na een winterwandeling de poten af met lauw water en droog ze goed. Strooizout prikt en is ongezond om op te likken. Van veel sneeuw eten krijgt een hond diarree. En loop nooit met je hond op het ijs. Rilt je pup, ga dan naar binnen.'],
  poep:['Poep opruimen','Poep ruim je altijd op met een zakje. Dat is netjes, en in veel gemeenten verplicht.'],
  kunstje:['Kort trainen','Train een pup maar een paar minuten tegelijk. Stop als het nog leuk is!'],
  hond2:['Hondenbelasting','In veel gemeenten betaal je elk jaar hondenbelasting. Hoeveel verschilt per gemeente.'],
  zomer:['Warmte','Honden kunnen niet zweten zoals wij. Laat nooit een hond in een warme auto. Husky\'s hebben het extra snel te warm.'],
  mdr1:['MDR1','Australian shepherds en collies hebben vaak een gendefect (MDR1). Sommige medicijnen, zoals ivermectine, zijn dan gevaarlijk. Vertel dit altijd aan de dierenarts.', ['aussie']],
  rug:['Lange rug','Tekkels en corgi\'s hebben een lange rug en korte pootjes. Springen van de bank en traplopen kan hun rug beschadigen.', ['tekkel','corgi']],
  oren:['Herderoren','Bij een herderpup staan de oren nog niet. Die gaan meestal tussen 4 en 6 maanden rechtop.', ['herder']],
  hoeden:['Hoeden','Herdershonden zoals aussies en corgi\'s willen kuddes bij elkaar drijven. Bij gebrek aan schapen doen ze het bij kinderen: happen in je hielen!', ['aussie','corgi']],
  ontsnap:['Ontsnappingskunstenaar','Een husky graaft onder het hek door of springt eroverheen. En als hij los is, rent hij weg. Bijna nooit loslaten!', ['husky']],
  apport:['Retriever','Retriever komt van "retrieve": terughalen. Golden retrievers zijn gefokt om geschoten eenden uit het water te halen.', ['golden']],
  berner:['Trekhond uit de bergen','Berner sennen komen uit Bern in Zwitserland. Ze trokken karren met melk en kaas naar de markt. Sommige berners doen nu nog "trekhondsport", maar pas als ze volgroeid zijn!', ['berner']],
  hitte:['Grote hond, dikke vacht','Een berner kan slecht tegen warmte. Op hete dagen wandel je vroeg in de ochtend of laat op de avond, en zorg je voor schaduw en water.', ['berner']],
  groei:['Langzaam groeien','Grote honden groeien lang: een berner is pas rond 2 jaar volgroeid. Tot die tijd geen lange wandelingen, niet springen en weinig traplopen. Zo blijven zijn heupen en ellebogen gezond.', ['berner','herder']],
  das:['Dassenhond','"Dachshund" (tekkel in het Duits) betekent dassenhond. Tekkels werden gefokt om dassen uit hun hol te halen.', ['tekkel']]
};

// ---------- weet jij het? ----------
const VRAGEN = [
  ['Wanneer neem je een pup mee naar buiten om te plassen?', ['Alleen \'s ochtends en \'s avonds','Na slapen, eten en spelen, en om de 1-2 uur','Als hij blaft'], 1, 'Een jonge pup kan zijn plas nog niet lang ophouden.'],
  ['Je pup plast in de kamer. Wat doe je?', ['Zijn neus erin duwen','Hard "NEE!" roepen','Rustig opruimen met geurverwijderaar'], 2, 'Boos worden helpt niet: dan gaat hij stiekem plassen.'],
  ['Hoe lang mag een pup van 4 maanden ongeveer wandelen (per keer)?', ['10 minuten','40 minuten','2 uur'], 1, 'Ongeveer 10 minuten per maand oud.'],
  ['Wat is gevaarlijk voor honden?', ['Druiven en chocolade','Wortel','Hondenbrokjes'], 0, 'Chocolade, druiven en rozijnen zijn giftig voor honden.'],
  ['Hoe vaak eet een pup van 10 weken?', ['1 keer per dag','2 keer per dag','4 keer per dag'], 2, 'Jonge pups eten 4 keer per dag, vanaf 3 maanden 3 keer.'],
  ['Binnen hoeveel dagen moet je de chip op jouw naam zetten?', ['14 dagen','1 jaar','Dat hoeft niet'], 0, 'Doe je het niet, dan kun je een boete krijgen.'],
  ['Hoeveel uur slaapt een pup per dag?', ['8 uur','12 uur','18 tot 20 uur'], 2, 'Pups hebben heel veel slaap nodig.'],
  ['Welke enting moet elk jaar opnieuw?', ['De ziekte van Weil','Parvo','Geen enkele'], 0, 'Weil (leptospirose) elk jaar; de andere meestal om de 3 jaar.'],
  ['Je pup bijt in je hand tijdens het spelen. Wat doe je?', ['Terugbijten','Spel stoppen en een kauwspeeltje geven','Hem een tik geven'], 1, 'Zo leert hij: tanden in handen = spel voorbij.'],
  ['Wanneer speel je NIET wild met een grote hond?', ['Vlak voor en na het eten','In de tuin','In de middag'], 0, 'Kans op maagtorsie. 1 uur voor en 2 uur na het eten rustig aan.'],
  ['Welke tandpasta gebruik je voor je hond?', ['Gewoon die van mij','Speciale hondentandpasta','Geen, poetsen hoeft niet'], 1, 'Tandpasta voor mensen is niet goed voor honden.'],
  ['Hoe lang mag een volwassen hond ongeveer alleen thuis zijn?', ['Een hele dag','Hooguit 4 tot 6 uur','Een weekend'], 1, 'Honden zijn groepsdieren. Een pup nog veel korter!'],
  ['Waarom moet een tekkel niet van de bank springen?', ['Dan wordt hij moe','Zijn lange rug kan kapot gaan','Dat mag gewoon'], 1, 'Tekkels en corgi\'s hebben een lange rug.'],
  ['Waarom is een husky vaak aan de lijn?', ['Hij is bang','Hij rent weg en jaagt','Dat is de wet'], 1, 'Husky\'s zijn eigenwijs en hebben een sterke jachtdrift.'],
  ['Wat betekent "hoeden"?', ['Een hoedje opzetten','Dieren bij elkaar drijven','Heel hard blaffen'], 1, 'Aussies en corgi\'s zijn hoedende honden.'],
  ['Wat helpt het best bij leren?', ['Straffen','Belonen als hij iets goed doet','Heel lang oefenen'], 1, 'Kort oefenen en belonen.'],
  ['Wat is goed speelgoed voor een pup?', ['Een klein balletje','Een stevig kauwspeeltje','Een oude schoen'], 1, 'Een klein balletje kan hij inslikken. Met een oude schoen leert hij dat schoenen speelgoed zijn.'],
  ['Hoe vaak ontworm je een pup tussen 8 weken en 6 maanden?', ['Elke maand','Eén keer','Nooit'], 0, 'Daarna 4 keer per jaar.'],
  ['Wanneer staan de oren van een herderpup rechtop?', ['Meteen bij de geboorte','Tussen 4 en 6 maanden','Nooit'], 1, 'Tot die tijd flapperen ze nog.'],
  ['Hoe laat je een bange pup kennis maken met de stofzuiger?', ['Meteen naast hem aanzetten','Op afstand, rustig, met iets lekkers','Helemaal nooit'], 1, 'Langzaam wennen heet socialiseren.']
];

// ---------- wandel-ontmoetingen (socialisatie) ----------
const ONTMOETINGEN = [
  {id:'fiets', t:'Er komt een fietser voorbij.', ok:'Je laat hem rustig kijken en geeft een snoepje. Fietsers zijn niet eng.', ras:{aussie:'Hij wil er achteraan om te hoeden! Je roept zijn naam en beloont als hij naar jou kijkt.', corgi:'Hij wil in de hielen happen! Je leidt hem af met een snoepje.'}},
  {id:'hond', t:'Een andere hond komt eraan.', ok:'Je laat ze even rustig snuffelen, aan de lijn. Geen wild stoeien met een grote hond als hij nog pup is.'},
  {id:'kat', t:'Er zit een kat op een muurtje!', ok:'Hij trekt aan de lijn. Je loopt rustig door.', ras:{husky:'Hij wil er als een gek achteraan! Gelukkig zit hij aan de lijn. Een husky jaagt op katten.', tekkel:'Hij blaft heel hard naar de kat. Echte jager!'}},
  {id:'kind', t:'Er komen kinderen naar hem toe.', ok:'Je vraagt of ze rustig willen aaien, één voor één. Goed voor zijn socialisatie!', ras:{herder:'Hij is wat waakzaam en blaft. Je laat hem rustig wennen, met iets lekkers.'}},
  {id:'auto', t:'Er rijdt een grote vuilniswagen langs. Heel hard!', ok:'Hij schrikt. Je blijft zelf rustig en geeft een snoepje. Zo leert hij: harde geluiden zijn niet eng.'},
  {id:'eend', t:'Er zwemmen eenden in de sloot.', ok:'Hij kijkt nieuwsgierig.', ras:{golden:'Hij wil het water in! Een golden is dol op water.', husky:'Hij wil erop jagen. Lijn goed vast!'}},
  {id:'post', t:'De postbode loopt langs met een grote tas.', ok:'Hij snuffelt aan zijn schoenen.', ras:{herder:'Hij blaft en gromt een beetje. Waakhond! Rustig laten wennen.'}},
  {id:'paraplu', t:'Iemand klapt een paraplu open.', ok:'Hij schrikt en springt weg. Je laat hem er rustig aan snuffelen.'}
];
