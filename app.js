const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const fallbackEmail = typeof DEFAULT_EMAIL === "string" ? DEFAULT_EMAIL : "dagostinoger76@gmail.com";
const OWNER_PIN = "OWNER-50X";

let wallet = store.get("hub50x_wallet_v1", {
  credits: 500, gems: 0, weapons: ["pistol"], eq: "pistol",
  wlv: { pistol: 1, shotgun: 1, rifle: 1, plasma: 1, rail: 1 },
  perks: [], receipts: [], workerUrl: "", playerId: "player-demo-1",
  email: fallbackEmail, isOwner: false
});
let customYt = store.get("hub50x_yt_v1", {});
const activeEmbeds = new Set();
let audioOn = true, actx = null, tab = "search", qScore = 0, qStreak = 0;

function clipText(txt, max) {
  if (!txt || txt.length <= max) return txt || "";
  const cut = txt.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > 40 ? cut.slice(0, sp) : cut) + "…";
}

function beep(f, d = 0.05, t = "sine") {
  if (!audioOn) return;
  try {
    actx ||= new (AudioContext || webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = t; o.frequency.value = f; g.gain.value = 0.04;
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  } catch {}
}

let doom, arcade;
function updateLoopBadge() {
  const b = document.getElementById("loopBadge");
  if (document.hidden) { b.textContent = "Loop: Pausa"; b.className = "pill warn"; return; }
  if (tab === "doom" && doom?.isRunning()) { b.textContent = "Loop: Doom"; b.className = "pill ok"; return; }
  if (tab === "games" && arcade?.activeGame()) { b.textContent = "Loop: " + arcade.activeGame(); b.className = "pill ok"; return; }
  b.textContent = "Loop: Stop"; b.className = "pill";
}

function switchTab(nextTab) {
  tab = nextTab;
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x.dataset.tab === tab));
  document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + tab));
  if (tab !== "games" && arcade?.activeGame()) arcade.stop();
  doom?.sync(); arcade?.sync(); updateLoopBadge();
}

function searchTopic(topic) {
  document.getElementById("q").value = topic;
  switchTab("search");
  doSearch();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function saveWallet() {
  store.set("hub50x_wallet_v1", wallet);
  document.getElementById("walletBadge").textContent = `Crediti: ${wallet.credits} · Gemme: ${wallet.gems}`;
  const em = wallet.email || fallbackEmail;
  const se = document.getElementById("shopEmail");
  if (se) { se.textContent = em; se.href = "mailto:" + em; }
  const ob = document.getElementById("ownerBadge");
  if (ob) {
    ob.textContent = wallet.isOwner ? "Owner VIP (Gratis per te)" : "Utente Standard (A pagamento)";
    ob.className = wallet.isOwner ? "pill ok" : "pill warn";
  }
  const kw = document.getElementById("kpiWallet");
  const kr = document.getElementById("kpiReceipts");
  const km = document.getElementById("kpiMode");
  if (kw) kw.textContent = `${wallet.credits} Cr · ${wallet.gems} Gemme`;
  if (kr) kr.textContent = String(wallet.receipts.length);
  if (km) km.textContent = wallet.isOwner ? "Owner VIP" : "Standard";
  document.getElementById("checkoutUrl").value = wallet.workerUrl || "";
  document.getElementById("playerIdInput").value = wallet.playerId || "player-demo-1";
  document.getElementById("contactEmailInput").value = em;
  document.getElementById("receipts").textContent = "Ricevute: " + (wallet.receipts.map((r) => `${r.id}:${r.pack}`).join(" | ") || "nessuna");
  renderWeapons(); renderPerks(); renderIap();
}

doom = createDoomEngine({ getWallet: () => wallet, saveWallet, beep, getTab: () => tab, isHidden: () => document.hidden, onLoopChange: updateLoopBadge });
arcade = createArcadeEngine({ getWallet: () => wallet, saveWallet, beep, getTab: () => tab, isHidden: () => document.hidden, onLoopChange: updateLoopBadge });

async function syncBalanceFromWorker() {
  const base = (wallet.workerUrl || "").replace(/\/+$/, "");
  if (!base) return;
  try {
    const r = await fetch(`${base}/balance?playerId=${encodeURIComponent(wallet.playerId || "player-demo-1")}`);
    if (!r.ok) return;
    const j = await r.json();
    if (typeof j.gems === "number") { wallet.gems = j.gems; saveWallet(); }
  } catch {}
}

document.querySelectorAll(".tab").forEach((el) => { el.onclick = () => switchTab(el.dataset.tab); });
document.addEventListener("visibilitychange", () => { doom.sync(); arcade.sync(); updateLoopBadge(); });

async function jget(u) {
  try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; }
}

