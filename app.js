const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const OWNER_PIN = "OWNER-50X";
let wallet = store.get("hub50x_wallet_v1", {
  credits: 500, gems: 0, weapons: ["pistol"], eq: "pistol",
  wlv: { pistol: 1, shotgun: 1, rifle: 1, plasma: 1, rail: 1 },
  perks: [], receipts: [], isOwner: false
});
let customYt = store.get("hub50x_yt_v1", {});
const activeEmbeds = new Set();
let audioOn = true, actx = null, tab = "search", qScore = 0, qStreak = 0;

function beep(f, d = 0.05, t = "sine") {
  if (!audioOn) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = t; o.frequency.value = f; g.gain.value = 0.04;
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
  } catch {}
}

let doom = null, arcade = null;
function updateLoopBadge() {
  const b = document.getElementById("loopBadge");
  if (!b) return;
  if (document.hidden) { b.textContent = "Loop: Pausa"; b.className = "pill warn"; return; }
  if (tab === "doom" && doom?.isRunning()) { b.textContent = "Loop: GTA"; b.className = "pill ok"; return; }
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
}

function saveWallet() {
  store.set("hub50x_wallet_v1", wallet);
  document.getElementById("walletBadge").textContent = `Crediti: ${wallet.credits} · Gemme: ${wallet.gems}`;
  const ob = document.getElementById("ownerBadge");
  ob.textContent = wallet.isOwner ? "Owner VIP" : "Standard";
  ob.className = wallet.isOwner ? "pill ok" : "pill warn";
  document.getElementById("receipts").textContent = "Ricevute: " + (wallet.receipts.map((r) => `${r.id}:${r.pack}`).join(" | ") || "nessuna");
  renderWeapons(); renderPerks(); renderIap();
}

try { doom = createDoomEngine({ getWallet: () => wallet, saveWallet, beep, getTab: () => tab, isHidden: () => document.hidden, onLoopChange: updateLoopBadge }); } catch (e) { console.error(e); }
try { arcade = createArcadeEngine({ getWallet: () => wallet, saveWallet, beep, getTab: () => tab, isHidden: () => document.hidden, onLoopChange: updateLoopBadge }); } catch (e) { console.error(e); }

document.querySelectorAll(".tab").forEach((el) => { el.onclick = () => switchTab(el.dataset.tab); });
document.addEventListener("visibilitychange", () => { doom?.sync(); arcade?.sync(); updateLoopBadge(); });

// Ricerca + AI con fallback locale immediato
const QUICK = ["Pelé", "Serena Williams", "Novak Djokovic", "Carbonara", "GTA", "Roma"];
document.getElementById("quickChips").innerHTML = QUICK.map((s) => `<button type="button" class="btn sm ghost qchip" data-q="${s}">${s}</button>`).join("");
document.querySelectorAll(".qchip").forEach((b) => { b.onclick = () => searchTopic(b.dataset.q); });

async function doSearch() {
  const q = (document.getElementById("q").value || "").trim() || "Pelé";
  document.getElementById("q").value = q;
  const enc = encodeURIComponent(q);
  document.getElementById("wikiLink").href = "https://it.wikipedia.org/wiki/" + enc;
  document.getElementById("gLink").href = "https://www.google.com/search?q=" + enc;
  document.getElementById("ytLink").href = "https://www.youtube.com/results?search_query=" + enc;

  const aiTitle = document.getElementById("aiTitle"), aiBody = document.getElementById("aiBody"), grid = document.getElementById("searchGrid");
  aiTitle.textContent = `Sintesi AI: ${q}`;
  aiBody.textContent = `Scheda rapida per "${q}": confronta fonti ufficiali, classifiche e approfondimenti multimediali.`;
  grid.innerHTML = `<div class="item"><span class="pill ok">Hub 50x</span><strong>${q}</strong><p class="muted">Apri Wikipedia, Google o YouTube per i dettagli completi.</p></div>`;

  try {
    const r = await fetch("https://it.wikipedia.org/api/rest_v1/page/summary/" + enc);
    if (r.ok) {
      const w = await r.json();
      if (w?.extract) {
        aiBody.textContent = w.extract.slice(0, 480);
        grid.innerHTML = `<div class="item">${w.thumbnail?.source ? `<img class="thumb-portrait" src="${w.thumbnail.source}" alt="${w.title}" />` : ""}<span class="pill ok">Wikipedia</span><strong>${w.title}</strong><p class="muted">${w.extract.slice(0, 300)}</p></div>`;
      }
    }
  } catch {}
}
document.getElementById("searchBtn").onclick = doSearch;
document.getElementById("q").addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch(); });

