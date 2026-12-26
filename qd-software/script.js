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

// Frituur
const friet = [];
const telFriet = () => { $("friet-totaal").textContent = euro.format(friet.reduce((s, r) => s + r.aantal * r.prijs, 0)); };
[["Kleine friet", 3.2, 1], ["Grote friet", 4, 0], ["Stoofvleessaus", 2.8, 1], ["Bicky", 4.5, 0]]
  .forEach(([n, p, a]) => friet.push(rij($("friet-lijst"), n, p, a, telFriet)));
telFriet();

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

// Groepjes
function verdeel() {
  const namen = $("klas-namen").value.split(/[,\n]/).map((n) => n.trim()).filter(Boolean);
  for (let i = namen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [namen[i], namen[j]] = [namen[j], namen[i]];
  }
  const uit = $("klas-uit");
  uit.replaceChildren();
  if (!namen.length) { uit.textContent = "Vul eerst een paar namen in."; return; }
  const aantal = Math.ceil(namen.length / Number($("klas-grootte").value));
  const groepen = Array.from({ length: aantal }, () => []);
  namen.forEach((n, i) => groepen[i % aantal].push(n));
  groepen.forEach((g) => {
    const p = document.createElement("p");
    p.textContent = g.join(", ");
    uit.append(p);
  });
}
$("klas-knop").addEventListener("click", verdeel);
verdeel();

// Quiz
const quiz = [];
const telQuiz = () => { $("quiz-kop").textContent = kop(quiz, "Nog niemand"); };
[["De Slimste Mussen", 7], ["Tafel 4", 5], ["Geen Idee", 6]]
  .forEach(([n, a]) => quiz.push(rij($("quiz-lijst"), n, 0, a, telQuiz)));
telQuiz();

// Contact: opent het mailprogramma, er gaat niets naar een server
const adres = "quinten.dobbelaere@gmail.com";
$("vraag").addEventListener("submit", (e) => {
  e.preventDefault();
  const idee = $("idee").value.trim();
  const naam = $("naam").value.trim();
  $("idee-fout").textContent = idee ? "" : "Schrijf in een paar woorden wat je zoekt.";
  $("idee").setAttribute("aria-invalid", !idee);
  if (!idee) { $("idee").focus(); return; }
  const onderwerp = naam ? `Gratis demo voor ${naam}` : "Vraag voor een gratis demo";
  const tekst = `Dag Quinten,\n\n${idee}\n\n${naam}`.trim();
  location.href = `mailto:${adres}?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(tekst.replace(/\n/g, "\r\n"))}`;
});
$("kopieer").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(adres);
    $("kopieer-status").textContent = "Gekopieerd.";
  } catch {
    $("kopieer-status").textContent = "Kopiëren lukt niet, selecteer het adres hierboven.";
  }
});
