const $ = (id) => document.getElementById(id);
const el = (tag, klasse, ...inhoud) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  e.append(...inhoud);
  return e;
};
function knop(klasse, tekst, bijKlik, label) {
  const k = el("button", klasse, tekst);
  k.type = "button";
  if (label) k.setAttribute("aria-label", label);
  k.addEventListener("click", bijKlik);
  return k;
}
const isoVan = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plusDagen = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return isoVan(d); };
const datum = (iso, opties = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat("nl-BE", opties).format(new Date(`${iso}T12:00`));
const euro = (n) => new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(n);
const getal = (n) => new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 2 }).format(n);
const uurTekst = (n) => `${getal(n)} uur`;
const cent = (n) => Math.round(n * 100) / 100;
const som = (lijst) => cent(lijst.reduce((n, x) => n + x.uren, 0));
// Leest "7", "7,5" en "7.5". Al de rest is null
const lees = (tekst) => (/^\d{1,4}([.,]\d{1,2})?$/.test(tekst.trim()) ? parseFloat(tekst.trim().replace(",", ".")) : null);
const leesUren = (tekst) => { const n = lees(tekst); return n > 0 && n <= 200 ? n : null; };

const VANDAAG = isoVan(new Date());
const BTW = 0.21;
const TYPES = {
  "Mensen aan het werk": "Foto's van je mensen aan het werk",
  "Producten": "Productfoto's",
  "Gebouw of atelier": "Foto's van je gebouw of atelier",
  "Een event": "Fotoreportage van je event",
};
const DUREN = { "Een halve dag": 4, "Een hele dag": 8, "Dat weet ik nog niet": 4 };

const begin = () => ({
  start: VANDAAG,
  volgend: 18,
  klussen: [
    { id: 1, klant: "Bakkerij Stroobant", type: "Producten", duur: "Een halve dag", uitleg: "Twaalf broden en taarten voor onze nieuwe webshop.", mail: "info@bakkerij.example", status: "nieuw", uren: [] },
    { id: 2, klant: "Garage Verlinden", type: "Mensen aan het werk", duur: "Een halve dag", status: "verstuurd", nr: 17, datum: plusDagen(-3), tarief: 75, kosten: 35, regels: [{ wat: "Fotograferen in de werkplaats", uren: 4 }, { wat: "Selecteren en nabewerken", uren: 3 }], uren: [] },
    { id: 3, klant: "Houtatelier Peeters", type: "Mensen aan het werk", duur: "Een hele dag", status: "goed", nr: 16, datum: plusDagen(-16), tarief: 75, kosten: 40, regels: [{ wat: "Fotograferen in het atelier", uren: 8 }, { wat: "Selecteren en nabewerken", uren: 6 }],
      uren: [{ dag: plusDagen(-5), uren: 8, wat: "Fotograferen" }, { dag: plusDagen(-1), uren: 2.5, wat: "Selecteren" }] },
    { id: 4, klant: "Keramiek Lore", type: "Producten", duur: "Een halve dag", status: "goed", nr: 14, datum: plusDagen(-24), tarief: 75, kosten: 25, regels: [{ wat: "Fotograferen", uren: 4 }, { wat: "Nabewerken", uren: 2 }],
      uren: [{ dag: plusDagen(-9), uren: 4.5, wat: "Fotograferen" }, { dag: plusDagen(-2), uren: 3, wat: "Nabewerken" }] },
  ],
});

// Alles blijft in dit tabblad. Zonder opslag werkt het ook, tot je herlaadt.
const SLEUTEL = "qd-voorbeeld-freelancer";
let data = begin();
try {
  const oud = JSON.parse(sessionStorage.getItem(SLEUTEL));
  if (oud?.start === VANDAAG) data = oud;
} catch { /* begin gewoon opnieuw */ }
const bewaar = () => { try { sessionStorage.setItem(SLEUTEL, JSON.stringify(data)); } catch { /* geen opslag */ } };

let type = "";
let duur = "Een halve dag";
let open = null; // id van de klus die openstaat
const mijn = () => data.klussen.find((k) => k.mijn);
const totalen = ({ regels, tarief, kosten }) => {
  const netto = cent(regels.reduce((n, r) => n + cent(r.uren * tarief), 0) + kosten);
  const btw = cent(netto * BTW);
  return { netto, btw, totaal: cent(netto + btw) };
};

