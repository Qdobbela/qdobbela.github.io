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
const euro = (n) => new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
const invoer = (n) => String(n % 1 ? n.toFixed(2) : n).replace(".", ",");
const aantal = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const personenTekst = (n) => aantal(n, "persoon", "personen");
const leesPrijs = (tekst) => {
  const t = tekst.replace("€", "").trim();
  return /^\d{1,3}([.,]\d{1,2})?$/.test(t) && parseFloat(t.replace(",", ".")) > 0 ? parseFloat(t.replace(",", ".")) : null;
};

// De eerste zes open dagen vanaf morgen: dicht op maandag, dinsdag, Kerstmis en Nieuwjaar
const DAGEN = [];
for (const d = new Date(); DAGEN.length < 6;) {
  d.setDate(d.getDate() + 1);
  const feest = ["1-1", "25-12"].includes(`${d.getDate()}-${d.getMonth() + 1}`);
  if (d.getDay() !== 1 && d.getDay() !== 2 && !feest) DAGEN.push(isoVan(d));
}
const VANDAAG = isoVan(new Date());
const UREN = ["18:00", "18:30", "19:00", "19:30", "20:00", "20:30"];
const GROEPEN = ["Vooraf", "Hoofdgerecht", "Dessert"];
const TITEL = { Vooraf: "Vooraf", Hoofdgerecht: "Hoofdgerechten", Dessert: "Desserts" };
const PLAATSEN = 12; // stoelen per aankomstuur

const begin = () => ({
  reservaties: [
    { dag: DAGEN[0], uur: "18:30", naam: "Familie Claes", personen: 5, nota: "Een kinderstoel graag" },
    { dag: DAGEN[0], uur: "19:00", naam: "Yasmina Amrani", personen: 6 },
    { dag: DAGEN[0], uur: "19:00", naam: "Pieter Maes", personen: 6 },
    { dag: DAGEN[0], uur: "20:00", naam: "Lotte en Bram", personen: 2, nota: "Notenallergie" },
    { dag: DAGEN[1], uur: "18:00", naam: "Rita Verhaeghe", personen: 4 },
    { dag: DAGEN[1], uur: "19:30", naam: "Verjaardag Tom", personen: 8, nota: "Brengt zelf taart mee" },
  ],
  gerechten: [
    { groep: "Vooraf", naam: "Garnaalkroketten", uitleg: "Twee stuks, gefrituurde peterselie en citroen", prijs: 18 },
    { groep: "Vooraf", naam: "Pompoensoep", uitleg: "Met geroosterde pitten en brood", prijs: 8.5 },
    { groep: "Hoofdgerecht", naam: "Pladijs in de boter", uitleg: "Hele vis, sla en frietjes", prijs: 27 },
    { groep: "Hoofdgerecht", naam: "Mosselen uit de pan", uitleg: "Look, peterselie en witte wijn", prijs: 26 },
    { groep: "Hoofdgerecht", naam: "Macaroni uit de oven", uitleg: "Oude kaas, groene peper en een krokante korst", prijs: 19 },
    { groep: "Hoofdgerecht", naam: "Burger van het huis", uitleg: "Belgisch rund, tomaat en gebakken ajuin", prijs: 21, op: true },
    { groep: "Dessert", naam: "Bavarois van framboos", uitleg: "Verse frambozen en crumble", prijs: 10 },
    { groep: "Dessert", naam: "Warm cakeje", uitleg: "Vanillesaus en rood fruit", prijs: 9.5 },
  ],
  start: VANDAAG,
});

// Alles blijft in dit tabblad. Zonder opslag werkt het ook, tot je herlaadt.
const SLEUTEL = "qd-voorbeeld-restaurant";
let data = begin();
try {
  const oud = JSON.parse(sessionStorage.getItem(SLEUTEL));
  if (oud?.start === VANDAAG) data = oud;
} catch { /* begin gewoon opnieuw */ }
const bewaar = () => { try { sessionStorage.setItem(SLEUTEL, JSON.stringify(data)); } catch { /* geen opslag */ } };

let personen = 2;
let dag = DAGEN[0];
let uur = "";
const mijn = () => data.reservaties.find((r) => r.mijn);
const vrij = (d, u) => PLAATSEN - data.reservaties.filter((r) => r.dag === d && r.uur === u).reduce((n, r) => n + r.personen, 0);

