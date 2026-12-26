const $ = (id) => document.getElementById(id);
const euro = new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" });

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
function rij(lijst, naam, prijs, start, bijWijziging) {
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
  if (prijs) li.append(maak("span", "price", euro.format(prijs)));
  li.append(min, teller, plus);
  lijst.append(li);
  return { naam, prijs, get aantal() { return aantal; } };
}

// Eetfestijn
const eten = [];
const telEten = () => {
  const n = eten.reduce((som, r) => som + r.aantal, 0);
  $("eten-personen").textContent = n === 1 ? "1 persoon" : `${n} personen`;
  $("eten-totaal").textContent = euro.format(eten.reduce((som, r) => som + r.aantal * r.prijs, 0));
};
[["Spaghetti", 14, 2], ["Spaghetti veggie", 13, 1], ["Kinderportie", 8, 2]]
  .forEach(([n, p, a]) => eten.push(rij($("eten-lijst"), n, p, a, telEten)));
telEten();

// Lidgeld
const LIDGELD = 45;
const leden = [["Noor Claes", true], ["Yusuf Demir", false], ["Lotte Maes", true], ["Wout Peeters", false]].map(([naam, betaald]) => {
  const li = document.createElement("li");
  const label = document.createElement("label");
  const vak = document.createElement("input");
  vak.type = "checkbox";
  vak.checked = betaald;
  vak.addEventListener("change", telLeden);
  label.append(vak, naam);
  li.append(label);
  $("lid-lijst").append(li);
  return vak;
});
function telLeden() {
  $("lid-open").textContent = euro.format(leden.filter((v) => !v.checked).length * LIDGELD);
}
telLeden();

// Wie staat op kop
function kop(lijst, leeg) {
  const hoogste = Math.max(...lijst.map((p) => p.aantal));
  const eersten = lijst.filter((p) => p.aantal === hoogste);
  if (hoogste === 0) return leeg;
  return eersten.length === 1 ? eersten[0].naam : "Gelijke stand";
}

// Loopwedstrijd
const ploegen = ["De Sprinters", "Team Turbo", "Slakkengang"].map((naam) => {
  const knop = document.createElement("button");
  knop.type = "button";
  knop.className = "runner";
  const label = document.createElement("span");
  label.textContent = naam;
  const teller = document.createElement("span");
  teller.textContent = "0 rondes";
  knop.append(label, teller);
  $("loop-lijst").append(knop);
  const ploeg = { naam, aantal: 0, knop };
  knop.addEventListener("click", () => {
    ploeg.aantal++;
    teller.textContent = ploeg.aantal === 1 ? "1 ronde" : `${ploeg.aantal} rondes`;
    const max = Math.max(5, ...ploegen.map((p) => p.aantal));
    ploegen.forEach((p) => p.knop.style.setProperty("--deel", `${(p.aantal / max) * 100}%`));
    $("loop-kop").textContent = kop(ploegen, "Nog niemand");
  });
  return ploeg;
});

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