// Wisselen tussen klant en freelancer
const tabs = [$("t-klant"), $("t-zelf")];
const actief = () => tabs.find((t) => t.getAttribute("aria-selected") === "true");
function toon(tab) {
  tabs.forEach((t) => {
    const aan = t === tab;
    t.setAttribute("aria-selected", aan);
    t.tabIndex = aan ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !aan;
  });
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
function naarZelf() { toon($("t-zelf")); $("t-zelf").focus({ preventScroll: true }); }
function naarKlant() {
  toon($("t-klant"));
  $("vraag-titel").focus({ preventScroll: true });
  $("offerte").scrollIntoView({ behavior: "instant" });
}

// De offerte zoals ze op papier staat, voor de klant en de freelancer
function blad(k) {
  const t = totalen(k);
  const verval = new Date(`${k.datum}T12:00`);
  verval.setDate(verval.getDate() + 30);
  const rij = (wat, detail, bedrag) => el("tr", "", el("th", "", wat, detail ? el("span", "", detail) : ""), el("td", "", euro(bedrag)));
  const kop = (klasse, wat, bedrag) => { const r = rij(wat, "", bedrag); r.className = klasse; return r; };
  const regels = k.regels.map((r) => rij(r.wat, `${uurTekst(r.uren)} aan ${euro(k.tarief)}`, cent(r.uren * k.tarief)));
  if (k.kosten) regels.push(rij("Verplaatsing", "", k.kosten));
  const tabel = el("table", "", el("tbody", "", ...regels), el("tfoot", "", kop("", "Totaal zonder btw", t.netto), kop("", "Btw 21%", t.btw), kop("totaal", "Te betalen", t.totaal)));
  tabel.querySelectorAll("th").forEach((th) => { th.scope = "row"; });
  return el("div", "blad",
    el("h3", "", `Offerte ${k.datum.slice(0, 4)}-${String(k.nr).padStart(3, "0")}`),
    el("p", "", `Van Juna Valcke, voor ${k.klant}`, el("br"), `${datum(k.datum)}, geldig tot ${datum(isoVan(verval))}`),
    tabel);
}

// Kant van de klant
function tekenKeuzes() {
  const groep = (id, opties, gekozen, kies) => {
    const i = [...$(id).children].indexOf(document.activeElement);
    $(id).replaceChildren(...opties.map((o) => {
      const k = knop("", o, () => { kies(o); tekenKeuzes(); });
      k.setAttribute("aria-pressed", o === gekozen);
      return k;
    }));
    if (i >= 0) $(id).children[i].focus();
  };
  groep("types", Object.keys(TYPES), type, (o) => { type = o; $("type-fout").textContent = ""; });
  groep("duren", Object.keys(DUREN), duur, (o) => { duur = o; });
}
function tekenAntwoord() {
  const k = mijn();
  $("aanvraag").hidden = !!k;
  $("antwoord").hidden = !k;
  if (!k) { $("vraag-titel").textContent = "Wat mag ik fotograferen?"; return; }
  const opnieuw = knop("small", "Doe een nieuwe aanvraag", () => {
    k.mijn = false;
    k.gezien = true;
    bewaar();
    teken();
    $("vraag-titel").focus();
  });
  const beslis = (status) => () => {
    k.status = status;
    k.gezien = false;
    bewaar();
    teken();
    $("vraag-titel").focus({ preventScroll: true });
    $("offerte").scrollIntoView();
  };
  const print = knop("small", "Druk af of bewaar als pdf", () => window.print());
  const scherm = {
    nieuw: () => ["Je aanvraag is verstuurd",
      el("p", "lead", "Juna stuurt je een offerte. Je kan ze hier bekijken en goedkeuren."),
      el("p", "", "Ben je benieuwd hoe dat gaat? Wissel van kant en maak zelf de offerte."),
      el("div", "actions", knop("button", "Bekijk wat Juna ziet", naarZelf), knop("small", "Trek je aanvraag in", () => {
        data.klussen = data.klussen.filter((x) => x !== k);
        bewaar();
        teken();
        $("vraag-titel").focus();
      }))],
    verstuurd: () => ["Je offerte is klaar", blad(k),
      el("div", "actions", knop("button", "Keur de offerte goed", beslis("goed")), knop("small", "Niet akkoord", beslis("nee")), print)],
    goed: () => ["Dat is afgesproken",
      el("p", "lead", "Je keurde de offerte goed. Juna belt je om een dag te kiezen."), blad(k),
      el("div", "actions", knop("button", "Bekijk wat Juna ziet", naarZelf), print, opnieuw)],
    nee: () => ["Je keurde de offerte niet goed",
      el("p", "lead", "Juna weet het. Je hoeft verder niets te doen."),
      el("div", "actions", knop("button", "Bekijk wat Juna ziet", naarZelf), opnieuw)],
  }[k.status]();
  $("vraag-titel").textContent = scherm[0];
  $("antwoord").replaceChildren(...scherm.slice(1));
}

// Kant van de freelancer
const STATUS = { nieuw: "Nieuw", verstuurd: "Wacht op antwoord", goed: "Goedgekeurd", nee: "Niet akkoord" };
const VOLGORDE = ["nieuw", "verstuurd", "goed", "nee"];
function maakOntwerp(k) {
  const uren = DUREN[k.duur];
  return { tarief: "75", kosten: "35", regels: [{ wat: TYPES[k.type], uren: String(uren) }, { wat: "Selecteren en nabewerken", uren: getal(uren * 0.75) }] };
}
function editor(k) {
  k.ontwerp ??= maakOntwerp(k);
  const o = k.ontwerp;
  const uit = el("dl", "som");
  uit.setAttribute("aria-live", "polite");
  const fout = el("p", "error");
  fout.setAttribute("role", "alert");
  const gelezen = () => ({ tarief: lees(o.tarief), kosten: o.kosten.trim() ? lees(o.kosten) : 0, regels: o.regels.map((r) => ({ wat: r.wat.trim(), uren: leesUren(r.uren) })) });
  function reken() {
    const g = gelezen();
    const t = totalen({ tarief: g.tarief ?? 0, kosten: g.kosten ?? 0, regels: g.regels.map((r) => ({ uren: r.uren ?? 0 })) });
    uit.replaceChildren(...[["Zonder btw", t.netto], ["Btw 21%", t.btw], ["Je klant betaalt", t.totaal]].map(([a, b]) => el("div", "", el("dt", "", a), el("dd", "", euro(b)))));
  }
  function veld(object, sleutel, label, cijfer) {
    const i = el("input");
    i.value = object[sleutel];
    i.autocomplete = "off";
    i.maxLength = cijfer ? 7 : 70;
    if (cijfer) i.inputMode = "decimal";
    if (label) i.setAttribute("aria-label", label);
    i.addEventListener("input", () => { object[sleutel] = i.value; i.removeAttribute("aria-invalid"); fout.textContent = ""; bewaar(); reken(); });
    return i;
  }
  const lijst = el("ul", "regels");
  function tekenRegels(focus) {
    lijst.replaceChildren(...o.regels.map((r, i) => el("li", "", veld(r, "wat", `Regel ${i + 1}, wat je doet`), el("span", "aantal", veld(r, "uren", `Regel ${i + 1}, aantal uren`, true), "uur"),
      o.regels.length > 1 ? knop("link", "Verwijder", () => { o.regels.splice(i, 1); bewaar(); tekenRegels(Math.max(0, i - 1)); reken(); }, `Verwijder regel ${i + 1}`) : "")));
    if (focus !== undefined) lijst.children[focus].querySelector("input").focus();
  }
  tekenRegels();
  reken();
  const tarief = veld(o, "tarief", "", true);
  const kosten = veld(o, "kosten", "", true);
  const vorm = el("form", "editor", el("h4", "", "Wat reken je aan?"), lijst,
    knop("link", "Voeg een regel toe", () => { o.regels.push({ wat: "", uren: "" }); bewaar(); tekenRegels(o.regels.length - 1); }),
    el("div", "velden", el("label", "", "Uurtarief in euro", tarief), el("label", "", "Verplaatsing in euro", kosten)),
    uit, fout);
  const stuur = el("button", "button", "Verstuur de offerte");
  vorm.append(stuur);
  vorm.noValidate = true;
  vorm.addEventListener("submit", (e) => {
    e.preventDefault();
    const g = gelezen();
    const mis = (i, tekst) => { fout.textContent = tekst; i.setAttribute("aria-invalid", true); i.focus(); };
    for (const [i, r] of g.regels.entries()) {
      const velden = lijst.children[i].querySelectorAll("input");
      if (!r.wat) return mis(velden[0], "Vul in wat je doet, of verwijder de regel.");
      if (r.uren === null) return mis(velden[1], "Vul een aantal uren in, zoals 3,5.");
    }
    if (!g.tarief) return mis(tarief, "Vul je uurtarief in, zoals 75.");
    if (g.kosten === null) return mis(kosten, "Vul een bedrag in, zoals 35, of laat dit leeg.");
    delete k.ontwerp;
    Object.assign(k, g, { status: "verstuurd", nr: data.volgend++, datum: VANDAAG, gezien: false });
    open = null;
    bewaar();
    teken();
    $("melding").replaceChildren(`De offerte voor ${k.klant} is verstuurd.`);
    if (k.mijn) $("melding").append(" ", knop("link", "Bekijk ze als klant", naarKlant));
    ($("melding").querySelector("button") ?? $("klussen").querySelector("button"))?.focus({ preventScroll: true });
    $("groet").scrollIntoView({ block: "center" });
  });
  return vorm;
}
function tekenKlussen() {
  const nieuw = data.klussen.filter((k) => k.status === "nieuw").length;
  $("groet").textContent = nieuw ? `${nieuw} nieuwe ${nieuw === 1 ? "aanvraag" : "aanvragen"}` : "Alles is beantwoord";
  const lijst = [...data.klussen].sort((a, b) => VOLGORDE.indexOf(a.status) - VOLGORDE.indexOf(b.status) || b.id - a.id);
  $("klussen").replaceChildren(...lijst.map((k) => {
    const isOpen = open === k.id;
    const wie = el("div", "wie", el("h3", "", k.klant), el("p", "", k.status === "nieuw" ? `${k.type}, ${k.duur.toLowerCase()}` : k.type));
    if (k.status === "nieuw" && k.uitleg) wie.append(el("p", "citaat", k.uitleg));
    if (k.status === "nieuw") wie.append(el("p", "", k.mail));
    const bedrag = el("p", "bedrag", k.nr ? euro(totalen(k).totaal) : "");
    const naam = k.status === "nieuw" ? "Maak de offerte" : "Bekijk de offerte";
    const b = knop(k.status === "nieuw" && !isOpen ? "button" : "small", isOpen ? "Sluit" : naam, () => {
      open = isOpen ? null : k.id;
      $("melding").replaceChildren();
      tekenKlussen();
      $("klussen").querySelector(`[data-id="${k.id}"]`).focus();
    }, `${isOpen ? "Sluit de offerte" : naam} voor ${k.klant}`);
    b.dataset.id = k.id;
    b.setAttribute("aria-expanded", isOpen);
    const li = el("li", `klus is-${k.status}`, el("span", "status", STATUS[k.status]), wie, bedrag, b);
    if (isOpen) li.append(el("div", "uitklap", k.status === "nieuw" ? editor(k) : blad(k)));
    return li;
  }));
}
const openUren = new Set(); // klussen waarvan de lijst met uren openstaat
function tekenUren() {
  const goed = data.klussen.filter((k) => k.status === "goed").sort((a, b) => b.id - a.id);
  const grens = plusDagen(-6);
  const week = som(goed.flatMap((k) => k.uren).filter((u) => u.dag >= grens));
  $("uren-week").textContent = `De laatste zeven dagen werkte je ${uurTekst(week)}.`;
  $("lopend").replaceChildren(...goed.map((k) => {
    const max = som(k.regels);
    const nu = som(k.uren);
    const over = cent(max - nu);
    const balk = el("div", over < 0 ? "balk te-veel" : "balk", el("span"));
    balk.firstChild.style.width = `${Math.min(100, (nu / max) * 100)}%`;
    balk.setAttribute("aria-hidden", "true");
    const stand = over < 0 ? `${uurTekst(-over)} meer dan in je offerte` : over ? `Nog ${uurTekst(over)} over` : "Alle uren uit je offerte zijn op";
    const blok = el("article", "loopt", el("h3", "", k.klant), el("p", "teller", `${getal(nu)} van ${uurTekst(max)}`), balk, el("p", over < 0 ? "stand te-veel" : "stand", stand));
    if (k.uren.length) {
      const details = el("details", "", el("summary", "", "Bekijk je uren"), el("ul", "", ...[...k.uren].sort((a, b) => b.dag.localeCompare(a.dag)).map((u) =>
        el("li", "", el("span", "", datum(u.dag, { weekday: "short", day: "numeric", month: "short" })), el("span", "", u.wat || "Zonder uitleg"), el("strong", "", uurTekst(u.uren)),
          knop("link", "Verwijder", () => {
            const i = k.uren.indexOf(u);
            k.uren.splice(i, 1);
            bewaar();
            tekenUren();
            meldUren(`${uurTekst(u.uren)} voor ${k.klant} verwijderd.`, "Zet terug", () => k.uren.splice(i, 0, u));
          }, `Verwijder ${uurTekst(u.uren)} op ${datum(u.dag)} voor ${k.klant}`)))));
      details.open = openUren.has(k.id);
      details.addEventListener("toggle", () => openUren[details.open ? "add" : "delete"](k.id));
      blok.append(details);
    }
    return blok;
  }));
  const gekozen = $("u-klus").value;
  $("u-klus").replaceChildren(...goed.map((k) => { const o = el("option", "", k.klant); o.value = k.id; return o; }));
  if (goed.some((k) => String(k.id) === gekozen)) $("u-klus").value = gekozen;
}
function meldUren(tekst, actie, doe) {
  const b = knop("link", actie, () => {
    doe();
    bewaar();
    tekenUren();
    $("uren-melding").replaceChildren("Dat is teruggezet.");
    $("u-uren").focus();
  });
  $("uren-melding").replaceChildren(tekst, " ", b);
  if (document.activeElement === document.body) b.focus();
}

function teken() {
  const k = mijn();
  const alsKlant = actief() === $("t-klant");
  // Een offerte is nieuws voor de klant, een aanvraag of een antwoord is nieuws voor de freelancer
  const voorKlant = k?.status === "verstuurd";
  if (k && !k.gezien && voorKlant === alsKlant) { k.gezien = true; bewaar(); }
  $("badge-klant").hidden = !(k && !k.gezien && voorKlant);
  $("badge-zelf").hidden = !(k && !k.gezien && !voorKlant);
  tekenKeuzes();
  tekenAntwoord();
  tekenKlussen();
  tekenUren();
}

// Formulieren
function controleer(id, fout) {
  $(`${id}-fout`).textContent = fout;
  $(id).setAttribute("aria-invalid", !!fout);
  return !fout;
}
$("aanvraag").addEventListener("submit", (e) => {
  e.preventDefault();
  const klant = $("naam").value.trim();
  const mail = $("mail").value.trim();
  $("type-fout").textContent = type ? "" : "Kies wat ik mag fotograferen.";
  const naamOk = controleer("naam", klant ? "" : "Vul je naam of de naam van je zaak in.");
  const mailOk = controleer("mail", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? "" : "Vul een e-mailadres in, zoals naam@zaak.be.");
  if (!type) return $("types").firstChild.focus();
  if (!naamOk) return $("naam").focus();
  if (!mailOk) return $("mail").focus();
  const id = Math.max(...data.klussen.map((k) => k.id)) + 1;
  data.klussen.push({ id, klant, mail, type, duur, uitleg: $("uitleg").value.trim(), status: "nieuw", uren: [], mijn: true });
  open = id;
  type = "";
  duur = "Een halve dag";
  $("aanvraag").reset();
  bewaar();
  teken();
  $("vraag-titel").focus({ preventScroll: true });
  $("offerte").scrollIntoView();
});
$("noteer").addEventListener("submit", (e) => {
  e.preventDefault();
  const uren = leesUren($("u-uren").value);
  const dag = $("u-dag").value;
  const dagOk = controleer("u-dag", !dag ? "Kies een dag." : dag > VANDAAG ? "Kies vandaag of een dag die voorbij is." : "");
  const urenOk = controleer("u-uren", uren && uren <= 24 ? "" : "Vul je uren in, zoals 2,5.");
  if (!dagOk) return $("u-dag").focus();
  if (!urenOk) return $("u-uren").focus();
  const k = data.klussen.find((x) => String(x.id) === $("u-klus").value);
  const u = { dag, uren, wat: $("u-wat").value.trim() };
  k.uren.push(u);
  $("u-uren").value = $("u-wat").value = "";
  bewaar();
  tekenUren();
  meldUren(`${uurTekst(uren)} genoteerd voor ${k.klant}.`, "Maak ongedaan", () => k.uren.splice(k.uren.indexOf(u), 1));
});
$("u-dag").value = $("u-dag").max = VANDAAG;
$("reset").addEventListener("click", () => {
  data = begin();
  type = "";
  duur = "Een halve dag";
  open = null;
  openUren.clear();
  $("aanvraag").reset();
  $("noteer").reset();
  $("u-dag").value = VANDAAG;
  $("melding").replaceChildren();
  $("uren-melding").replaceChildren();
  document.querySelectorAll(".error").forEach((f) => { f.textContent = ""; });
  document.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));
  bewaar();
  toon($("t-klant"));
});

teken();
