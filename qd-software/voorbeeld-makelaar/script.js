const $ = (id) => document.getElementById(id);
const el = (tag, klasse, ...inhoud) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  e.append(...inhoud);
  return e;
};
const datum = (iso, opties) => new Intl.DateTimeFormat("nl-BE", opties).format(new Date(`${iso}T12:00`));
const lang = (iso) => datum(iso, { weekday: "long", day: "numeric", month: "long" });
const kort = (iso) => datum(iso, { day: "numeric", month: "long" });
const isoVan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// De eerste zes dagen vanaf morgen, zonder zondag en 1 januari
const DAGEN = [];
for (const d = new Date(); DAGEN.length < 6;) {
  d.setDate(d.getDate() + 1);
  if (d.getDay() !== 0 && !(d.getMonth() === 0 && d.getDate() === 1)) DAGEN.push(isoVan(d));
}
const VANDAAG = isoVan(new Date());
const UREN = ["10:00", "11:00", "14:00", "16:30", "17:30", "18:30"];
const PAND = "Kerkstraat 12";
const FOTO = { "Kerkstraat 12": "gevel", "Molenweg 3": "molenweg", "Parklaan 88 bus 4": "parklaan" };
const STAND = { binnen: "Is binnen", gevraagd: "Aangevraagd", open: "Ontbreekt nog" };

const begin = () => ({
  bezoeken: [
    { dag: DAGEN[0], uur: "14:00", naam: "Familie De Wilde", pand: PAND },
    { dag: DAGEN[0], uur: "16:30", naam: "Karim Haddad", pand: "Molenweg 3" },
    { dag: DAGEN[1], uur: "10:00", naam: "Sofie Martens", pand: PAND },
    { dag: DAGEN[1], uur: "17:30", naam: "Jan en Els Goossens", pand: PAND },
  ],
  dossiers: {
    "Kerkstraat 12": { "EPC": "binnen", "Bodemattest": "binnen", "Elektrische keuring": "open", "Asbestattest": "open", "Stedenbouwkundige inlichtingen": "gevraagd" },
    "Molenweg 3": { "EPC": "binnen", "Bodemattest": "gevraagd", "Elektrische keuring": "binnen", "Asbestattest": "binnen", "Stedenbouwkundige inlichtingen": "binnen" },
    "Parklaan 88 bus 4": { "EPC": "binnen", "Bodemattest": "binnen", "Elektrische keuring": "binnen", "Asbestattest": "binnen", "Stedenbouwkundige inlichtingen": "binnen" },
  },
  start: VANDAAG,
});

// Alles blijft in dit tabblad. Zonder opslag werkt het ook, tot je herlaadt.
const SLEUTEL = "qd-voorbeeld-makelaar";
let data = begin();
try {
  const oud = JSON.parse(sessionStorage.getItem(SLEUTEL));
  if (oud?.start === VANDAAG) data = oud;
} catch { /* begin gewoon opnieuw */ }
const bewaar = () => { try { sessionStorage.setItem(SLEUTEL, JSON.stringify(data)); } catch { /* geen opslag */ } };

let dag = DAGEN[0];
let uur = "";
let pand = PAND;
const mijn = () => data.bezoeken.find((b) => b.mijn);
const bezet = (d, u) => data.bezoeken.some((b) => b.dag === d && b.uur === u);

// Wisselen tussen klant en kantoor
const tabs = [$("t-klant"), $("t-kantoor")];
function toon(tab) {
  tabs.forEach((t) => {
    const aan = t === tab;
    t.setAttribute("aria-selected", aan);
    t.tabIndex = aan ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !aan;
  });
  if (tab === $("t-kantoor") && mijn()) { mijn().gezien = true; bewaar(); }
  teken();
  window.scrollTo({ top: 0, behavior: "instant" });
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => toon(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    toon(tabs[1 - i]);
    tabs[1 - i].focus();
  });
});

function knop(klasse, tekst, bijKlik) {
  const k = el("button", klasse, tekst);
  k.type = "button";
  k.addEventListener("click", bijKlik);
  return k;
}
// Na het hertekenen blijft de focus op dezelfde plaats in de lijst
function vul(id, kinderen) {
  const lijst = $(id);
  const i = [...lijst.querySelectorAll("button")].indexOf(document.activeElement);
  lijst.replaceChildren(...kinderen);
  if (i >= 0) {
    const knoppen = [...lijst.querySelectorAll("button:not(:disabled)")];
    (lijst.querySelectorAll("button")[i] ?? knoppen.at(-1))?.focus();
  }
}

function tekenKlant() {
  const b = mijn();
  $("boek").hidden = !!b;
  $("klaar").hidden = !b;
  if (b) $("klaar-tekst").textContent = `We verwachten je op ${lang(b.dag)} om ${b.uur} in de ${b.pand}.`;
  vul("dagen", DAGEN.map((d) => {
    const k = knop("", datum(d, { weekday: "long" }), () => { dag = d; uur = ""; tekenKlant(); });
    k.append(el("span", "", kort(d)));
    k.setAttribute("aria-pressed", d === dag);
    return k;
  }));
  vul("uren", UREN.map((u) => {
    const k = knop("", u, () => { uur = u; $("uur-fout").textContent = ""; tekenKlant(); });
    k.setAttribute("aria-pressed", u === uur);
    if (bezet(dag, u)) { k.disabled = true; k.setAttribute("aria-label", `${u}, bezet`); }
    return k;
  }));
}

