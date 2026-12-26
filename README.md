# Director's viewfinder

A phone viewfinder for film sets. Pick a cinema camera, sensor mode and lens, and see the matching frame through the phone's rear camera.

- Runs in the browser with no build step, accounts, analytics or server. Stills and notes stay on the phone.
- On iPhone, open the page in Safari and choose Share, then Add to Home Screen. It then runs without browser bars and works offline.
- Sensor and lens data is in `data.js`. A trailing `1` on a sensor mode, or `u:1` on a lens set, marks data that is not fully confirmed.
- After changing any file, raise `V` in `sw.js` so installed copies update.

Bundled: [jsPDF](https://github.com/parallax/jsPDF) (MIT) and [Figtree](https://github.com/erikdkennedy/figtree) (SIL OFL, see `figtree-LICENSE.txt`).
