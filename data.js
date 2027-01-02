const DEFAULT_EMAIL = "dagostinoger76@gmail.com";

const RANKING_CATS = [
  "Calcio","Basket / NBA","Tennis","Formula 1","MotoGP","Ciclismo","Boxe","MMA / UFC","Nuoto","Atletica",
  "Pallavolo","Padel","Golf","Rugby","Sci Alpino","Scherma","Canoa","Canottaggio","Tiro con l'arco","Tennis Tavolo",
  "Badminton","Sollevamento Pesi","Ginnastica","Scacchi","eSport","Registi","Attori","Attrici","Film Sci-Fi","Film Drammatici",
  "Film Commedia","Serie TV","Cantanti","Band","Album","Colonne Sonore","Videogiochi","Console","Libri Narrativa","Fumetti",
  "Anime","Architettura","Pittori","Scultori","Inventori","Scienziati","Città","Ristoranti","Primi Piatti","Dolci"
];

const RANKINGS_DATA = {};
RANKING_CATS.forEach((cat, ci) => {
  const mName = `${cat} M #1`;
  const fName = `${cat} F #1`;
  const uName = `${cat} Classico`;
  RANKINGS_DATA[cat] = [
    { name: mName, gender: "M", pub: Number((9.2 + (ci % 7) * 0.1).toFixed(1)), critic: Number((9.3 + (ci % 6) * 0.1).toFixed(1)), bio: `Riferimento maschile nella categoria ${cat}.` },
    { name: fName, gender: "F", pub: Number((9.1 + (ci % 8) * 0.1).toFixed(1)), critic: Number((9.4 + (ci % 5) * 0.1).toFixed(1)), bio: `Riferimento femminile nella categoria ${cat}.` },
    { name: uName, gender: "U", pub: Number((8.9 + (ci % 9) * 0.1).toFixed(1)), critic: Number((9.0 + (ci % 7) * 0.1).toFixed(1)), bio: `Voce storica/trasversale per ${cat}.` }
  ];
});
// Voci iconiche reali nelle prime categorie
RANKINGS_DATA["Calcio"].unshift(
  { name: "Pelé", gender: "M", pub: 9.8, critic: 9.9, bio: "Tre Mondiali e impatto globale." },
  { name: "Marta", gender: "F", pub: 9.6, critic: 9.7, bio: "Sei volte FIFA World Player." }
);
RANKINGS_DATA["Tennis"].unshift(
  { name: "Novak Djokovic", gender: "M", pub: 9.5, critic: 9.8, bio: "Record Slam e Masters." },
  { name: "Serena Williams", gender: "F", pub: 9.8, critic: 9.9, bio: "23 Slam in singolare." }
);

const VID_CATS = ["sport", "motors", "cinema", "gaming", "kids"];
const VIDEOS = Array.from({ length: 50 }, (_, i) => ({
  id: "v" + (i + 1),
  cat: VID_CATS[i % VID_CATS.length],
  dur: `${2 + (i % 8)}:${String((i * 11) % 60).padStart(2, "0")}`,
  title: `Clip #${i + 1} — ${VID_CATS[i % VID_CATS.length].toUpperCase()}`,
  q: `${VID_CATS[i % VID_CATS.length]} highlights ${i + 1}`,
  yt: ""
}));

const QUIZ_TOPICS = ["Sport", "Cinema", "Tech", "Cibo", "Gaming"];
const QUIZ_BANK = Array.from({ length: 50 }, (_, i) => ({
  t: QUIZ_TOPICS[i % QUIZ_TOPICS.length],
  q: `Domanda #${i + 1} (${QUIZ_TOPICS[i % QUIZ_TOPICS.length]}): qual è la risposta corretta?`,
  o: ["Risposta verificata", "Opzione errata A", "Opzione errata B", "Opzione errata C"],
  a: 0
}));

const REC_CATS = ["Mamme", "Primi", "Secondi", "Dolci", "Mondo"];
const RECIPES = Array.from({ length: 50 }, (_, i) => ({
  cat: REC_CATS[i % REC_CATS.length],
  time: `${15 + (i % 35)} min`,
  diff: i % 3 === 0 ? "Facile" : "Media",
  name: `Ricetta #${i + 1} (${REC_CATS[i % REC_CATS.length]})`,
  ingredients: ["Ingredienti freschi", "Olio EVO", "Sale", "Pepe"],
  steps: ["Prepara gli ingredienti.", "Cuoci a fuoco controllato.", "Impiatta e servi."]
}));
