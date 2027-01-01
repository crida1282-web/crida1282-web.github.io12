const DEFAULT_EMAIL = "dagostinoger76@gmail.com";

const GOAT_SEED = {
  "Calcio GOAT": ["Pelé","Diego Armando Maradona","Lionel Messi","Cristiano Ronaldo","Johan Cruyff","Zinedine Zidane","Ronaldo Nazário","Franz Beckenbauer","Alfredo Di Stéfano","Paolo Maldini"],
  "Tennis GOAT": ["Novak Djokovic","Roger Federer","Rafael Nadal","Pete Sampras","Björn Borg","Rod Laver","John McEnroe","Andre Agassi","Jimmy Connors","Ivan Lendl"],
  "F1 Piloti GOAT": ["Michael Schumacher","Lewis Hamilton","Ayrton Senna","Alain Prost","Juan Manuel Fangio","Max Verstappen","Sebastian Vettel","Niki Lauda","Jim Clark","Jackie Stewart"],
  "NBA GOAT": ["Michael Jordan","LeBron James","Kareem Abdul-Jabbar","Bill Russell","Magic Johnson","Larry Bird","Tim Duncan","Kobe Bryant","Shaquille O'Neal","Stephen Curry"],
  "Pizza GOAT": ["Margherita","Marinara","Napoli Classica","Quattro Formaggi","Capricciosa","Diavola","Bufalina","Cosacca","Ortolana","Boscaiola"],
  "Pasta GOAT": ["Carbonara","Cacio e Pepe","Amatriciana","Ragù alla Bolognese","Pesto alla Genovese","All'Assassina","Puttanesca","Norma","Vongole","Gricia"],
  "Dolci GOAT": ["Tiramisù","Cannolo Siciliano","Crème Brûlée","Sachertorte","Cheesecake","Gelato Artigianale","Sfogliatella","Croissant","Baklava","Pavlova"],
  "Street Food GOAT": ["Tacos al Pastor","Ramen","Baozi","Falafel","Pho","Banh Mi","Empanada","Arancino","Gyros","Döner"],
  "Carni & Arrosti GOAT": ["Bistecca alla Fiorentina","Asado","Brisket","Peking Duck","Tonkatsu","Char Siu","Coq au Vin","Sauerbraten","Picanha","Ossobuco"],
  "Formaggi GOAT": ["Parmigiano Reggiano","Pecorino Romano","Gorgonzola","Roquefort","Brie de Meaux","Comté","Gruyère","Camembert","Manchego","Taleggio"]
};

const EXTRA_GOAT_POOLS = {
  sport: ["Muhammad Ali","Usain Bolt","Simone Biles","Michael Phelps","Eddy Merckx","Wayne Gretzky","Tom Brady","Tiger Woods","Nadia Comăneci","Carl Lewis"],
  cinema: ["Christopher Nolan","Stanley Kubrick","Alfred Hitchcock","Akira Kurosawa","Steven Spielberg","Martin Scorsese","Federico Fellini","Ingmar Bergman","Hayao Miyazaki","Quentin Tarantino"],
  music: ["Johann Sebastian Bach","Wolfgang Amadeus Mozart","Ludwig van Beethoven","The Beatles","Bob Dylan","David Bowie","Prince","Aretha Franklin","Miles Davis","Freddie Mercury"],
  food: ["Tartufo Bianco","Zafferano","Olio EVO","Cioccolato Fondente","Vaniglia Bourbon","Matcha","Wasabi","Miso","Cardamomo","Pepe di Sichuan"]
};

const EXTRA_CAT_NAMES = [
  "MotoGP GOAT","Boxe GOAT","Atletica GOAT","Ciclismo GOAT","Golf GOAT","NFL GOAT","Hockey GOAT","Nuoto GOAT","Scacchi GOAT","MMA GOAT",
  "Attori GOAT","Attrici GOAT","Registi GOAT","Compositori OST GOAT","Cantanti GOAT","Chitarristi GOAT","Pianisti GOAT","Batteristi GOAT","Scrittori GOAT","Poeti GOAT",
  "Scienziati GOAT","Inventori GOAT","Game Designer GOAT","FPS GOAT","RPG GOAT","Platform GOAT","Strategici GOAT","Picchiaduro GOAT","Indie GOAT","Hardware GOAT",
  "Vini GOAT","Birre GOAT","Caffè GOAT","Tè GOAT","Cocktail GOAT","Pane GOAT","Zuppe GOAT","Salse GOAT","Frutta GOAT","Spezie GOAT"
];