const SEARCH_SUGGESTIONS = [
  "Pelé", "Michael Jordan", "Ayrton Senna", "Stanley Kubrick",
  "Avatar: La via dell'acqua", "Eddy Merckx", "Valentino Rossi", "Carbonara"
];

document.getElementById("quickChips").innerHTML = SEARCH_SUGGESTIONS.slice(0, 6)
  .map((s) => `<button type="button" class="btn sm ghost qchip" data-q="${s}">${s}</button>`).join("");
document.querySelectorAll(".qchip").forEach((b) => { b.onclick = () => searchTopic(b.dataset.q); });

function collectGoatNames() {
  const out = [];
  Object.values(rData).forEach((arr) => { if (Array.isArray(arr)) arr.forEach((x) => x?.name && out.push(x.name)); });
  return out;
}
function levenshtein(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
function similarity(a, b) {
  a = a.toLowerCase().trim(); b = b.toLowerCase().trim();
  return a === b ? 1 : 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1);
}
async function autocorrectQuery(q) {
  const direct = await jget("https://it.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(q));
  if (direct?.extract) return { query: q, corrected: false };
  const names = collectGoatNames();
  let best = null, bestScore = 0;
  for (const n of names) { const sc = similarity(q, n); if (sc > bestScore) { bestScore = sc; best = n; } }
  if (best && bestScore >= 0.78 && best.toLowerCase() !== q.toLowerCase()) return { query: best, corrected: true };
  const os = await jget("https://it.wikipedia.org/w/api.php?action=opensearch&search=" + encodeURIComponent(q) + "&limit=1&namespace=0&format=json&origin=*");
  const sug = os?.[1]?.[0];
  if (sug && sug.toLowerCase() !== q.toLowerCase()) return { query: sug, corrected: true };
  return { query: q, corrected: false };
}

const qInput = document.getElementById("q");
if (qInput && !qInput.value) qInput.placeholder = `Es. ${SEARCH_SUGGESTIONS[Math.floor(Math.random() * SEARCH_SUGGESTIONS.length)]}, film, piatto...`;

async function doSearch() {
  let rawQ = document.getElementById("q").value.trim() || SEARCH_SUGGESTIONS[Math.floor(Math.random() * SEARCH_SUGGESTIONS.length)];
  document.getElementById("q").value = rawQ;
  const fix = await autocorrectQuery(rawQ);
  const q = fix.query;
  document.getElementById("q").value = q;
  const spellBadge = document.getElementById("spellBadge");
  spellBadge.textContent = fix.corrected ? `Corretto: "${rawQ}" → "${q}"` : "Auto-fix attivo";
  spellBadge.className = fix.corrected ? "pill ok" : "pill";

  const enc = encodeURIComponent(q);
  const wikiUrl = "https://it.wikipedia.org/wiki/" + enc;
  const gUrl = "https://www.google.com/search?q=" + enc;
  const ytUrl = "https://www.youtube.com/results?search_query=" + enc;
  document.getElementById("wikiLink").href = wikiUrl; document.getElementById("gLink").href = gUrl; document.getElementById("ytLink").href = ytUrl;

  const aiTitle = document.getElementById("aiTitle"), aiBody = document.getElementById("aiBody"), grid = document.getElementById("searchGrid");
  aiTitle.textContent = `Ricerca: "${q}"`; aiBody.textContent = "Interrogazione Wikipedia, DuckDuckGo e OpenLibrary...";

  let w = await jget("https://it.wikipedia.org/api/rest_v1/page/summary/" + enc);
  if (!w?.extract) w = await jget("https://en.wikipedia.org/api/rest_v1/page/summary/" + enc);
  const [d, b] = await Promise.all([jget("https://api.duckduckgo.com/?q=" + enc + "&format=json&no_html=1"), jget("https://openlibrary.org/search.json?q=" + enc + "&limit=4")]);
  const summary = w?.extract || d?.AbstractText || `Nessun estratto diretto per "${q}". Apri Wikipedia, Google o YouTube.`;
  aiTitle.textContent = `Sintesi AI Multi-Fonte: "${q}"`; aiBody.textContent = clipText(summary, 560);

  const cards = [];
  if (w?.extract) {
    const thumb = w.thumbnail?.source ? `<img class="thumb-portrait" src="${w.thumbnail.source}" alt="${w.title}" />` : "";
    cards.push(`<div class="item">${thumb}<span class="pill ok">Wikipedia</span><strong>${w.title}</strong><p class="muted">${clipText(w.extract, 320)}</p><div class="actions"><a href="${w.content_urls?.desktop?.page || wikiUrl}" target="_blank" rel="noopener">Wikipedia →</a><a href="${ytUrl}" target="_blank" rel="noopener">Video →</a></div></div>`);
  }
  if (d?.AbstractText) cards.push(`<div class="item"><span class="pill">DuckDuckGo</span><strong>${d.Heading || q}</strong><p class="muted">${clipText(d.AbstractText, 260)}</p><a href="${d.AbstractURL || gUrl}" target="_blank" rel="noopener">Apri sito →</a></div>`);
  const books = (b?.docs || []).slice(0, 2);
  books.forEach((x) => {
    const cover = x.cover_i ? `<img class="thumb-book" src="https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg" alt="${x.title}" />` : "";
    cards.push(`<div class="item">${cover}<span class="pill">Libro</span><strong>${x.title}</strong><p class="muted">${x.author_name?.[0] || "N/D"}</p><a href="https://openlibrary.org${x.key || ""}" target="_blank" rel="noopener">Scheda →</a></div>`);
  });
  cards.push(`<div class="item"><span class="pill warn">Web &amp; Video</span><strong>Approfondimento</strong><div class="actions"><a href="${wikiUrl}" target="_blank" rel="noopener">Wikipedia →</a><a href="${ytUrl}" target="_blank" rel="noopener">YouTube →</a><a href="${gUrl}" target="_blank" rel="noopener">Google →</a></div></div>`);
  grid.innerHTML = cards.join("");
}
document.getElementById("searchBtn").onclick = doSearch;
document.getElementById("q").addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });

