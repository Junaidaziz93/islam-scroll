# This website shipped without testing

The portfolio of Junaid Aziz, Senior SQA Engineer. The site loads broken: its own name falls over, and a small test robot repairs it chapter by chapter as you scroll.

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000. There is no build step.

## Edit it

- `js/content.js`: story captions, jobs and tools
- `index.html`: credentials and contact links
- `style.css`: type, colour and layout
- `js/models.js`: the 3D characters and props
- `js/story.js`: what happens at each scroll position
- `js/letters.js`: the name as outlines, with a recorded physics fall

## Test it

    npm i -D @playwright/test && npx playwright test

`tests/site.spec.ts` checks the site for real. Set `SITE` to test a live copy.

Built with three.js (MIT). Fonts: Rubik and JetBrains Mono (OFL).