// Wisselen tussen gast en zaak
const tabs = [$("t-gast"), $("t-zaak")];
function toon(tab) {
  tabs.forEach((t) => {
    const aan = t === tab;
    t.setAttribute("aria-selected", aan);
    t.tabIndex = aan ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !aan;
  });
  if (tab === $("t-zaak") && mijn()) { mijn().gezien = true; bewaar(); }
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

function tekenKaart() {
  $("kaart").replaceChildren(...GROEPEN.map((g) => {
    const rijen = data.gerechten.filter((x) => x.groep === g).map((x) => {
      const naam = el("h4", "", x.naam);
      const tekst = el("div", "", naam);
      if (x.uitleg) tekst.append(el("p", "", x.uitleg));
      return el("li", x.op ? "uitverkocht" : "", tekst, el("span", "prijs", x.op ? "Vandaag op" : euro(x.prijs)));
    });
    if (!rijen.length) return "";
    const groep = el("div", "groep", el("h3", "", TITEL[g]), el("ul", "", ...rijen));
    groep.dataset.groep = g;
    return groep;
  }));
}

function tekenFormulier() {
  const r = mijn();
  $("boek").hidden = !!r;
  $("klaar").hidden = !r;
  if (r) $("klaar-tekst").textContent = `We verwachten je op ${lang(r.dag)} om ${r.uur}, met ${personenTekst(r.personen)}.`;
  if (uur && vrij(dag, uur) < personen) uur = "";
  vul("personen", [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
    const k = knop("", String(n), () => { personen = n; tekenFormulier(); });
    k.setAttribute("aria-label", personenTekst(n));
    k.setAttribute("aria-pressed", n === personen);
    return k;
  }));
  vul("dagen", DAGEN.map((d) => {
    const k = knop("", datum(d, { weekday: "long" }), () => { dag = d; uur = ""; tekenFormulier(); });
    k.append(el("span", "", kort(d)));
    k.setAttribute("aria-pressed", d === dag);
    return k;
  }));
  vul("uren", UREN.map((u) => {
    const k = knop("", u, () => { uur = u; $("uur-fout").textContent = ""; tekenFormulier(); });
    k.setAttribute("aria-pressed", u === uur);
    if (vrij(dag, u) < personen) { k.disabled = true; k.setAttribute("aria-label", `${u}, geen plaats voor ${personenTekst(personen)}`); }
    return k;
  }));
}

function tekenReservaties() {
  const lijst = [...data.reservaties].sort((a, b) => (a.dag + a.uur).localeCompare(b.dag + b.uur));
  const som = (rs) => rs.reduce((n, r) => n + r.personen, 0);
  $("groet").textContent = lijst.length ? `Je verwacht ${aantal(som(lijst), "gast", "gasten")}` : "Nog geen reservaties";
  vul("reservaties", [...new Set(lijst.map((r) => r.dag))].map((d) => {
    const vanDag = lijst.filter((r) => r.dag === d);
    const rijen = vanDag.map((r) => {
      const wie = el("p", "", el("strong", "", r.naam));
      if (r.mijn) wie.append(el("span", "new-tag", "Nieuw"));
      const info = el("div", "", wie, el("p", "where", r.gsm ? `${personenTekst(r.personen)}, ${r.gsm}` : personenTekst(r.personen)));
      if (r.nota) info.append(el("p", "nota", r.nota));
      const weg = knop("small", "Annuleer", () => { data.reservaties = data.reservaties.filter((x) => x !== r); bewaar(); teken(); });
      weg.setAttribute("aria-label", `Annuleer de reservatie van ${r.naam}`);
      return el("li", r.mijn ? "visit new" : "visit", el("time", "", r.uur), info, weg);
    });
    const kop = el("div", "day-kop", el("h2", "", lang(d)), el("p", "", `${aantal(vanDag.length, "tafel", "tafels")}, ${aantal(som(vanDag), "gast", "gasten")}`));
    return el("div", "day", kop, el("ul", "", ...rijen));
  }));
}

function meld(tekst, terug) {
  $("melding").replaceChildren(tekst);
  if (terug) $("melding").append(" ", knop("link", "Zet terug", terug));
}
function tekenBeheer() {
  vul("gerechten", GROEPEN.map((g) => {
    const rijen = data.gerechten.filter((x) => x.groep === g).map((x) => {
      const prijs = el("input");
      prijs.value = invoer(x.prijs);
      prijs.inputMode = "decimal";
      prijs.setAttribute("aria-label", `Prijs van ${x.naam} in euro`);
      prijs.addEventListener("change", () => {
        const n = leesPrijs(prijs.value);
        prijs.setAttribute("aria-invalid", n === null);
        if (n === null) return meld(`Vul voor ${x.naam} een prijs in, zoals 18,50.`);
        x.prijs = n;
        prijs.value = invoer(n);
        bewaar();
        tekenKaart();
        meld(`${x.naam} kost nu ${euro(n)}.`);
      });
      const op = knop("small", x.op ? "Weer beschikbaar" : "Is op", () => {
        x.op = !x.op;
        bewaar();
        tekenKaart();
        tekenBeheer();
        meld(x.op ? `${x.naam} staat als op.` : `${x.naam} is weer te bestellen.`);
      });
      op.setAttribute("aria-label", `${x.naam}: ${x.op ? "weer beschikbaar" : "is op"}`);
      const weg = knop("link", "Verwijder", () => {
        const i = data.gerechten.indexOf(x);
        data.gerechten.splice(i, 1);
        bewaar();
        tekenKaart();
        tekenBeheer();
        meld(`${x.naam} is van de kaart.`, () => {
          data.gerechten.splice(i, 0, x);
          bewaar();
          tekenKaart();
          tekenBeheer();
          meld(`${x.naam} staat terug op de kaart.`);
        });
      });
      weg.setAttribute("aria-label", `Verwijder ${x.naam}`);
      return el("li", x.op ? "is-op" : "", el("strong", "", x.naam), el("span", "bedrag", "€", prijs), op, weg);
    });
    return rijen.length ? el("div", "groep", el("h3", "", TITEL[g]), el("ul", "", ...rijen)) : "";
  }));
}

