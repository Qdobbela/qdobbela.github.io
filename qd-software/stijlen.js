// Stijlen vergelijken: alleen zichtbaar via ?stijl=1, 2 of 3
(() => {
  const NAMEN = { 1: "Huidig", 2: "Strak", 3: "Persoonlijk" };
  const KLEUR = { 1: "#ffc72c", 2: "#ffffff", 3: "#c9e4fb" };
  let nu = new URLSearchParams(location.search).get("stijl");
  if (!NAMEN[nu]) return;
  const links = {};
  function laad(nr) {
    const klaar = new Promise((ok) => {
      if (nr === "1" || links[nr]) return ok();
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `stijl-${nr}.css?v=1`;
      link.setAttribute("blocking", "render");
      link.onload = link.onerror = ok;
      document.head.append(link);
      links[nr] = link;
    });
    return klaar.then(() => {
      for (const [k, link] of Object.entries(links)) link.media = k === nr ? "all" : "not all";
      document.querySelector("meta[name=theme-color]").content = KLEUR[nr];
    });
  }
  laad(nu);
  addEventListener("DOMContentLoaded", () => {
    const balk = document.createElement("div");
    balk.className = "stijlbalk";
    balk.setAttribute("role", "group");
    balk.setAttribute("aria-label", "Kies een stijl");
    const knoppen = Object.keys(NAMEN).map((nr) => {
      const k = document.createElement("button");
      k.type = "button";
      k.textContent = NAMEN[nr];
      k.setAttribute("aria-pressed", nr === nu);
      k.addEventListener("click", async () => {
        // Blijf bij hetzelfde blok, want elke stijl heeft andere hoogtes
        const blokken = [...document.querySelectorAll("section, footer")];
        const blok = blokken.findLast((b) => b.getBoundingClientRect().top <= innerHeight / 3) ?? blokken[0];
        const bovenaan = scrollY < 80;
        await laad(nr);
        nu = nr;
        knoppen.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1) === nr));
        history.replaceState(null, "", `?stijl=${nr}${location.hash}`);
        const plaats = () => scrollTo({ top: bovenaan ? 0 : blok.getBoundingClientRect().top + scrollY - balk.offsetHeight, behavior: "instant" });
        plaats();
        // Het nieuwe lettertype verandert de hoogtes nog eens
        await document.fonts.ready;
        plaats();
      });
      return k;
    });
    balk.append(...knoppen);
    const css = document.createElement("style");
    css.textContent = `.stijlbalk{position:sticky;top:0;z-index:5;display:flex;justify-content:center;gap:.35rem;padding:.45rem;background:#111;font:600 1rem/1.2 system-ui,sans-serif}
.stijlbalk button{font:inherit;letter-spacing:0;background:none;color:#fff;border:0;border-radius:6px;padding:.6rem 1rem;min-height:2.75rem}
.stijlbalk button:hover{background:#333}.stijlbalk [aria-pressed=true],.stijlbalk [aria-pressed=true]:hover{background:#fff;color:#111}
.stijlbalk :focus-visible{outline:3px solid #fff;outline-offset:2px}section[id]{scroll-margin-top:3.6rem}`;
    document.head.append(css);
    document.body.prepend(balk);
  });
})();