// Classifiche (50 esatte + M/F/U)
const cats = (typeof RANKING_CATS !== "undefined" ? RANKING_CATS : []).slice(0, 50);
const catSelect = document.getElementById("catSelect");
cats.forEach((c) => { const o = document.createElement("option"); o.value = c; o.textContent = c; catSelect.appendChild(o); });

function renderRank() {
  const c = catSelect.value, s = document.getElementById("rankSort").value, g = document.getElementById("rankGender").value;
  const f = document.getElementById("rankSearch").value.trim().toLowerCase();
  let list = (RANKINGS_DATA?.[c] || []).map((x) => ({ ...x, avg: Number(((x.pub + x.critic) / 2).toFixed(2)), gap: Number(Math.abs(x.pub - x.critic).toFixed(2)) }));
  if (g !== "all") list = list.filter((x) => x.gender === g);
  if (f) list = list.filter((x) => x.name.toLowerCase().includes(f) || (x.bio || "").toLowerCase().includes(f));
  list.sort((a, b) => s === "pub" ? b.pub - a.pub : s === "critic" ? b.critic - a.critic : s === "gap" ? b.gap - a.gap : b.avg - a.avg);
  document.getElementById("rankMeta").textContent = `${cats.length}/50 cat · ${list.length} voci`;
  const grid = document.getElementById("rankGrid");
  grid.innerHTML = list.map((x, i) => `<div class="item clickable" data-topic="${x.name.replace(/"/g, "&quot;")}"><div class="rank-row"><strong>#${i + 1} ${x.name}</strong><span class="pill ok">${x.avg}</span></div><span class="muted">${x.gender === "F" ? "Femminile" : x.gender === "M" ? "Maschile" : "Generale / Opera"} · Pub ${x.pub} · Crit ${x.critic}</span><p class="muted">${x.bio || ""}</p></div>`).join("");
  grid.querySelectorAll(".clickable").forEach((el) => { el.onclick = () => searchTopic(el.dataset.topic); });
}
catSelect.onchange = document.getElementById("rankSort").onchange = document.getElementById("rankGender").onchange = document.getElementById("rankSearch").oninput = renderRank;

// Studio
const STUDY_SUBJ = ["Matematica","Fisica","Informatica","Italiano","Storia","Filosofia","Inglese","Chimica","Biologia","Economia & Diritto"];
const subSel = document.getElementById("studySubject");
STUDY_SUBJ.forEach((s) => { const o = document.createElement("option"); o.value = s; o.textContent = s; subSel.appendChild(o); });
function renderStudy() {
  const s = subSel.value, y = document.getElementById("studyYear").value;
  document.getElementById("studyLesson").innerHTML = `<span class="pill ok">${s} · ${y}° Anno</span><strong>Programma ${s}</strong><p class="muted">Focus su concetti chiave, dimostrazioni e applicazioni pratiche del ${y}° anno.</p>`;
  document.getElementById("studyExercise").innerHTML = `<button type="button" class="opt" id="exAns">Verifica: controlla ipotesi e unità di misura</button><p class="muted" id="exOut"></p>`;
  document.getElementById("exAns").onclick = () => { wallet.credits += 15; saveWallet(); document.getElementById("exOut").textContent = "Corretto (+15 crediti)."; };
}
subSel.onchange = document.getElementById("studyYear").onchange = document.getElementById("studyExerciseBtn").onclick = renderStudy;