const RANKING_CATS = Object.keys(GOAT_SEED).concat(EXTRA_CAT_NAMES);
const RANKINGS_DATA = {};

RANKING_CATS.forEach((cat, ci) => {
  const names = GOAT_SEED[cat] || Array.from({ length: 10 }, (_, i) => {
    const isFood = ["Vini","Birre","Caffè","Tè","Cocktail","Pane","Zuppe","Salse","Frutta","Spezie"].some((k) => cat.includes(k));
    const pool = isFood ? EXTRA_GOAT_POOLS.food : (ci % 3 === 0 ? EXTRA_GOAT_POOLS.sport : ci % 3 === 1 ? EXTRA_GOAT_POOLS.cinema : EXTRA_GOAT_POOLS.music);
    return `${pool[(ci + i) % pool.length]} · ${cat.replace(" GOAT", "")} #${i + 1}`;
  });
  RANKINGS_DATA[cat] = names.slice(0, 10).map((name, i) => ({
    name,
    critic: Number((9.95 - i * 0.12).toFixed(2)),
    pub: Number((9.98 - i * 0.1).toFixed(2)),
    desc: `#${i + 1} All-Time · ${cat}`
  }));
});

const VCATS = ["sport","motors","cinema","gaming","kids"];
const VIDEOS = Array.from({ length: 50 }, (_, i) => {
  const cat = VCATS[i % VCATS.length];
  return {
    id: `vid_${i + 1}`,
    cat,
    dur: `${3 + (i % 12)}:${String((i * 19) % 60).padStart(2, "0")}`,
    title: `Video #${i + 1} — ${cat.toUpperCase()} GOAT`,
    q: `${cat} greatest of all time ${i + 1}`,
    yt: i === 0 ? "aqz-KE-bpKQ" : ""
  };
});

const QTOPICS = ["Sport","Cinema","Tech","Cibo","Gaming"];
const QUIZ_BASE = [
  { t: "Sport", q: "Chi ha vinto più Palloni d'Oro nella storia del calcio?", o: ["Lionel Messi","Michel Platini","Marco van Basten","Johan Cruyff"], a: 0 },
  { t: "Cibo", q: "Quale formaggio è tipico della Carbonara?", o: ["Gorgonzola","Pecorino Romano","Asiago","Fontina"], a: 1 },
  { t: "Tech", q: "Quale protocollo è alla base del routing Internet?", o: ["FTP","SMTP","TCP/IP","SSH"], a: 2 },
  { t: "Gaming", q: "In che anno è uscito l'originale DOOM?", o: ["1988","1991","1993","1997"], a: 2 },
  { t: "Cinema", q: "Chi ha diretto 2001: Odissea nello spazio?", o: ["Ridley Scott","Stanley Kubrick","Steven Spielberg","George Lucas"], a: 1 }
];
const QUIZ_BANK = Array.from({ length: 50 }, (_, i) =>
  i < QUIZ_BASE.length ? QUIZ_BASE[i] : {
    t: QTOPICS[i % QTOPICS.length],
    q: `Domanda GOAT #${i + 1} (${QTOPICS[i % QTOPICS.length]})`,
    o: ["Scelta 1","Scelta 2","Scelta 3","Scelta 4"],
    a: (i * 3 + 1) % 4
  }
);

const RCATS = ["Mamme","Primi","Secondi","Dolci","Mondo"];
const RECIPES = Array.from({ length: 50 }, (_, i) => ({
  name: i === 0 ? "Carbonara Classica" : i === 1 ? "Pizza Margherita" : i === 2 ? "Tiramisù" : `Ricetta #${i + 1}`,
  cat: RCATS[i % RCATS.length],
  time: `${15 + (i % 4) * 10} min`,
  steps: ["Prepara ingredienti freschi.","Cuoci a fuoco controllato.","Impiatta e servi."]
}));
