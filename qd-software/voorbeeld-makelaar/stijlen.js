// Dezelfde demo in drie stijlen. Landelijk is style.css zelf, de andere komen erbovenop.
(() => {
  const EXTRA = ["modern", "klassiek"];
  const links = {};
  const gevraagd = new URLSearchParams(location.search).get("stijl");
  let nu = EXTRA.includes(gevraagd) ? gevraagd : "landelijk";
  function laad(naam) {
    const klaar = new Promise((ok) => {
      if (!EXTRA.includes(naam) || links[naam]) return ok();
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `stijl-${naam}.css?v=1`;
      link.setAttribute("blocking", "render");
      link.onload = link.onerror = ok;
      document.head.append(link);
      links[naam] = link;
    });
    return klaar.then(() => {
      for (const [k, link] of Object.entries(links)) link.media = k === naam ? "all" : "not all";
    });
  }
  laad(nu);
  addEventListener("DOMContentLoaded", () => {
    const knoppen = [...document.querySelectorAll("[data-stijl]")];
    const balk = document.querySelector(".bar");
    const markeer = () => knoppen.forEach((k) => k.setAttribute("aria-pressed", k.dataset.stijl === nu));
    markeer();
    knoppen.forEach((k) => k.addEventListener("click", async () => {
      // Blijf bij hetzelfde blok, want elke stijl heeft andere hoogtes
      const blokken = [...document.querySelectorAll("section")].filter((b) => b.offsetParent);
      const blok = blokken.findLast((b) => b.getBoundingClientRect().top <= innerHeight / 3) ?? blokken[0];
      const bovenaan = scrollY < 120;
      nu = k.dataset.stijl;
      await laad(nu);
      if (nu !== k.dataset.stijl) return;
      markeer();
      history.replaceState(null, "", nu === "landelijk" ? location.pathname : `?stijl=${nu}`);
      const plaats = () => scrollTo({ top: bovenaan ? 0 : blok.getBoundingClientRect().top + scrollY - balk.offsetHeight, behavior: "instant" });
      plaats();
      // Het nieuwe lettertype verandert de hoogtes nog eens
      await document.fonts.ready;
      plaats();
    }));
  });
})();
