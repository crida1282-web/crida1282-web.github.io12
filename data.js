const DEFAULT_EMAIL = "dagostinoger76@gmail.com";

const GOAT_SEED = {
  "Calcio GOAT": ["Pelé","Diego Armando Maradona","Lionel Messi","Cristiano Ronaldo","Johan Cruyff","Zinedine Zidane","Ronaldo Nazário","Franz Beckenbauer","Alfredo Di Stéfano","Paolo Maldini"],
  "Tennis GOAT": ["Novak Djokovic","Roger Federer","Rafael Nadal","Pete Sampras","Björn Borg","Rod Laver","John McEnroe","Andre Agassi","Jimmy Connors","Ivan Lendl"],
  "F1 Piloti GOAT": ["Michael Schumacher","Lewis Hamilton","Ayrton Senna","Alain Prost","Juan Manuel Fangio","Max Verstappen","Sebastian Vettel","Niki Lauda","Jim Clark","Jackie Stewart"],
  "NBA GOAT": ["Michael Jordan","LeBron James","Kareem Abdul-Jabbar","Bill Russell","Magic Johnson","Larry Bird","Tim Duncan","Kobe Bryant","Shaquille O'Neal","Stephen Curry"],
  "MotoGP GOAT": ["Valentino Rossi","Giacomo Agostini","Marc Márquez","Mick Doohan","Mike Hailwood","Jorge Lorenzo","Casey Stoner","Eddie Lawson","Wayne Rainey","Angel Nieto"],
  "Boxe GOAT": ["Muhammad Ali","Sugar Ray Robinson","Joe Louis","Floyd Mayweather Jr.","Manny Pacquiao","Mike Tyson","Henry Armstrong","Roberto Durán","Rocky Marciano","George Foreman"],
  "Atletica GOAT": ["Usain Bolt","Carl Lewis","Jesse Owens","Paavo Nurmi","Emil Zátopek","Haile Gebrselassie","Eliud Kipchoge","Sergei Bubka","Edwin Moses","Jackie Joyner-Kersee"],
  "Ciclismo GOAT": ["Eddy Merckx","Bernard Hinault","Jacques Anquetil","Miguel Induráin","Fausto Coppi","Gino Bartali","Tadej Pogačar","Chris Froome","Greg LeMond","Sean Kelly"],
  "Golf GOAT": ["Jack Nicklaus","Tiger Woods","Ben Hogan","Sam Snead","Bobby Jones","Arnold Palmer","Gary Player","Tom Watson","Phil Mickelson","Seve Ballesteros"],
  "NFL GOAT": ["Tom Brady","Jerry Rice","Lawrence Taylor","Jim Brown","Joe Montana","Walter Payton","Reggie White","Johnny Unitas","Peyton Manning","Aaron Donald"],
  "Hockey GOAT": ["Wayne Gretzky","Mario Lemieux","Bobby Orr","Gordie Howe","Sidney Crosby","Jaromír Jágr","Maurice Richard","Patrick Roy","Dominik Hašek","Nicklas Lidström"],
  "Nuoto GOAT": ["Michael Phelps","Katie Ledecky","Mark Spitz","Ian Thorpe","Alexander Popov","Matt Biondi","Caeleb Dressel","Kristin Otto","Dawn Fraser","Ryan Lochte"],
  "Scacchi GOAT": ["Garry Kasparov","Magnus Carlsen","Bobby Fischer","José Raúl Capablanca","Anatoly Karpov","Alexander Alekhine","Mikhail Botvinnik","Emanuel Lasker","Viswanathan Anand","Paul Morphy"],
  "MMA GOAT": ["Jon Jones","Georges St-Pierre","Anderson Silva","Fedor Emelianenko","Demetrious Johnson","Khabib Nurmagomedov","José Aldo","Daniel Cormier","Israel Adesanya","Amanda Nunes"],
  "Attori GOAT": ["Marlon Brando","Daniel Day-Lewis","Robert De Niro","Al Pacino","Jack Nicholson","Laurence Olivier","Humphrey Bogart","Tom Hanks","Denzel Washington","Anthony Hopkins"],
  "Attrici GOAT": ["Meryl Streep","Katharine Hepburn","Bette Davis","Ingrid Bergman","Cate Blanchett","Frances McDormand","Audrey Hepburn","Julianne Moore","Kate Winslet","Judi Dench"],
  "Registi GOAT": ["Stanley Kubrick","Alfred Hitchcock","Akira Kurosawa","Steven Spielberg","Martin Scorsese","Federico Fellini","Ingmar Bergman","Francis Ford Coppola","Christopher Nolan","Hayao Miyazaki"],
  "Compositori OST GOAT": ["John Williams","Ennio Morricone","Hans Zimmer","Howard Shore","Bernard Herrmann","Max Steiner","Nino Rota","Joe Hisaishi","Jerry Goldsmith","Vangelis"],
  "Cantanti GOAT": ["Aretha Franklin","Freddie Mercury","Whitney Houston","Michael Jackson","Stevie Wonder","Marvin Gaye","Frank Sinatra","Elvis Presley","Beyoncé","Bob Dylan"],
  "Chitarristi GOAT": ["Jimi Hendrix","Jimmy Page","Eric Clapton","Jeff Beck","David Gilmour","Eddie Van Halen","B.B. King","Stevie Ray Vaughan","Paco de Lucía","Carlos Santana"],
  "Pianisti GOAT": ["Frédéric Chopin","Franz Liszt","Vladimir Horowitz","Arthur Rubinstein","Glenn Gould","Martha Argerich","Sergei Rachmaninoff","Art Tatum","Bill Evans","Oscar Peterson"],
  "Batteristi GOAT": ["John Bonham","Buddy Rich","Neil Peart","Keith Moon","Ginger Baker","Tony Williams","Elvin Jones","Stewart Copeland","Steve Gadd","Gene Krupa"],
  "Scrittori GOAT": ["William Shakespeare","Dante Alighieri","Lev Tolstoj","Fëdor Dostoevskij","Miguel de Cervantes","Gabriel García Márquez","Virginia Woolf","James Joyce","Omero","Franz Kafka"],
  "Poeti GOAT": ["Dante Alighieri","William Shakespeare","Omero","Johann Wolfgang von Goethe","Charles Baudelaire","Giacomo Leopardi","Emily Dickinson","Pablo Neruda","W.B. Yeats","Rainer Maria Rilke"],
  "Scienziati GOAT": ["Isaac Newton","Albert Einstein","Galileo Galilei","Charles Darwin","Marie Curie","Nikola Tesla","James Clerk Maxwell","Richard Feynman","Alan Turing","Louis Pasteur"],
  "Inventori GOAT": ["Leonardo da Vinci","Nikola Tesla","Thomas Edison","Alexander Graham Bell","Guglielmo Marconi","James Watt","Johannes Gutenberg","Wright Brothers","Tim Berners-Lee","Ada Lovelace"],
  "Game Designer GOAT": ["Shigeru Miyamoto","Hideo Kojima","Hidetaka Miyazaki","Sid Meier","John Carmack","Will Wright","Gabe Newell","Shinji Mikami","Fumito Ueda","Satoshi Tajiri"],
  "FPS GOAT": ["DOOM (1993)","Half-Life 2","Quake III Arena","Counter-Strike","Halo: Combat Evolved","Call of Duty 4: Modern Warfare","GoldenEye 007","BioShock","Portal 2","Titanfall 2"],
  "RPG GOAT": ["The Witcher 3","Baldur's Gate 3","Elden Ring","Chrono Trigger","Final Fantasy VII","The Elder Scrolls V: Skyrim","Mass Effect 2","Dark Souls","Planescape: Torment","Persona 5 Royal"],
  "Platform GOAT": ["Super Mario World","Super Mario 64","Celeste","Super Mario Bros. 3","Donkey Kong Country 2","Hollow Knight","Super Metroid","Sonic 3 & Knuckles","Rayman Legends","Mega Man X"],
  "Strategici GOAT": ["StarCraft: Brood War","Civilization VI","Age of Empires II","Command & Conquer: Red Alert","Heroes of Might and Magic III","XCOM 2","Total War: Rome","Warcraft III","Crusader Kings III","Europa Universalis IV"],
  "Picchiaduro GOAT": ["Street Fighter II","Tekken 3","Super Smash Bros. Melee","Mortal Kombat II","Street Fighter III: 3rd Strike","Guilty Gear Strive","Soulcalibur II","Marvel vs. Capcom 2","Dragon Ball FighterZ","Virtua Fighter 4"],
  "Indie GOAT": ["Hollow Knight","Celeste","Hades","Stardew Valley","Undertale","Outer Wilds","Disco Elysium","Cuphead","Inside","Balatro"],
  "Hardware GOAT": ["Sony PlayStation 2","Nintendo Entertainment System","Super Nintendo","Game Boy","PlayStation 1","PC (IBM Compatibile)","Xbox 360","Nintendo Switch","iPhone (2007)","Commodore 64"],
  "Pizza GOAT": ["Margherita","Marinara","Napoli Classica","Quattro Formaggi","Capricciosa","Diavola","Bufalina","Cosacca","Ortolana","Boscaiola"],
  "Pasta GOAT": ["Carbonara","Cacio e Pepe","Amatriciana","Ragù alla Bolognese","Pesto alla Genovese","All'Assassina","Puttanesca","Norma","Vongole","Gricia"],
  "Dolci GOAT": ["Tiramisù","Cannolo Siciliano","Crème Brûlée","Sachertorte","Cheesecake","Gelato Artigianale","Sfogliatella","Croissant","Baklava","Pavlova"],
  "Street Food GOAT": ["Tacos al Pastor","Ramen","Baozi","Falafel","Pho","Banh Mi","Empanada","Arancino","Gyros","Döner"],
  "Carni & Arrosti GOAT": ["Bistecca alla Fiorentina","Asado","Brisket","Peking Duck","Tonkatsu","Char Siu","Coq au Vin","Sauerbraten","Picanha","Ossobuco"],
  "Formaggi GOAT": ["Parmigiano Reggiano","Pecorino Romano","Gorgonzola","Roquefort","Brie de Meaux","Comté","Gruyère","Camembert","Manchego","Taleggio"],
  "Vini GOAT": ["Barolo","Brunello di Montalcino","Amarone della Valpolicella","Champagne","Bordeaux (Pauillac)","Borgogna (Romanée-Conti)","Chianti Classico","Sauternes","Barbaresco","Taurasi"],
  "Birre GOAT": ["Pilsner Urquell","Guinness Draught","Westvleteren 12","Orval","Chimay Blue","Weihenstephaner Hefeweissbier","Duvel","Sierra Nevada Pale Ale","Saison Dupont","Pliny the Elder"],
  "Caffè GOAT": ["Espresso Napoletano","Ethiopia Yirgacheffe","Jamaica Blue Mountain","Kenya AA","Colombia Supremo","Cappuccino","Cold Brew","Turkish Coffee","Cortado","Affogato"],
  "Tè GOAT": ["Darjeeling First Flush","Matcha Uji","Longjing (Dragon Well)","Tieguanyin","Earl Grey","Assam","Sencha","Pu-erh","Genmaicha","Chai Masala"],
  "Cocktail GOAT": ["Negroni","Old Fashioned","Dry Martini","Mojito","Margarita","Manhattan","Daiquiri","Espresso Martini","Boulevardier","Whiskey Sour"],
  "Pane GOAT": ["Baguette Tradition","Pane di Altamura","Focaccia Genovese","Sourdough San Francisco","Ciabatta","Naan","Brioche","Pita","Rye Bread","Pretzel"],
  "Zuppe GOAT": ["Ramen Tonkotsu","Pho Bo","Bouillabaisse","Minestrone","Zuppa di Cipolle","Ribollita","Tom Yum","Goulash Soup","Clam Chowder","Gazpacho"],
  "Salse GOAT": ["Pesto alla Genovese","Ragù Napoletano","Maionese","Salsa di Soia","Hollandaise","Chimichurri","Guacamole","Béarnaise","Sriracha","Gochujang"],
  "Frutta GOAT": ["Fragola","Mango Alphonso","Pesca Gialla","Fico Nero","Ciliegia Ferrovia","Arancia Rossa di Sicilia","Avocado Hass","Mirtillo","Litchi","Limone di Amalfi"],
  "Spezie GOAT": ["Zafferano","Pepe Nero di Tellicherry","Vaniglia Bourbon","Cardamomo Verde","Cannella di Ceylon","Cumino","Curcuma","Pepe di Sichuan","Noce Moscata","Chiodi di Garofano"]
};

