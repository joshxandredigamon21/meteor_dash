# Meteor Dash — mobile browser game

Isang beginner-friendly, single-player arcade game na gawa sa **HTML, CSS at vanilla JavaScript**. Gumagana ito sa mobile browser at desktop browser, at puwedeng i-install sa Home Screen bilang Progressive Web App (PWA) kapag naka-host sa HTTPS.

## Mga feature

- Portrait/mobile-first layout
- Touch buttons, swipe controls, at keyboard controls
- Iwasan ang meteors; kolektahin ang stars para sa +15 points
- Tatlong buhay at paunti-unting bumibilis na gameplay
- Best score na sine-save sa browser gamit ang `localStorage`
- PWA manifest at service worker para may basic offline support pagkatapos ma-load online
- Walang framework, package installation, o paid asset na kailangan

## File structure

```text
meteor-dash/
├── index.html
├── styles.css
├── game.js
├── manifest.webmanifest
├── sw.js
├── README.md
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

## Patakbuhin sa computer

**Pinakamadali:** buksan ang folder sa VS Code at gamitin ang extension na Live Server, pagkatapos piliin ang “Open with Live Server”.

O kung may Python 3:

```bash
python -m http.server 8000
```

Sa Windows, puwede ring:

```powershell
py -m http.server 8000
```

Buksan ang `http://localhost:8000` sa browser. Huwag i-double-click ang `index.html` kung gusto mong subukan ang PWA offline feature, dahil kailangan ng service worker ang localhost o HTTPS.

## I-publish nang libre gamit ang GitHub Pages

1. Mag-sign in sa GitHub at gumawa ng **bagong repository** na pangalan, halimbawa `meteor-dash`.
2. I-extract ang ZIP at i-upload ang **mga file sa loob ng `meteor-dash` folder** sa root ng repository. Dapat nasa root ang `index.html`, hindi nakatago sa isa pang subfolder.
3. Sa repository, buksan ang **Settings → Pages**.
4. Sa “Build and deployment”, piliin ang **Deploy from a branch**.
5. Piliin ang branch na `main` at folder na `/(root)`, pagkatapos pindutin ang **Save**.
6. Kapag na-publish na, buksan ang URL na karaniwang ganito: `https://YOUR-USERNAME.github.io/meteor-dash/`.
7. Buksan ang URL sa cellphone. Dahil HTTPS ito, puwedeng gumana ang install prompt at service worker.

> Kung ibang pangalan ang repository, gamitin ang pangalan nito sa URL. Kung hindi makita agad ang site, tingnan ang Pages status sa Settings → Pages at tiyaking nasa root ang `index.html`.

## Idagdag sa Home Screen

- **Android / Chrome:** buksan ang published HTTPS link, tap ang menu na `⋮`, at piliin ang “Install app” o “Add to Home screen” kung available.
- **iPhone / Safari:** buksan ang link, tap ang Share button, at piliin ang “Add to Home Screen”.

Maaaring mag-iba ang eksaktong menu depende sa browser at device.

## Controls

- Mobile: tap ang `←` at `→`, o swipe pakaliwa/pakanan sa game area.
- Computer: `←` / `→` o `A` / `D`.
- Pause / resume: pindutin ang `Ⅱ` o gamitin ang spacebar.

## Mahahalagang limitasyon ng prototype

Ito ay **single-player** game. Ang “online” dito ay ibig sabihin naka-host ang game at puwedeng buksan sa internet; hindi pa ito real-time multiplayer at wala pang accounts, leaderboard server, o cloud saves. Ang best score ay naka-save sa browser/device lamang. Puwedeng idagdag ang multiplayer, database, at online leaderboard sa susunod na bersyon.
