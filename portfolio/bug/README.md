# Junaid Aziz, portfolio

A career in testing, told by a bug. It is born from a wrong plus sign and runs for the production door. At each stop a kind of testing closes its way: requirements, a searchlight, a lens on its footprints, DEV, QA and UAT gates, regression stamps, five browser doors and a hundred testers. A tester in a blue hoodie is standing in the last door, crouches and puts a glass over it. The panels scroll with the page and the story runs behind them. A red alarm builds on the way and stops the moment the bug is caught. The bug is invented; the jobs and numbers come from the CV.

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Edit it

- `js/content.js`: panels, jobs and skills
- `index.html`: credentials and contact links
- `style.css`: type, colour and layout
- `js/models.js`: the bug, the road (`WAY`) and everything on it
- `js/avatar.js`, `avatar/`: the 3D tester, with its skeleton and poses: shape and bones in `avatar.bin`, pictures of skin, hair and clothes in the `.webp` files. It is a stock figure put together from several library models, not a likeness of anyone on this page.
- `js/sound.js`: footsteps, gates, alarm and the calm after it, all made in the browser. Silent until the visitor turns it on. `CUES` in `js/story.js` says when each noise plays, `alarm` how loud the alarm is.
- `js/story.js`: what happens at each scroll position. `GO` says where the bug is, `SHOTS` where the camera is; both are tables that a smooth curve runs through.

## Test it

    npm i -D @playwright/test && npx playwright test

Built with three.js (MIT). The figure is adapted from the Microsoft Rocketbox avatars (MIT, copyright Microsoft, see `avatar/LICENSE`). Fonts: Hanken Grotesk and JetBrains Mono (OFL).
