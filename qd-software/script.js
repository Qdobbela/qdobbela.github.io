const $ = (id) => document.getElementById(id);

// Tabs in de hero, ook met de pijltjestoetsen
const tabs = [...document.querySelectorAll("[role=tab]")];
function kies(tab) {
  for (const t of tabs) {
    const aan = t === tab;
    t.setAttribute("aria-selected", aan);
    t.tabIndex = aan ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !aan;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => kies(tab));
  tab.addEventListener("keydown", (e) => {
    const stap = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!stap) return;
    e.preventDefault();
    const volgende = tabs[(i + stap + tabs.length) % tabs.length];
    kies(volgende);
    volgende.focus();
  });
});

// Rij met min, aantal en plus
function rij(lijst, naam, start, bijWijziging) {
  const li = document.createElement("li");
  let aantal = start;
  const maak = (tag, klasse, tekst) => {
    const el = document.createElement(tag);
    el.className = klasse;
    el.textContent = tekst;
    return el;
  };
  const min = maak("button", "step", "−");
  const plus = maak("button", "step", "+");
  min.type = plus.type = "button";
  min.setAttribute("aria-label", `${naam}: een minder`);
  plus.setAttribute("aria-label", `${naam}: een meer`);
  const teller = maak("span", "count", aantal);
  const zet = (n) => {
    aantal = Math.max(0, n);
    teller.textContent = aantal;
    min.disabled = aantal === 0;
    bijWijziging();
  };
  min.addEventListener("click", () => zet(aantal - 1));
  plus.addEventListener("click", () => zet(aantal + 1));
  min.disabled = aantal === 0;
  li.append(maak("span", "name", naam));
  li.append(min, teller, plus);
  lijst.append(li);
  return { get aantal() { return aantal; }, plus };
}

// Restaurant
const PLAATSEN = 40;
const uren = [];
const telGasten = () => {
  const n = uren.reduce((som, r) => som + r.aantal, 0);
  $("resto-gasten").textContent = n === 1 ? "1 gast" : `${n} gasten`;
  $("resto-vrij").textContent = n === PLAATSEN ? "Volzet" : `Nog ${PLAATSEN - n} vrij`;
  uren.forEach((r) => { r.plus.disabled = n >= PLAATSEN; });
};
[["18.00 uur", 8], ["19.00 uur", 16], ["20.30 uur", 11]]
  .forEach(([uur, n]) => uren.push(rij($("resto-lijst"), uur, n, telGasten)));
telGasten();

// Immokantoor
const attesten = [["EPC", true], ["Elektrische keuring", false], ["Bodemattest", true], ["Asbestattest", false]].map(([naam, binnen]) => {
  const li = document.createElement("li");
  const label = document.createElement("label");
  const vak = document.createElement("input");
  vak.type = "checkbox";
  vak.checked = binnen;
  vak.addEventListener("change", telAttesten);
  label.append(vak, naam);
  li.append(label);
  $("immo-lijst").append(li);
  return vak;
});
function telAttesten() {
  const open = attesten.filter((v) => !v.checked).length;
  $("immo-open").textContent = open === 0 ? "Niets, alles is er" : open;
}
telAttesten();

// Magazijn: onder het minimum moet je bijbestellen, op nul vul je aan
const artikels = [["Europalletten", 12, 9], ["Rekfolie", 8, 4], ["Dozen", 10, 5]].map(([naam, vol, aantal]) => {
  const knop = document.createElement("button");
  knop.type = "button";
  knop.className = "runner";
  const label = document.createElement("span");
  label.textContent = naam;
  const teller = document.createElement("span");
  knop.append(label, teller);
  $("stock-lijst").append(knop);
  const artikel = { naam, vol, aantal, knop, teller };
  knop.addEventListener("click", () => {
    artikel.aantal = artikel.aantal === 0 ? vol : artikel.aantal - 1;
    toonStock();
  });
  return artikel;
});
function toonStock() {
  artikels.forEach((a) => {
    a.teller.textContent = a.aantal === 0 ? "Op, tik om aan te vullen" : a.aantal;
    a.knop.style.setProperty("--deel", `${(a.aantal / a.vol) * 100}%`);
  });
  const laag = artikels.filter((a) => a.aantal <= 3);
  $("stock-bestel").textContent = laag.length === 0 ? "Niets" : laag.length === 1 ? laag[0].naam : `${laag.length} artikels`;
}
toonStock();

// Contact: opent het mailprogramma, er gaat niets naar een server
const adres = "quinten.dobbelaere@gmail.com";
let bericht = "";
$("vraag").addEventListener("submit", (e) => {
  e.preventDefault();
  const idee = $("idee").value.trim();
  const naam = $("naam").value.trim();
  $("idee-fout").textContent = idee ? "" : "Schrijf in een paar woorden wat je zoekt.";
  $("idee").setAttribute("aria-invalid", !idee);
  if (!idee) { $("idee").focus(); return; }
  const onderwerp = naam ? `Gratis demo voor ${naam}` : "Vraag voor een gratis demo";
  bericht = `Dag Quinten,\n\n${idee}\n\n${naam}`.trim();
  $("vangnet").hidden = false;
  location.href = `mailto:${adres}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(bericht.replace(/\n/g, "\r\n"))}`;
});
async function kopieer(tekst, status) {
  try {
    await navigator.clipboard.writeText(tekst);
    $(status).textContent = "Gekopieerd.";
  } catch {
    $(status).textContent = "Kopiëren lukt niet. Selecteer de tekst zelf.";
  }
}
$("kopieer").addEventListener("click", () => kopieer(adres, "kopieer-status"));
$("kopieer-bericht").addEventListener("click", () => kopieer(bericht, "bericht-status"));

// Vaste knop op gsm: na de hero, niet bij het contactformulier of de footer
const uit = new Set();
const kijker = new IntersectionObserver((items) => {
  items.forEach((item) => uit[item.isIntersecting ? "add" : "delete"](item.target));
  $("vast").hidden = uit.size > 0;
});
[document.querySelector(".top"), $("over"), $("contact"), document.querySelector("footer")].forEach((el) => kijker.observe(el));