const EXTRA_SPORTS = {
  "Ciclismo": [
    { name: "Eddy Merckx", gender: "M", pub: 9.8, critic: 9.9, source: "UCI / Tour de France", bio: "Dominio su Grand Tour, classiche monumento e record dell'ora." },
    { name: "Annemiek van Vleuten", gender: "F", pub: 9.6, critic: 9.7, source: "UCI Women's WorldTour", bio: "Palmarès tra Giro Donne, Tour, Mondiali e cronometro." }
  ],
  "Pallavolo": [
    { name: "Karch Kiraly", gender: "M", pub: 9.7, critic: 9.8, source: "FIVB / Hall of Fame", bio: "Oro olimpico indoor e beach volley, punto di riferimento tecnico." },
    { name: "Paola Egonu", gender: "F", pub: 9.5, critic: 9.6, source: "FIVB / Lega Volley", bio: "Potenza d'attacco, leadership e continuità internazionale." }
  ],
  "Nuoto": [
    { name: "Michael Phelps", gender: "M", pub: 9.9, critic: 9.9, source: "World Aquatics / IOC", bio: "Record olimpico assoluto di medaglie tra stile, farfalla e misti." },
    { name: "Katie Ledecky", gender: "F", pub: 9.7, critic: 9.8, source: "World Aquatics", bio: "Dominio decennale nel mezzofondo e resistenza fuori scala." }
  ],
  "Boxe": [
    { name: "Muhammad Ali", gender: "M", pub: 9.9, critic: 9.9, source: "IBHOF / Ring Magazine", bio: "Impatto tecnico, carisma e trilogie storiche dei massimi." },
    { name: "Katie Taylor", gender: "F", pub: 9.6, critic: 9.7, source: "IBHOF / Boxing Archive", bio: "Titoli in più categorie e carriere olimpica/professionistica ai vertici." }
  ],
  "MMA / UFC": [
    { name: "Jon Jones", gender: "M", pub: 9.4, critic: 9.6, source: "UFC Records", bio: "Completezza nella lotta, controllo della distanza e longevità." },
    { name: "Amanda Nunes", gender: "F", pub: 9.6, critic: 9.7, source: "UFC Records", bio: "Doppia cintura e vittorie sulle migliori campionesse dell'epoca." }
  ],
  "MotoGP": [
    { name: "Valentino Rossi", gender: "M", pub: 9.9, critic: 9.7, source: "FIM / MotoGP", bio: "Titoli in più classi, duelli iconici e impatto culturale." },
    { name: "Ana Carrasco", gender: "F", pub: 9.1, critic: 9.2, source: "FIM Archive", bio: "Pioniera femminile a vincere un titolo mondiale in pista." }
  ],
  "Padel": [
    { name: "Fernando Belasteguín", gender: "M", pub: 9.6, critic: 9.7, source: "FIP Archive", bio: "Oltre un decennio al numero uno con tattica e solidità." },
    { name: "Alejandra Salazar", gender: "F", pub: 9.5, critic: 9.6, source: "FIP Archive", bio: "Riferimento storico del circuito femminile per titoli e continuità." }
  ]
};