const RANKING_CATS = Object.keys(GOAT_SEED);
const RANKINGS_DATA = {};
RANKING_CATS.forEach((cat) => {
  RANKINGS_DATA[cat] = GOAT_SEED[cat].map((name, i) => ({
    name,
    critic: Number((9.95 - i * 0.11).toFixed(2)),
    pub: Number((9.98 - i * 0.09).toFixed(2)),
    desc: `#${i + 1} All-Time · ${cat}` })); }); ```  ---  ### 2. `data/catalog.js` 50 video, 50 quiz e 50 ricette.  ```js const VCATS = ["sport", "motors", "cinema", "gaming", "kids"]; const VIDEOS = Array.from({ length: 50 }, (_, i) => { const cat = VCATS[i \% VCATS.length]; return { id: `vid_${i + 1}`,
    cat,
    dur: `${3 + (i \% 12)}:${String((i * 19) % 60).padStart(2, "0")}`,
    title: `Video #${i + 1} —${cat.toUpperCase()} GOAT`,
    q: `${cat} greatest of all time${i + 1}`,
    yt: i === 0 ? "aqz-KE-bpKQ" : ""
  };
});

const QTOPICS = ["Sport", "Cinema", "Tech", "Cibo", "Gaming"];
const QUIZ_BASE = [
  { t: "Sport", q: "Chi ha vinto più Palloni d'Oro nella storia del calcio?", o: ["Lionel Messi", "Michel Platini", "Marco van Basten", "Johan Cruyff"], a: 0 },
  { t: "Cibo", q: "Quale formaggio è tipico della Carbonara?", o: ["Gorgonzola", "Pecorino Romano", "Asiago", "Fontina"], a: 1 },
  { t: "Tech", q: "Quale protocollo è alla base del routing Internet?", o: ["FTP", "SMTP", "TCP/IP", "SSH"], a: 2 },
  { t: "Gaming", q: "In che anno è uscito l'originale DOOM?", o: ["1988", "1991", "1993", "1997"], a: 2 },
  { t: "Cinema", q: "Chi ha diretto 2001: Odissea nello spazio?", o: ["Ridley Scott", "Stanley Kubrick", "Steven Spielberg", "George Lucas"], a: 1 }
];
const QUIZ_BANK = Array.from({ length: 50 }, (_, i) =>
  i < QUIZ_BASE.length ? QUIZ_BASE[i] : {
    t: QTOPICS[i % QTOPICS.length],
    q: `Domanda GOAT #${i + 1} (${QTOPICS[i % QTOPICS.length]})`,
    o: ["Scelta A", "Scelta B", "Scelta C", "Scelta D"],
    a: (i * 3 + 1) % 4
  }
);

const RCATS = ["Mamme", "Primi", "Secondi", "Dolci", "Mondo"];
const RECIPES = Array.from({ length: 50 }, (_, i) => ({
  name: i === 0 ? "Carbonara Classica" : i === 1 ? "Pizza Margherita" : i === 2 ? "Tiramisù" : `Ricetta #${i + 1}`, cat: RCATS[i \% RCATS.length], time: `${15 + (i % 4) * 10} min`,
  steps: ["Prepara ingredienti freschi.", "Cuoci a fuoco controllato.", "Impiatta e servi."]
}));