function teken() {
  tekenKaart();
  tekenFormulier();
  tekenReservaties();
  tekenBeheer();
  const nieuw = mijn() && !mijn().gezien;
  $("badge").hidden = !nieuw;
  $("badge").textContent = nieuw ? "1" : "";
}

// Formulieren
function controleer(id, fout) {
  $(`${id}-fout`).textContent = fout;
  $(id).setAttribute("aria-invalid", !!fout);
  return !fout;
}
function wisFouten(...ids) {
  ids.forEach((id) => { $(`${id}-fout`).textContent = ""; $(id)?.removeAttribute("aria-invalid"); });
}
$("boek").addEventListener("submit", (e) => {
  e.preventDefault();
  const naam = $("naam").value.trim();
  const gsm = $("gsm").value.trim();
  const nota = $("nota").value.trim();
  $("uur-fout").textContent = uur ? "" : "Kies een uur dat nog vrij is.";
  const naamOk = controleer("naam", naam ? "" : "Vul je naam in.");
  const gsmOk = controleer("gsm", gsm.replace(/\D/g, "").length >= 9 ? "" : "Vul een gsm-nummer in, zoals 0470 12 34 56.");
  if (!uur) return ($("uren").querySelector("button:not(:disabled)") ?? $("dagen").querySelector("button")).focus();
  if (!naamOk) return $("naam").focus();
  if (!gsmOk) return $("gsm").focus();
  data.reservaties.push({ dag, uur, naam, gsm, nota, personen, mijn: true });
  uur = "";
  bewaar();
  teken();
  $("klaar-titel").focus({ preventScroll: true });
  $("reserveer").scrollIntoView();
});
$("naar-zaak").addEventListener("click", () => { toon($("t-zaak")); $("t-zaak").focus({ preventScroll: true }); });
$("annuleer").addEventListener("click", () => {
  data.reservaties = data.reservaties.filter((r) => !r.mijn);
  bewaar();
  teken();
  $("dagen").querySelector("[aria-pressed=true]")?.focus();
});
$("nieuw").addEventListener("submit", (e) => {
  e.preventDefault();
  const naam = $("g-naam").value.trim();
  const prijs = leesPrijs($("g-prijs").value);
  const naamOk = controleer("g-naam", naam ? "" : "Vul de naam van het gerecht in.");
  const prijsOk = controleer("g-prijs", prijs !== null ? "" : "Vul een prijs in, zoals 18,50.");
  if (!naamOk) return $("g-naam").focus();
  if (!prijsOk) return $("g-prijs").focus();
  data.gerechten.push({ groep: $("g-groep").value, naam, uitleg: $("g-uitleg").value.trim(), prijs });
  bewaar();
  $("nieuw").reset();
  tekenKaart();
  tekenBeheer();
  meld(`${naam} staat op de kaart.`);
  $("naar-kaart").focus();
});
$("naar-kaart").addEventListener("click", () => {
  toon($("t-gast"));
  $("t-gast").focus({ preventScroll: true });
  $("menu").scrollIntoView({ behavior: "instant" });
});
$("reset").addEventListener("click", () => {
  data = begin();
  personen = 2;
  dag = DAGEN[0];
  uur = "";
  $("boek").reset();
  $("nieuw").reset();
  $("melding").replaceChildren();
  wisFouten("uur", "naam", "gsm", "g-naam", "g-prijs");
  bewaar();
  toon($("t-gast"));
});

// Agendabestand, twee uur per tafel
$("agenda").addEventListener("click", () => {
  const r = mijn();
  const [u, m] = r.uur.split(":").map(Number);
  const tijd = (h) => `${r.dag.replaceAll("-", "")}T${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  const nu = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//QD SOFTWARE//Voorbeeld restaurant//NL", "BEGIN:VEVENT",
    `UID:${r.dag}-${u}${m}@qd-voorbeeld`, `DTSTAMP:${nu}`, `DTSTART:${tijd(u)}`, `DTEND:${tijd(u + 2)}`,
    `SUMMARY:Bistro Pladijs\\, ${personenTekst(r.personen)} (voorbeeld)`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const link = el("a");
  link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  link.download = "tafel.ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

teken();
