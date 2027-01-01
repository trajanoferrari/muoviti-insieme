// Muoviti Insieme — frontend. Fonte unica nel repo; API unica su Cloudflare (Supabase dietro).
// Sul dominio principale l'API è same-origin; sul mirror Netlify chiama l'API Cloudflare.
const API_BASE = location.hostname.endsWith("muovitiinsieme.it") || location.hostname === "localhost"
  ? "" : "https://muovitiinsieme.it";

const DAYS = [
  ["Presenza", "Oggi non serve fare tutto. Serve esserci.", "Alzati e siediti da una sedia stabile, 5 volte, piano."],
  ["Forza", "Le gambe che ti portano in giro si allenano un gesto alla volta.", "In piedi vicino a un muro, sali sulle punte 8 volte, piano."],
  ["Equilibrio", "Stare in piedi sicuri è una libertà che si allena.", "Un piede davanti all’altro vicino a un appoggio, 20 secondi per lato."],
  ["Gioia", "La musica non chiede il permesso: mettila e muoviti.", "Passo laterale a tempo per una canzone intera."],
  ["Respiro", "Un minuto lento cambia il tono della giornata.", "Apri e chiudi le braccia respirando, 6 volte."],
  ["Insieme", "Chi si muove con altri, continua più a lungo.", "Cammina 10 minuti, anche intorno all’isolato, e saluta qualcuno."],
  ["Riposo attivo", "Anche il riposo fa parte dell’allenamento.", "Mobilità dolce di spalle e caviglie, seduti, 2 minuti."],
];
const dayIdx = (new Date().getDay() + 6) % 7; // lunedì = 0
const [word, wordText, gesture] = DAYS[dayIdx];
document.getElementById("wordToday").textContent = word;
document.getElementById("wordText").textContent = wordText;
document.getElementById("gestureToday").innerHTML = "<strong>Gesto di oggi:</strong> " + gesture;
const [tWord] = DAYS[(dayIdx + 1) % 7];
document.getElementById("tomorrowPreview").textContent = "Domani la parola sarà: " + tWord + ".";

document.getElementById("daysGrid").innerHTML = DAYS.map((d, i) =>
  `<article><p class="d">Giorno ${i + 1}</p><h3>${d[0]}</h3><p>${d[1]}</p><p><strong>Gesto funzionale:</strong> ${d[2]}</p></article>`).join("");