// Video (50)
function renderVid() {
  const c = document.getElementById("vidCat").value, f = document.getElementById("vidSearch").value.trim().toLowerCase();
  const list = (VIDEOS || []).filter((v) => (c === "all" || v.cat === c) && (!f || v.title.toLowerCase().includes(f)));
  document.getElementById("vidMeta").textContent = `${list.length}/50 video`;
  document.getElementById("vidGrid").innerHTML = list.map((v) => {
    const ytId = customYt[v.id] || v.yt || "";
    const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(v.q);
    return `<div class="item">${activeEmbeds.has(v.id) && ytId ? `<iframe class="frame" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1" allowfullscreen></iframe>` : `<div class="poster"><span class="pill">${v.cat} · ${v.dur}</span><strong>${v.title}</strong><div class="actions">${ytId ? `<button type="button" class="btn ok playv" data-id="${v.id}">Embed</button>` : ""}<button type="button" class="btn ghost setv" data-id="${v.id}">ID YT</button><a href="${url}" target="_blank" rel="noopener">YouTube →</a></div></div>`}</div>`;
  }).join("");
  document.querySelectorAll(".playv").forEach((b) => { b.onclick = () => { activeEmbeds.add(b.dataset.id); renderVid(); }; });
  document.querySelectorAll(".setv").forEach((b) => { b.onclick = () => { const v = prompt("ID YouTube:", customYt[b.dataset.id] || ""); if (v === null) return; if (v.trim()) customYt[b.dataset.id] = v.trim(); else delete customYt[b.dataset.id]; store.set("hub50x_yt_v1", customYt); renderVid(); }; });
}
document.getElementById("vidCat").onchange = document.getElementById("vidSearch").oninput = renderVid;

// Quiz (50)
function nextQuiz() {
  const t = document.getElementById("qTopic").value, pool = t === "all" ? QUIZ_BANK : QUIZ_BANK.filter((x) => x.t === t);
  const item = pool[Math.floor(Math.random() * pool.length)];
  const box = document.getElementById("qBox");
  box.innerHTML = `<span class="pill">${item.t}</span><p><strong>${item.q}</strong></p>` + item.o.map((txt, i) => `<button type="button" class="opt" data-ok="${i === item.a ? 1 : 0}">${txt}</button>`).join("");
  box.querySelectorAll(".opt").forEach((b) => { b.onclick = () => { box.querySelectorAll(".opt").forEach((x) => { x.disabled = true; }); if (b.dataset.ok === "1") { b.classList.add("ok"); qScore += 10; qStreak++; wallet.credits += 10; saveWallet(); beep(760); } else { b.classList.add("no"); qStreak = 0; beep(200); } document.getElementById("qScore").textContent = "Punti: " + qScore; document.getElementById("qStreak").textContent = "Serie: " + qStreak; }; });
}
document.getElementById("qTopic").onchange = document.getElementById("qNext").onclick = nextQuiz;

// Ricette (50)
function renderRec() {
  const c = document.getElementById("rCat").value, f = document.getElementById("rSearch").value.trim().toLowerCase();
  const list = (RECIPES || []).filter((r) => (c === "all" || r.cat === c) && (!f || r.name.toLowerCase().includes(f)));
  document.getElementById("rGrid").innerHTML = list.map((r) => `<div class="item clickable" data-topic="${r.name.replace(/"/g, "&quot;")}"><div class="rank-row"><span class="pill">${r.cat} · ${r.time}</span><span class="pill gold">${r.diff}</span></div><strong>${r.name}</strong><p class="muted">${r.steps.join(" ")}</p></div>`).join("");
  document.querySelectorAll("#rGrid .clickable").forEach((el) => { el.onclick = () => searchTopic(el.dataset.topic); });
}
document.getElementById("rCat").onchange = document.getElementById("rSearch").oninput = renderRec;

