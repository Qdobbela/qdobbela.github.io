# Werkregels

Deze repository bevat QD SOFTWARE in `qd-software/` en daarnaast losse apps in de andere mappen. De regels hieronder gaan over QD SOFTWARE. Raak de andere mappen alleen aan als daar uitdrukkelijk om gevraagd wordt.

De repository is openbaar: zet hier geen klantgegevens, privégegevens of geheimen in.

## Samenwerken

- Antwoord kort: wat er veranderd is, wat Quinten moet doen, en hoogstens een vraag.
- Lees, toon of vraag nooit wachtwoorden, sleutels of `.env`-waarden.
- Commit en push alleen als Quinten dat vraagt. Een push naar `main` zet de site meteen online via GitHub Pages.

## Inhoud

- Doelgroep: makelaars, restaurants, freelancers, logistiek en industrie. Geen verenigingen of scholen.
- Geen prijs, uurtarief of "vanaf" voor de diensten van QD SOFTWARE. Een klein budget is wel welkom, en dat mag je voelen.
- Geen verzonnen getuigenissen, klanten of cijfers. De voorbeelden gebruiken verzonnen gegevens en zeggen dat ook.
- Belgisch Nederlands, je-vorm, korte zinnen. Gsm, niet mobiel. Geen middelpunten, emoji's, uitroeptekens of pijltjes in knoppen.

## Ontwerp

- Weinig elementen, grote beelden en letters, veel ruimte. Inhoud mag onder de vouw doorlopen.
- Geen labeltjes boven titels, genummerde stappen of rijen identieke kaartjes.
- Geen typische AI-lettertypes zoals Inter, DM Sans, Space Grotesk of Poppins. Lettertypes staan in `qd-software/fonts/`, met hun licentie.
- Alleen echte foto's met een licentie voor commercieel gebruik. Noteer ze in `credits.json` naast de foto.
- "Zoals site X" gaat over het idee. Kopieer geen logo, tekeningen of teksten.
- Huisstijl van QD SOFTWARE: geel #FFC72C, aubergine #32123F, lila #E9DDF2, wit, grijspaars #65506F, Mona Sans, hoekige vlakken zonder schaduw of verloop. Voorbeelden voor klanten krijgen een eigen stijl.

## Techniek

- Gewone HTML, CSS en JavaScript, zonder buildstap.
- `qd-software/voorbeeld-makelaar/`, `voorbeeld-restaurant/` en `voorbeeld-freelancer/` hebben elk meerdere stijlen: `style.css` is de basis, `stijl-<naam>.css` komt erbovenop en `stijlen.js` wisselt via `?stijl=<naam>`.
- Verhoog het getal in `?v=` als je een bestaand CSS- of JS-bestand wijzigt.
- Bekijk elke wijziging in een browser op 1280 en 390 px breed, in elke stijl. Controleer ook afgesneden tekst, contrast (WCAG AA), toetsenbordgebruik en fouten in de console.

## Coach

De agent `freelance-coach` bekijkt de site met de ogen van een klant en schrijft een kritisch verslag. Hij past zelf niets aan.