const baseRankData = typeof RANKINGS_DATA !== "undefined" ? RANKINGS_DATA : {};
const rData = {};
const cats = Array.from(new Set([...(typeof RANKING_CATS !== "undefined" ? RANKING_CATS : []), ...Object.keys(EXTRA_SPORTS)]));

cats.forEach((cat) => {
  const seen = new Set();
  const merged = [];
  const pushUnique = (item, fallbackGender) => {
    const key = (item?.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    merged.push({ ...item, gender: item.gender || fallbackGender });
  };
  (baseRankData[cat] || []).forEach((x, idx) => pushUnique(x, idx % 2 === 0 ? "M" : "F"));
  (EXTRA_SPORTS[cat] || []).forEach((x) => pushUnique(x, x.gender || "M"));
  rData[cat] = merged;
});

const catSelect = document.getElementById("catSelect");
cats.forEach((c) => { const o = document.createElement("option"); o.value = c; o.textContent = c; catSelect.appendChild(o); });

function getCategorySource(cat) {
  const c = (cat || "").toLowerCase();
  if (c.includes("calci")) return "FIFA, France Football, IFFHS";
  if (c.includes("basket") || c.includes("nba")) return "NBA, Hall of Fame";
  if (c.includes("tennis")) return "ATP, WTA, Grand Slam";
  if (c.includes("cicl")) return "UCI, Grand Tour Archive";
  if (c.includes("moto")) return "FIM, MotoGP Archive";
  if (c.includes("boxe") || c.includes("mma")) return "IBHOF, UFC Records";
  return "Archivi ufficiali e enciclopedie";
}

function renderRank() {
  const c = catSelect.value;
  const s = document.getElementById("rankSort").value;
  const g = document.getElementById("rankGender")?.value || "all";
  const f = document.getElementById("rankSearch").value.trim().toLowerCase();
  const baseSrc = getCategorySource(c);
  let list = (rData[c] || []).map((x) => ({
    ...x,
    avg: Number(((x.critic + x.pub) / 2).toFixed(2)),
    gap: Number(Math.abs(x.pub - x.critic).toFixed(2)),
    src: x.source || baseSrc,
    bio: x.bio || x.note || `Analisi ${c}: incidenza competitiva, picco tecnico e confronto tra pubblico e critica.`
  }));
  if (g !== "all") list = list.filter((x) => x.gender === g);
  if (f) list = list.filter((x) => x.name.toLowerCase().includes(f) || x.bio.toLowerCase().includes(f) || x.src.toLowerCase().includes(f));
  list.sort((a, b) => s === "pub" ? b.pub - a.pub : s === "critic" ? b.critic - a.critic : s === "gap" ? b.gap - a.gap : b.avg - a.avg);
  document.getElementById("rankMeta").textContent = `${cats.length} cat · ${list.length} voci · ${baseSrc}`;
  const grid = document.getElementById("rankGrid");
  grid.innerHTML = list.map((x, i) => `
    <div class="item clickable" data-topic="${x.name.replace(/"/g, "&quot;")}">
      <div class="rank-row"><strong>#${i + 1} ${x.name}</strong><span class="pill ok">${x.avg}</span></div>
      <span class="muted">${x.gender === "F" ? "Femminile" : "Maschile"} · Pubblico ${x.pub} · Critica ${x.critic}</span>
      <p class="muted">${x.bio}</p>
      <span class="muted" style="font-size:11px;opacity:.88">Fonte: ${x.src}</span>
      <span class="pill" style="align-self:flex-start">Clicca per IA, foto, video &amp; Wikipedia →</span>
    </div>`).join("");
  grid.querySelectorAll(".clickable").forEach((el) => { el.onclick = () => searchTopic(el.dataset.topic); });
}
catSelect.onchange = document.getElementById("rankSort").onchange = document.getElementById("rankGender").onchange = document.getElementById("rankSearch").oninput = renderRank;

// Spazio Studio: 10 materie x 5 anni + esercizi
const STUDY_SUBJECTS = [
  "Matematica", "Fisica", "Informatica", "Italiano", "Storia",
  "Filosofia", "Inglese", "Chimica", "Biologia", "Economia & Diritto"
];
const STUDY_TOPICS = {
  Matematica: ["Insiemi, equazioni e funzioni base", "Sistemi, radicali e geometria analitica", "Esponenziali, logaritmi e trigonometria", "Limiti, continuità e derivate", "Integrali, equazioni differenziali e calcolo delle probabilità"],
  Fisica: ["Grandezze, vettori e cinematica", "Dinamica, lavoro ed energia", "Termodinamica e onde", "Elettromagnetismo e circuiti", "Relatività ristretta e fisica quantistica"],
  Informatica: ["Algoritmi, flow-chart e basi binarie", "Strutture dati, array e complessità", "OOP, ricorsione e SQL", "Reti, protocolli HTTP e sicurezza", "API, architetture distribuite e machine learning"],
  Italiano: ["Figure retoriche, metrica e narratologia", "Umanesimo, Rinascimento e teatro", "Illuminismo, Romanticismo e Leopardi", "Verismo, Decadentismo e Pirandello", "Ermetismo, Neorealismo e narrativa del Novecento"],
  Storia: ["Civiltà antiche e Roma repubblicana", "Impero romano, Medioevo e feudalesimo", "Età moderna, scoperte e riforme", "Rivoluzioni, Risorgimento e imperialismo", "Novecento, guerre mondiali e globalizzazione"],
  Filosofia: ["Presocratici, Socrate e Platone", "Aristotele ed Ellenismo", "Scolastica, Rivoluzione scientifica e Cartesio", "Illuminismo, Kant e Idealismo", "Marx, Nietzsche, esistenzialismo e filosofia analitica"],
  Inglese: ["Grammar A2/B1 e lettura guidata", "Tenses, modali e scrittura descrittiva", "Passive, condizionali e analisi letteraria", "Reported speech, argomentazione e saggio", "Academic English, sintesi critica e dibattito"],
  Chimica: ["Materia, atomo e tavola periodica", "Legami chimici e stechiometria", "Soluzioni, acidi, basi e termochimica", "Equilibrio chimico e cinetica", "Chimica organica, polimeri e biochimica"],
  Biologia: ["Cellula, metabolismo e biodiversità", "Tessuti, apparati e omeostasi", "Genetica mendeliana e DNA", "Evoluzione, biotecnologie e fisiologia", "Ecologia, neurobiologia e genomica"],
  "Economia & Diritto": ["Bisogni, mercato e Costituzione", "Impresa, bilancio e fonti del diritto", "Politica economica e contratti", "Mercati finanziari e diritto del lavoro", "Economia internazionale e diritto europeo"]
};

const subSel = document.getElementById("studySubject");
STUDY_SUBJECTS.forEach((s) => { const o = document.createElement("option"); o.value = s; o.textContent = s; subSel.appendChild(o); });

function renderStudy() {
  const subj = subSel.value;
  const yr = Number(document.getElementById("studyYear").value);
  const topic = STUDY_TOPICS[subj][yr - 1];
  document.getElementById("studyLesson").innerHTML = `
    <span class="pill ok">${subj} · ${yr}° Anno</span>
    <strong>Programma: ${topic}</strong>
    <p class="muted"><strong>Spiegazione guidata:</strong> In ${yr}° anno di ${subj} il focus è su <em>${topic.toLowerCase()}</em>. Parti sempre dalle definizioni formali, collega un esempio concreto e verifica il risultato con un controllo dimensionale o testuale.</p>
    <div class="actions"><button type="button" class="btn sm ghost" id="studyWikiBtn">Approfondisci su Ricerca &amp; AI →</button></div>`;
  document.getElementById("studyWikiBtn").onclick = () => searchTopic(`${subj} ${topic}`);
  renderStudyExercise();
}

function renderStudyExercise() {
  const subj = subSel.value;
  const yr = Number(document.getElementById("studyYear").value);
  const topic = STUDY_TOPICS[subj][yr - 1];
  const exBox = document.getElementById("studyExercise");
  const options = [
    { txt: `Applicare la regola centrale di "${topic}" verificando le ipotesi`, ok: true },
    { txt: "Saltare le condizioni di esistenza e usare una formula a memoria", ok: false },
    { txt: "Confondere il contesto storico/tecnico con un altro periodo", ok: false }
  ].sort(() => Math.random() - 0.5);
  exBox.innerHTML = `
    <span class="pill gold">Esercizio · ${yr}° Anno</span>
    <strong>Qual è il metodo corretto per risolvere un problema su "${topic}"?</strong>
    ${options.map((o) => `<button type="button" class="opt" data-ok="${o.ok ? 1 : 0}">${o.txt}</button>`).join("")}
    <p class="muted" id="exFeedback" style="margin-top:6px"></p>`;
  exBox.querySelectorAll(".opt").forEach((btn) => {
    btn.onclick = () => {
      exBox.querySelectorAll(".opt").forEach((b) => { b.disabled = true; });
      const fb = document.getElementById("exFeedback");
      if (btn.dataset.ok === "1") {
        btn.classList.add("ok"); wallet.credits += 15; saveWallet(); beep(760);
        fb.textContent = "Corretto (+15 crediti): verificare ipotesi e metodo è sempre il primo passo.";
      } else {
        btn.classList.add("no"); exBox.querySelector('[data-ok="1"]').classList.add("ok"); beep(210);
        fb.textContent = "Non proprio: controlla sempre le ipotesi di partenza prima di calcolare.";
      }
    };
  });
}
subSel.onchange = document.getElementById("studyYear").onchange = renderStudy;
document.getElementById("studyExerciseBtn").onclick = renderStudyExercise;

const vids = typeof VIDEOS !== "undefined" ? VIDEOS : [];
function renderVid() {
  const c = document.getElementById("vidCat").value, f = document.getElementById("vidSearch").value.trim().toLowerCase();
  const list = vids.filter((v) => (c === "all" || v.cat === c) && (!f || v.title.toLowerCase().includes(f)));
  document.getElementById("vidMeta").textContent = `${list.length}/${vids.length} video`;
  document.getElementById("vidGrid").innerHTML = list.map((v) => {
    const ytId = customYt[v.id] || v.yt || "";
    const ytUrl = "https://www.youtube.com/results?search_query=" + encodeURIComponent(v.q);
    const media = (activeEmbeds.has(v.id) && ytId)
      ? `<iframe class="frame" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1" allowfullscreen></iframe>`
      : `<div class="poster"><span class="pill">${v.cat} · ${v.dur}</span><strong>${v.title}</strong><div class="actions">${ytId ? `<button type="button" class="btn ok playv" data-id="${v.id}">Embed</button>` : ""}<button type="button" class="btn ghost setv" data-id="${v.id}">ID YT</button><a href="${ytUrl}" target="_blank" rel="noopener">YouTube →</a></div></div>`;
    return `<div class="item">${media}</div>`;
  }).join("");
  document.querySelectorAll(".playv").forEach((b) => { b.onclick = () => { activeEmbeds.add(b.dataset.id); renderVid(); }; });
  document.querySelectorAll(".setv").forEach((b) => {
    b.onclick = () => { const cur = customYt[b.dataset.id] || ""; const val = prompt("ID YouTube:", cur); if (val === null) return; if (val.trim()) customYt[b.dataset.id] = val.trim(); else delete customYt[b.dataset.id]; store.set("hub50x_yt_v1", customYt); renderVid(); };
  });
}
document.getElementById("vidCat").onchange = document.getElementById("vidSearch").oninput = renderVid;

const qBank = typeof QUIZ_BANK !== "undefined" ? QUIZ_BANK : [];
function nextQuiz() {
  if (!qBank.length) return;
  const t = document.getElementById("qTopic").value, pool = t === "all" ? qBank : qBank.filter((x) => x.t === t);
  const item = pool[Math.floor(Math.random() * pool.length)];
  const pairs = item.o.map((txt, idx) => ({ txt, ok: idx === item.a })).sort(() => Math.random() - 0.5);
  const box = document.getElementById("qBox");
  box.innerHTML = `<span class="pill">${item.t}</span><p><strong>${item.q}</strong></p>` + pairs.map((p) => `<button type="button" class="opt" data-ok="${p.ok ? 1 : 0}">${p.txt}</button>`).join("");
  box.querySelectorAll(".opt").forEach((btn) => {
    btn.onclick = () => {
      box.querySelectorAll(".opt").forEach((b) => { b.disabled = true; });
      if (btn.dataset.ok === "1") { btn.classList.add("ok"); qScore += 10; qStreak++; wallet.credits += 10; saveWallet(); beep(760); }
      else { btn.classList.add("no"); qStreak = 0; box.querySelector('[data-ok="1"]').classList.add("ok"); beep(200); }
      document.getElementById("qScore").textContent = "Punti: " + qScore; document.getElementById("qStreak").textContent = "Serie: " + qStreak;
    };
  });
}
document.getElementById("qTopic").onchange = document.getElementById("qNext").onclick = nextQuiz;

const recList = typeof RECIPES !== "undefined" ? RECIPES : [];
function renderRec() {
  const c = document.getElementById("rCat").value, f = document.getElementById("rSearch").value.trim().toLowerCase();
  const list = recList.filter((r) => (c === "all" || r.cat === c) && (!f || r.name.toLowerCase().includes(f) || (r.ingredients || []).join(" ").toLowerCase().includes(f)));
  const grid = document.getElementById("rGrid");
  grid.innerHTML = list.map((r) => `
    <div class="item clickable" data-topic="${r.name.replace(/"/g, "&quot;")}">
      <div class="rank-row"><span class="pill">${r.cat} · ${r.time}</span><span class="pill gold">${r.diff || "Media"}</span></div>
      <strong>${r.name}</strong>
      <p class="muted"><strong>Ingredienti:</strong> ${(r.ingredients || ["Ingredienti base, olio EVO, sale, pepe"]).join(", ")}</p>
      <p class="muted">${r.steps.join(" ")}</p>
      <span class="pill" style="align-self:flex-start">Clicca per foto, video &amp; Wikipedia →</span>
    </div>`).join("");
  grid.querySelectorAll(".clickable").forEach((el) => { el.onclick = () => searchTopic(el.dataset.topic); });
}
document.getElementById("rCat").onchange = document.getElementById("rSearch").oninput = renderRec;

const PACKS = [
  { id: "pack_gems_100", pack: "100 Gemme", price: "€1,99", g: 100, c: 0, note: "Ricarica rapida" },
  { id: "pack_gems_350", pack: "350 Gemme", price: "€4,99", g: 350, c: 0, note: "Bundle convenienza" },
  { id: "pack_vip_pass", pack: "VIP Pass Crediti", price: "€9,99", g: 500, c: 1000, note: "Boost completo" },
  { id: "conv", pack: "20 Gemme → 200 Cr", price: "20 Gemme", g: -20, c: 200, note: "Conversione interna" }
];
function renderWeapons() {
  document.getElementById("weaponGrid").innerHTML = WEAPONS.map((w) => {
    const own = wallet.weapons.includes(w.id), eq = wallet.eq === w.id, lv = wallet.wlv[w.id] || 1, up = wallet.isOwner ? 0 : lv * 110, cost = wallet.isOwner ? 0 : w.cost;
    return `<div class="item"><strong>${w.name} Lv.${lv}</strong><p class="muted">Dmg ${Math.round(w.dmg * (1 + (lv - 1) * 0.25))} · Ammo ${w.ammo}</p>${own ? `<div class="actions"><button type="button" class="btn ${eq ? "ok" : "ghost"} weq" data-id="${w.id}">${eq ? "Equip" : "Usa"}</button>${lv < 5 ? `<button type="button" class="btn gold wup" data-id="${w.id}">${wallet.isOwner ? "Up (GRATIS)" : `Up (${up})`}</button>` : ""}</div>` : `<button type="button" class="btn gold wbuy" data-id="${w.id}">${wallet.isOwner ? "Sblocca (GRATIS)" : `Compra (${cost})`}</button>`}</div>`;
  }).join("");
  document.querySelectorAll(".weq").forEach((b) => { b.onclick = () => { wallet.eq = b.dataset.id; doom.setAmmoForEq(); saveWallet(); }; });
  document.querySelectorAll(".wup").forEach((b) => { b.onclick = () => { const id = b.dataset.id, lv = wallet.wlv[id] || 1, c = wallet.isOwner ? 0 : lv * 110; if (wallet.credits < c) return alert("Crediti insufficienti"); wallet.credits -= c; wallet.wlv[id] = lv + 1; saveWallet(); }; });
  document.querySelectorAll(".wbuy").forEach((b) => { b.onclick = () => { const w = WEAPONS.find((x) => x.id === b.dataset.id); const c = wallet.isOwner ? 0 : w.cost; if (wallet.credits < c) return alert("Crediti insufficienti"); wallet.credits -= c; wallet.weapons.push(w.id); wallet.eq = w.id; doom.setAmmoForEq(); saveWallet(); }; });
}
function renderPerks() {
  document.getElementById("perkGrid").innerHTML = PERKS.map((p) => `<div class="item"><strong>${p.name}</strong><p class="muted">${p.desc}</p>${wallet.perks.includes(p.id) ? `<span class="pill ok">Attivo</span>` : `<button type="button" class="btn gold pb" data-id="${p.id}">${wallet.isOwner ? "Attiva (GRATIS)" : `Compra (${p.cost})`}</button>`}</div>`).join("");
  document.querySelectorAll(".pb").forEach((b) => { b.onclick = () => { const p = PERKS.find((x) => x.id === b.dataset.id); const c = wallet.isOwner ? 0 : p.cost; if (wallet.credits < c) return alert("Crediti insufficienti"); wallet.credits -= c; wallet.perks.push(p.id); saveWallet(); }; });
}
function renderIap() {
  document.getElementById("iapGrid").innerHTML = PACKS.map((p) => `<div class="item"><strong>${p.pack}</strong><p class="muted">${p.note}</p><span class="pill gold">${(wallet.isOwner && p.id !== "conv") ? "GRATIS (Owner)" : p.price}</span><button type="button" class="btn gold ib" data-id="${p.id}">${(wallet.isOwner && p.id !== "conv") ? "Riscatta gratis" : "Acquista"}</button></div>`).join("");
  document.querySelectorAll(".ib").forEach((b) => {
    b.onclick = async () => {
      const p = PACKS.find((x) => x.id === b.dataset.id);
      if (p.id === "conv") { if (wallet.gems < 20) return alert("Servono 20 gemme"); wallet.gems -= 20; wallet.credits += 200; saveWallet(); return; }
      const base = (wallet.workerUrl || "").replace(/\/+$/, "");
      if (base && !wallet.isOwner) {
        try { const r = await fetch(`${base}/checkout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ packId: p.id, playerId: wallet.playerId || "player-demo-1" }) }); const j = await r.json(); if (j.url) { window.open(j.url, "_blank", "noopener"); return; } } catch {}
      }
      wallet.gems += p.g; wallet.credits += p.c;
      wallet.receipts = [{ id: (wallet.isOwner ? "VIP" : "T") + Date.now().toString().slice(-5), pack: p.pack }, ...wallet.receipts].slice(0, 5);
      saveWallet();
    };
  });
}
document.getElementById("ownerToggleBtn").onclick = () => {
  if (wallet.isOwner) { wallet.isOwner = false; saveWallet(); return; }
  if (document.getElementById("ownerCodeInput").value.trim() !== OWNER_PIN) return alert("Codice Owner non valido");
  wallet.isOwner = true; document.getElementById("ownerCodeInput").value = ""; saveWallet();
};
document.getElementById("saveCfg").onclick = async () => {
  wallet.workerUrl = document.getElementById("checkoutUrl").value.trim().replace(/\/+$/, "");
  wallet.playerId = document.getElementById("playerIdInput").value.trim() || "player-demo-1";
  wallet.email = document.getElementById("contactEmailInput").value.trim() || fallbackEmail;
  saveWallet(); await syncBalanceFromWorker();
};

document.getElementById("gameGrid").innerHTML = GAMES.map((g) => `<div class="item"><strong>${g.name}</strong><button type="button" class="btn ok gg" data-g="${g.id}">Gioca</button></div>`).join("");
document.querySelectorAll(".gg").forEach((b) => { b.onclick = () => arcade.start(b.dataset.g); });
document.getElementById("stopGameBtn").onclick = () => arcade.stop();

document.getElementById("audioBtn").onclick = () => { audioOn = !audioOn; document.getElementById("audioBtn").textContent = "Audio: " + (audioOn ? "ON" : "OFF"); };
saveWallet(); renderRank(); renderVid(); renderRec(); renderStudy(); nextQuiz(); doom.loadLevel(0); doSearch(); updateLoopBadge(); syncBalanceFromWorker();
