/* All the words that change over time live here: the story captions, the jobs and the tools. */

/* One entry per chapter. "long" is how much scrolling it takes, in screens.
   "test" is the check being run, "bad" shows while it fails and "good" once it passes. */
const CHAPTERS = [
  { long: .8, bg: '#ff5c93', ink: 'dark',
    good: 'This website shipped without testing.',
    text: 'I’m Junaid Aziz, a senior SQA engineer. Scroll, and my tests will fix it.',
    more: '<a class="btn" id="runaway" href="#contact">Contact me</a>' },
  { long: 1.7, bg: '#2b5cf0', ink: 'light', name: 'Heading',
    test: "expect(heading).toHaveText('Junaid Aziz')",
    bad: 'The heading fell over.', good: 'Now it matches the spec.',
    text: 'I started at AJK University, turning requirements into tests. <b>25% less rework.</b>' },
  { long: 1.7, bg: '#8fd6f7', ink: 'dark', name: 'Patient records',
    test: 'expect(patient.head).toBe(patient.own)',
    bad: 'The patient records are mixed up.', good: 'Everyone has their own head back.',
    text: 'At CareCloud I tested healthcare software. <b>30% fewer recurring issues.</b>' },
  { long: 1.8, bg: '#ff9838', ink: 'dark', name: 'Environments',
    test: 'expect(truck.wheels).toBeRound()',
    bad: 'It works in DEV. Only in DEV.', good: 'It works in all three.',
    text: 'At DPL I verified every fix in <b>DEV, QA and UAT</b>, on a system for NLC.' },
  { long: 1.8, bg: '#c3b1ff', ink: 'dark', name: 'Mortgage',
    test: "expect(payment).toBe('$1,896.20')",
    bad: 'An update broke the house.', good: 'Regression put it back together.',
    text: 'At Systems Limited I automated mortgage and health software. <b>35% less production leakage.</b>' },
  { long: 1.9, bg: '#241b3f', ink: 'light', name: 'Defects',
    test: 'expect(defects).toBeLessThan(45)',
    bad: 'A hundred bugs. One of me.', good: '56 gone. So I automated.',
    text: 'At Convo I built the Playwright and TypeScript framework. <b>56% fewer defects.</b>' },
  { long: 1.7, bg: '#ff8370', ink: 'dark', name: 'Students',
    test: 'expect(bugs).toHaveCount(0)',
    bad: '44 left. I called my students.', good: 'And that was the last bug.',
    text: 'My course, SQA ZeroToHero, has trained <b>100+ testers</b> around the world.' },
  { long: 1.2, bg: '#ffd338', ink: 'dark', name: 'Contact button',
    test: 'expect(contactButton).toBeStable()',
    bad: 'One test to go.', good: 'All 7 tests passed.',
    text: 'Even the button holds still now. Yours could too.',
    more: '<a class="btn" href="#contact">Contact me</a>' }
];

const JOBS = [
  { when: 'Mar 2025 to today', who: 'Convo', role: 'Senior SQA Engineer', on: 'XTEL and Nestlé USA',
    did: 'Architected the Playwright, TypeScript and Cucumber framework, own the end-to-end test strategy, built the QA metrics dashboards and mentor the QA team. Every requirement is covered and traceable.',
    won: [['−56%', 'defects'], ['+40%', 'team productivity'], ['+90%', 'operational efficiency'], ['+30%', 'sprint velocity']] },
  { when: 'Mar 2024 to Mar 2025', who: 'Systems Limited', role: 'QA Consultant', on: 'Dubai Health Authority, Stewart LLC (At Close)',
    did: 'Developed Selenium automation in Java, engineered the test plans and scenarios, and worked with stakeholders to resolve defects faster.',
    won: [['+40%', 'regression efficiency'], ['−35%', 'production leakage'], ['+15%', 'sprint predictability']] },
  { when: 'Aug 2022 to Feb 2024', who: 'DPL', role: 'SQA Engineer', on: 'NTOS for NLC',
    did: 'Wrote test plans and cases from requirements and design specs, ran them by hand, documented defects and verified fixes across DEV, QA and UAT.', won: [] },
  { when: 'Jul 2019 to Aug 2022', who: 'CareCloud', role: 'SQA Engineer', on: 'CareCloud Portal, WebSoft Healthcare',
    did: 'Analysed defects and their root causes, kept test metrics and coverage current, and worked across teams on integration and system stability.',
    won: [['−30%', 'recurring issues'], ['+25%', 'testing efficiency']] },
  { when: 'Jun 2018 to Jul 2019', who: 'CareCloud', role: 'Software Support Engineer', on: 'WebSoft Healthcare Portal',
    did: 'Resolved production and SQL issues, tested fixes and releases, wrote release notes, and turned requirements into Angular solutions.', won: [] },
  { when: 'Jul 2017 to Jun 2018', who: 'AJK University', role: 'Business Analyst and QA', on: 'Divine Economic web portal, Kashmir Institute of Economics',
    did: 'Analysed requirements, authored the BRS, designed and ran the test cases, and led UAT.',
    won: [['+35%', 'requirement accuracy'], ['−25%', 'rework']] },
  { when: 'Jan 2017 to Jul 2017', who: 'China Gezhouba Group', role: 'Office Manager', on: 'M & E Construction',
    did: 'Ran the office, its communications and its reporting.', won: [] },
  { when: 'Jul 2015 to Sep 2015', who: 'AJK University', role: 'Intern', on: 'Computer labs',
    did: 'Troubleshot systems and restored the computer labs.', won: [] }
];

