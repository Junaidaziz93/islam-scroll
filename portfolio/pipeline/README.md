# Junaid Aziz, portfolio

One commit, followed through a CI/CD pipeline: push, build, a failing API test, the root cause, DEV, QA and UAT, regression, parallel browser runs and deploy. The commit is a ball on a track. Scrolling rolls it along, behind see-through panels, and each stage carries a job from the career.

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Edit it

- `js/content.js`: story chapters, jobs and skills
- `index.html`: credentials and contact links
- `style.css`: type, colour and layout
- `js/models.js`: the track, ball, gates, board and code card
- `js/story.js`: what happens at each scroll position. `GO` says where the ball is, `SHOTS` where the camera is; both are tables that a smooth curve runs through.

## Test it

    npm i -D @playwright/test && npx playwright test

Built with three.js (MIT). Fonts: Hanken Grotesk and JetBrains Mono (OFL).