// Shop & Armi
const PACKS = [{ id: "g100", pack: "100 Gemme", price: "€1,99", g: 100, c: 0 }, { id: "vip", pack: "VIP Pass", price: "€9,99", g: 500, c: 1000 }];
function renderWeapons() {
  document.getElementById("weaponGrid").innerHTML = WEAPONS.map((w) => {
    const own = wallet.weapons.includes(w.id), eq = wallet.eq === w.id;
    return `<div class="item"><strong>${w.name}</strong><p class="muted">Dmg ${w.dmg} · Ammo ${w.ammo}</p>${own ? `<button type="button" class="btn ${eq ? "ok" : "ghost"} weq" data-id="${w.id}">${eq ? "Equip" : "Usa"}</button>` : `<button type="button" class="btn gold wbuy" data-id="${w.id}">Compra (${wallet.isOwner ? 0 : w.cost})</button>`}</div>`;
  }).join("");
  document.querySelectorAll(".weq").forEach((b) => { b.onclick = () => { wallet.eq = b.dataset.id; doom?.setAmmoForEq(); saveWallet(); }; });
  document.querySelectorAll(".wbuy").forEach((b) => { b.onclick = () => { const w = WEAPONS.find((x) => x.id === b.dataset.id); const c = wallet.isOwner ? 0 : w.cost; if (wallet.credits < c) return alert("Crediti insufficienti"); wallet.credits -= c; wallet.weapons.push(w.id); wallet.eq = w.id; doom?.setAmmoForEq(); saveWallet(); }; });
}
function renderPerks() {
  document.getElementById("perkGrid").innerHTML = PERKS.map((p) => `<div class="item"><strong>${p.name}</strong><p class="muted">${p.desc}</p>${wallet.perks.includes(p.id) ? `<span class="pill ok">Attivo</span>` : `<button type="button" class="btn gold pb" data-id="${p.id}">Compra (${wallet.isOwner ? 0 : p.cost})</button>`}</div>`).join("");
  document.querySelectorAll(".pb").forEach((b) => { b.onclick = () => { const p = PERKS.find((x) => x.id === b.dataset.id); const c = wallet.isOwner ? 0 : p.cost; if (wallet.credits < c) return alert("Crediti insufficienti"); wallet.credits -= c; wallet.perks.push(p.id); saveWallet(); }; });
}
function renderIap() {
  document.getElementById("iapGrid").innerHTML = PACKS.map((p) => `<div class="item"><strong>${p.pack}</strong><button type="button" class="btn gold ib" data-id="${p.id}">${wallet.isOwner ? "Gratis" : p.price}</button></div>`).join("");
  document.querySelectorAll(".ib").forEach((b) => { b.onclick = () => { const p = PACKS.find((x) => x.id === b.dataset.id); wallet.gems += p.g; wallet.credits += p.c; wallet.receipts = [{ id: "T" + Date.now().toString().slice(-4), pack: p.pack }, ...wallet.receipts].slice(0, 5); saveWallet(); }; });
}
document.getElementById("ownerToggleBtn").onclick = () => {
  if (wallet.isOwner) { wallet.isOwner = false; saveWallet(); return; }
  if (document.getElementById("ownerCodeInput").value.trim() !== OWNER_PIN) return alert("Codice errato");
  wallet.isOwner = true; document.getElementById("ownerCodeInput").value = ""; saveWallet();
};

document.getElementById("gameGrid").innerHTML = GAMES.map((g) => `<div class="item"><strong>${g.name}</strong><button type="button" class="btn ok gg" data-g="${g.id}">Gioca</button></div>`).join("");
document.querySelectorAll(".gg").forEach((b) => { b.onclick = () => arcade?.start(b.dataset.g); });
document.getElementById("stopGameBtn").onclick = () => arcade?.stop();
document.getElementById("audioBtn").onclick = () => { audioOn = !audioOn; document.getElementById("audioBtn").textContent = "Audio: " + (audioOn ? "ON" : "OFF"); };

saveWallet(); renderRank(); renderVid(); renderRec(); renderStudy(); nextQuiz(); doom?.loadLevel(0); doSearch(); updateLoopBadge();