function tekenAfspraken() {
  const lijst = [...data.bezoeken].sort((a, b) => (a.dag + a.uur).localeCompare(b.dag + b.uur));
  $("groet").textContent = lijst.length === 0 ? "Nog geen bezichtigingen" : lijst.length === 1 ? "Je hebt 1 bezichtiging" : `Je hebt ${lijst.length} bezichtigingen`;
  vul("afspraken", [...new Set(lijst.map((b) => b.dag))].map((d) => {
    const rijen = lijst.filter((b) => b.dag === d).map((b) => {
      const wie = el("p", "", el("strong", "", b.naam));
      if (b.mijn) wie.append(el("span", "new-tag", "Nieuw"));
      const waar = el("p", "where", b.gsm ? `${b.pand}, ${b.gsm}` : b.pand);
      const weg = knop("small", "Annuleer", () => { data.bezoeken = data.bezoeken.filter((x) => x !== b); bewaar(); teken(); });
      weg.setAttribute("aria-label", `Annuleer de bezichtiging van ${b.naam}`);
      return el("li", b.mijn ? "visit new" : "visit", el("time", "", b.uur), el("div", "", wie, waar), weg);
    });
    return el("div", "day", el("h2", "", lang(d)), el("ul", "", ...rijen));
  }));
}

const ontbreekt = (p) => Object.values(data.dossiers[p]).filter((s) => s !== "binnen").length;
const stand = (n) => n === 0 ? "Volledig" : `Nog ${n} ${n === 1 ? "document" : "documenten"}`;
function tekenDossiers() {
  vul("panden", Object.keys(data.dossiers).map((p) => {
    const n = ontbreekt(p);
    const foto = el("img");
    foto.src = `img/${FOTO[p]}.webp`;
    foto.alt = "";
    const k = knop("", foto, () => { pand = p; tekenDossiers(); });
    k.append(el("span", "", el("strong", "", p), el("span", n ? "open" : "ok", stand(n))));
    k.setAttribute("aria-pressed", p === pand);
    return k;
  }));
  const n = ontbreekt(pand);
  $("dossier-titel").textContent = pand;
  $("dossier-stand").textContent = n === 0 ? "Alles is binnen. Dit dossier is volledig." : `${stand(n)} nodig.`;
  vul("documenten", Object.entries(data.dossiers[pand]).map(([doc, s]) => {
    const klasse = { binnen: "ok", gevraagd: "muted", open: "open" }[s];
    const rij = el("li", "", el("div", "", el("strong", "", doc), el("span", klasse, STAND[s])));
    if (s !== "binnen") {
      const k = knop("small", s === "open" ? "Vraag op" : "Ontvangen", () => {
        data.dossiers[pand][doc] = s === "open" ? "gevraagd" : "binnen";
        bewaar();
        tekenDossiers();
      });
      k.setAttribute("aria-label", `${doc}: ${s === "open" ? "vraag op" : "ontvangen"}`);
      rij.append(k);
    }
    return rij;
  }));
}

function teken() {
  tekenKlant();
  tekenAfspraken();
  tekenDossiers();
  const nieuw = mijn() && !mijn().gezien;
  $("badge").hidden = !nieuw;
  $("badge").textContent = nieuw ? "1" : "";
}

// Formulier
function controleer(id, fout) {
  $(`${id}-fout`).textContent = fout;
  $(id).setAttribute("aria-invalid", !!fout);
  return !fout;
}
$("boek").addEventListener("submit", (e) => {
  e.preventDefault();
  const naam = $("naam").value.trim();
  const gsm = $("gsm").value.trim();
  $("uur-fout").textContent = uur ? "" : "Kies een uur dat nog vrij is.";
  const naamOk = controleer("naam", naam ? "" : "Vul je naam in.");
  const gsmOk = controleer("gsm", gsm.replace(/\D/g, "").length >= 9 ? "" : "Vul een gsm-nummer in, zoals 0470 12 34 56.");
  if (!uur) return $("uren").querySelector("button:not(:disabled)")?.focus();
  if (!naamOk) return $("naam").focus();
  if (!gsmOk) return $("gsm").focus();
  data.bezoeken.push({ dag, uur, naam, gsm, pand: PAND, mijn: true });
  uur = "";
  bewaar();
  teken();
  $("klaar-titel").focus({ preventScroll: true });
  $("bezichtig").scrollIntoView();
});
$("naar-kantoor").addEventListener("click", () => { toon($("t-kantoor")); $("t-kantoor").focus({ preventScroll: true }); });
$("annuleer").addEventListener("click", () => {
  data.bezoeken = data.bezoeken.filter((b) => !b.mijn);
  bewaar();
  teken();
  $("dagen").querySelector("[aria-pressed=true]")?.focus();
});
$("reset").addEventListener("click", () => {
  data = begin();
  dag = DAGEN[0];
  uur = "";
  pand = PAND;
  $("boek").reset();
  ["uur", "naam", "gsm"].forEach((id) => { $(`${id}-fout`).textContent = ""; $(id)?.removeAttribute("aria-invalid"); });
  bewaar();
  toon($("t-klant"));
});

// Agendabestand, een half uur per bezichtiging
$("agenda").addEventListener("click", () => {
  const b = mijn();
  const [u, m] = b.uur.split(":").map(Number);
  const tijd = (min) => `${b.dag.replaceAll("-", "")}T${String(Math.floor(min / 60)).padStart(2, "0")}${String(min % 60).padStart(2, "0")}00`;
  const nu = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//QD SOFTWARE//Voorbeeld makelaar//NL", "BEGIN:VEVENT",
    `UID:${b.dag}-${u}${m}@qd-voorbeeld`, `DTSTAMP:${nu}`, `DTSTART:${tijd(u * 60 + m)}`, `DTEND:${tijd(u * 60 + m + 30)}`,
    `SUMMARY:Bezichtiging ${b.pand} (voorbeeld)`, `LOCATION:${b.pand}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const link = el("a");
  link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  link.download = "bezichtiging.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

teken();