// Canzone del giorno: Trajano propone una canzone nuova ogni giorno, collegata al passo.
// Per cambiare la proposta basta sostituire id/titolo/passo qui (rotazione settimanale).
const SONGS = [
  ["4i4BVY2JiH4mDSLIBdNGKD", "On My Soul — Bruno Mars", "1·2·3·4: passo laterale a destra, passo laterale a sinistra, a tempo."],
  ["4UHAvi0B47EjwHqKLdrGlA", "Diggy Dee — Charly Black, Sak Noel", "1·2·3·4: due passi avanti, due passi indietro, con le spalle libere."],
  ["1atpCysr9qowW7g0DDZDYE", "Boom Body — Shaggy, Akon, Aidonia", "1·2·3·4: ginocchia morbide, peso da un piede all’altro."],
  ["4UtQ345hZm2jFER0IKLcDB", "Work It Out — Salvi, Braveboy", "1·2·3·4: passo laterale con battito di mani sul 4."],
  ["6HEKd3qk1YeNl4qWq2YO2v", "Beautiful Sunday — ZANU", "1·2·3·4: cammina sul posto, braccia che ondeggiano piano."],
  ["58p3UpboROiWFusqWvoJJm", "Yo Contento — Blackie BLK", "1·2·3·4: mezzo giro a destra, mezzo giro a sinistra, sorridendo."],
  ["6vsajTbLWyrVPHtYvbX35J", "La Bachata — Sofía Reyes", "1·2·3·4: passo laterale e tocco, come nella bachata, senza fretta."],
];
const [songId, songTitle, stepToday] = SONGS[dayIdx];
document.getElementById("songToday").innerHTML = "<strong>Oggi Trajano propone:</strong> " + songTitle;
document.getElementById("stepToday").textContent = stepToday;
document.getElementById("songPlayer").innerHTML = `<iframe title="Canzone di oggi su Spotify" style="border-radius:16px;width:100%;height:152px;border:0" src="https://open.spotify.com/embed/track/${songId}?utm_source=generator" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;

const todayKey = () => new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
const profile = () => { try { return JSON.parse(localStorage.getItem("muoviti-profile")); } catch { return null; } };
const localDays = () => { try { return JSON.parse(localStorage.getItem("muoviti-days")) || []; } catch { return []; } };

function renderWeek() {
  const days = localDays(), names = ["L", "M", "M", "G", "V", "S", "D"];
  const now = new Date(), monday = new Date(now); monday.setDate(now.getDate() - dayIdx);
  document.getElementById("weekDots").innerHTML = names.map((n, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const key = d.toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
    return `<i class="${days.includes(key) ? "done" : ""}" title="${key}">${n}</i>`;
  }).join("");
  const total = days.length, month = days.filter(d => d.startsWith(todayKey().slice(0, 7))).length;
  document.getElementById("bar7").style.width = Math.min(100, total / 7 * 100) + "%";
  document.getElementById("bar15").style.width = Math.min(100, total / 15 * 100) + "%";
  document.getElementById("bar25").style.width = Math.min(100, month / 25 * 100) + "%";
  const p = profile();
  document.getElementById("myStats").textContent = p
    ? `${p.name}: ${total} presenze in totale, ${month} questo mese.` +
      (total >= 15 ? " Hai entrambe le stelle ★★." : total >= 7 ? " Hai la prima stella ★." : ` Ti mancano ${7 - total} giorni alla prima stella.`) +
      (month >= 25 ? " Sigillo del mese conquistato ✦." : "")
    : "Crea il profilo gratuito qui sotto per contare le tue presenze.";
  document.getElementById("toggleRanking").hidden = !p;
  document.getElementById("deleteProfile").hidden = !p;
  if (p) document.getElementById("toggleRanking").textContent = p.ranking_consent ? "Esci dalla classifica" : "Entra nella classifica";
}
renderWeek();

async function api(path, body) {
  const r = await fetch(API_BASE + path, body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  } : undefined);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Errore di rete");
  return data;
}

async function loadRanking() {
  try {
    const { ranking } = await api("/api/ranking");
    if (ranking && ranking.length)
      document.getElementById("rankingList").innerHTML =
        ranking.map(r => `<li><strong>${r.name}</strong> — ${r.presences} presenze</li>`).join("");
  } catch { /* classifica non raggiungibile: resta il testo onesto */ }
}
loadRanking();

document.getElementById("presenceBtn").addEventListener("click", async () => {
  const status = document.getElementById("presenceStatus");
  const days = localDays(), today = todayKey();
  if (!days.includes(today)) { days.push(today); localStorage.setItem("muoviti-days", JSON.stringify(days)); }
  renderWeek();
  const p = profile();
  if (!p) { status.textContent = "Segnato su questo dispositivo ✓ Crea il profilo qui sotto per farlo contare anche nella classifica."; return; }
  status.textContent = "Segno la presenza…";
  try {
    const res = await api("/api/presence", { profile_id: p.id, recovery_code: p.recovery_code });
    status.textContent = `Presenza segnata ✓ ${res.month_presences} questo mese, ${res.total_presences} in totale.` +
      (res.sigillo ? " Sigillo del mese conquistato ✦" : "");
    loadRanking();
  } catch (e) { status.textContent = "Segnato su questo dispositivo; il server non ha risposto (" + e.message + "). Riprova più tardi."; }
});

document.getElementById("waitlistForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target), status = document.getElementById("waitlistStatus");
  status.textContent = "Invio…";
  try {
    await api("/api/waitlist", {
      name: f.get("name"), age: Number(f.get("age")), email: f.get("email"), whatsapp: f.get("whatsapp"),
      availability: f.get("availability"), consent: !!f.get("consent"), whatsapp_optin: !!f.get("whatsapp_optin"),
    });
    status.textContent = "Ci sei ✓ Ti avvisiamo quando il primo gruppo parte.";
    ev.target.reset();
  } catch (e) { status.textContent = "Non è andato: " + e.message + ". Riprova tra poco."; }
});

document.getElementById("profileForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = new FormData(ev.target), status = document.getElementById("profileStatus");
  status.textContent = "Creo il profilo…";
  try {
    const p = await api("/api/profile", { name: f.get("name"), ranking_consent: !!f.get("ranking_consent") });
    localStorage.setItem("muoviti-profile", JSON.stringify(p));
    status.textContent = `Profilo creato ✓ Il tuo codice di recupero è ${p.recovery_code} — scrivilo da qualche parte.`;
    renderWeek();
  } catch (e) { status.textContent = "Non è andato: " + e.message; }
});

document.getElementById("toggleRanking").addEventListener("click", async () => {
  const p = profile(); if (!p) return;
  try {
    const res = await api("/api/profile/ranking", { profile_id: p.id, recovery_code: p.recovery_code, ranking_consent: !p.ranking_consent });
    p.ranking_consent = res.ranking_consent;
    localStorage.setItem("muoviti-profile", JSON.stringify(p));
    renderWeek(); loadRanking();
  } catch (e) { alert("Non è andato: " + e.message); }
});

document.getElementById("deleteProfile").addEventListener("click", async () => {
  const p = profile(); if (!p) return;
  if (!confirm("Cancellare profilo e presenze? Stelle e sigilli andranno persi.")) return;
  try {
    await api("/api/profile/delete", { profile_id: p.id, recovery_code: p.recovery_code });
    localStorage.removeItem("muoviti-profile"); localStorage.removeItem("muoviti-days");
    renderWeek(); loadRanking();
    document.getElementById("profileStatus").textContent = "Profilo cancellato.";
  } catch (e) { alert("Non è andato: " + e.message); }
});

// Movimento allo scroll: gli elementi entrano quando diventano visibili.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("js-motion");
  const items = document.querySelectorAll("main > section:not(.hero), .grid3 > article, .grid2 > article, .days > article, .place-gallery > figure, .split > figure");
  items.forEach((el, i) => {
    el.classList.add("reveal");
    if (el.matches(".split > figure")) el.classList.add(i % 2 ? "reveal-right" : "reveal-left");
    const siblings = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty("--d", Math.min(siblings, 5) * 90 + "ms");
  });
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
  items.forEach(el => io.observe(el));
  const showNear = () => items.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add("in"); });
  addEventListener("scroll", showNear, { passive: true }); setTimeout(showNear, 400);
})();