const TOOLS = [
  ['Automation', 'Playwright, TypeScript, Selenium, Cucumber, TestNG. Basic Java, JavaScript and Appium.'],
  ['API, data and load', 'API testing, Postman, SQL, JMeter'],
  ['Core testing', 'Manual testing, UAT, STLC, Agile, Scrum'],
  ['Test management', 'JIRA, X-ray, qTest, TestRail, Azure, Rally, Confluence, Clarizen One'],
  ['Domains', 'Healthcare, US mortgage, e‑commerce, CPG, CRM and CMS, Salesforce, Dynamics 365'],
  ['Browsers, devices, design', 'BrowserStack, Sauce Labs, Figma, Sketch']
];

{
  const $ = id => document.getElementById(id);
  const mark = '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="x" d="M5 5l10 10M15 5L5 15"/><path class="v" d="M4 10.5l4 4 8-9"/></svg>';
  $('says').innerHTML = CHAPTERS.map((c, i) => `<section class="say ${c.ink}" data-i="${i}">` +
    (c.test ? `<p class="test">${mark}<code>${c.test}</code></p>` : '') +
    (i ? `<h2><span class="bad">${c.bad}</span><span class="good">${c.good}</span></h2>` : `<h1>${c.good}</h1>`) +
    `<p>${c.text}</p>${c.more ? `<p class="more">${c.more}</p>` : ''}</section>`).join('');
  $('tests').innerHTML = CHAPTERS.map((c, i) => i ? `<li><button type="button" data-i="${i}" aria-label="Test ${i}: ${c.name}">${mark}</button></li>` : '').join('');
  $('jobs').innerHTML = JOBS.map(j => `<li><div class="where"><h3>${j.who}</h3><p>${j.role}</p><p>${j.when}</p></div><div class="what"><p class="on">${j.on}</p><p>${j.did}</p>` +
    (j.won.length ? `<ul>${j.won.map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('')}</ul>` : '') + '</div></li>').join('');
  $('tools').innerHTML = TOOLS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

  const copy = $('copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('junaid.aziz93@gmail.com'); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select the address above'; }
    setTimeout(() => copy.textContent = 'Copy email', 2000);
  });

  /* The broken contact button hops away from a finger or a mouse. The keyboard can still press it. */
  const run = $('runaway'), lines = ['Contact me', 'Missed', 'Too slow', 'It’s a bug, sorry', 'Scroll to fix me'];
  let hops = 0;
  const hop = e => {
    e.preventDefault();
    hops++;
    const room = run.closest('.say').clientWidth - 190;
    run.textContent = lines[Math.min(hops, lines.length - 1)];
    run.style.transform = `translateX(${hops % 2 ? room : room * .25 * (hops % 3)}px) rotate(${hops % 2 ? 7 : -5}deg)`;
  };
  run.addEventListener('pointerenter', e => e.pointerType === 'mouse' && hop(e));
  run.addEventListener('click', e => e.detail && hop(e));
}
