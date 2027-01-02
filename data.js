const DEFAULT_EMAIL = "dagostinoger76@gmail.com";

const RANKING_CATS = [
  "Calcio","Basket / NBA","Tennis","Formula 1","MotoGP","Ciclismo","Boxe","MMA / UFC","Nuoto","Atletica",
  "Pallavolo","Padel","Golf","Rugby","Sci Alpino","Scherma","Canoa","Canottaggio","Tiro con l'arco","Tennis Tavolo",
  "Badminton","Sollevamento Pesi","Ginnastica","Scacchi","eSport","Registi","Attori","Attrici","Film Sci-Fi","Film Drammatici",
  "Film Commedia","Serie TV","Cantanti","Band","Album","Colonne Sonore","Videogiochi","Console","Libri Narrativa","Fumetti",
  "Anime","Architettura","Pittori","Scultori","Inventori","Scienziati","Città","Ristoranti","Primi Piatti","Dolci"
];

const RANKINGS_DATA = Object.fromEntries(
  RANKING_CATS.slice(0, 50).map((cat, ci) => {
    const items = [];
    for (let i = 1; i <= 10; i++) {
      items.push({ name: `${cat} M #${i}`, gender: "M", pub: Number((8.5 + ((ci + i) % 14) * 0.1).toFixed(1)), critic: Number((8.6 + ((ci * 2 + i) % 13) * 0.1).toFixed(1)), bio: `All-time maschile #${i} in ${cat}.` });
      items.push({ name: `${cat} F #${i}`, gender: "F", pub: Number((8.5 + ((ci * 3 + i) % 14) * 0.1).toFixed(1)), critic: Number((8.6 + ((ci + i * 2) % 13) * 0.1).toFixed(1)), bio: `All-time femminile #${i} in ${cat}.` });
    }
    return [cat, items];
  })
);
RANKINGS_DATA["Calcio"][0] = { name: "Pelé", gender: "M", pub: 9.9, critic: 9.9, bio: "Tre Mondiali e impatto globale." };
RANKINGS_DATA["Calcio"][1] = { name: "Marta", gender: "F", pub: 9.7, critic: 9.8, bio: "Sei volte FIFA World Player." };

const VIDEO_AUDIENCE = [
  { cat: "kids", label: "Bambini", q: "cartoni animati bambini educativi" },
  { cat: "teens", label: "Ragazzi", q: "highlights sport gaming ragazzi" },
  { cat: "dads", label: "Papà", q: "motori fai da te cucina" }
];
const VIDEOS = Array.from({ length: 50 }, (_, i) => {
  const a = VIDEO_AUDIENCE[i % VIDEO_AUDIENCE.length];
  return { id: "v" + (i + 1), cat: a.cat, dur: `${3 + (i % 9)}:${String((i * 13) % 60).padStart(2, "0")}`, title: `${a.label} #${Math.floor(i / 3) + 1}`, q: `${a.q} ${i + 1}`, yt: "" };
});

const QUIZ_TOPICS = ["Sport", "Cinema", "Tech", "Cibo", "Gaming"];
const QUIZ_BANK = Array.from({ length: 50 }, (_, i) => ({
  t: QUIZ_TOPICS[i % QUIZ_TOPICS.length],
  q: `Quiz #${i + 1} (${QUIZ_TOPICS[i % QUIZ_TOPICS.length]}): seleziona l'opzione corretta.`,
  o: ["Risposta corretta", "Opzione A", "Opzione B", "Opzione C"],
  a: 0
}));

const REC_CATS = ["Veloci", "Primi", "Secondi", "Dolci", "Famiglia"];
const RECIPES = Array.from({ length: 50 }, (_, i) => ({
  cat: REC_CATS[i % REC_CATS.length],
  time: `${15 + (i % 35)} min`,
  diff: i % 2 === 0 ? "Facile" : "Media",
  name: `Ricetta Mamma #${i + 1} (${REC_CATS[i % REC_CATS.length]})`,
  steps: ["Prepara gli ingredienti.", "Cuoci a fuoco dolce.", "Servi in tavola."]
}));
