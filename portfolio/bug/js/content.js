/* All the words that change over time: the story chapters, the job list and the skills. */

/* "long" is how much scrolling a chapter takes, in screens. */
const CHAPTERS = [
  { long: 1, title: 'Junaid Aziz', text: 'Senior SQA engineer. This is my career, told by a bug that tried to get past me.', more: 'Scroll to run. The bug is invented. The jobs and the numbers are real.' },
  { long: 1.5, title: 'Hello. I am a bug.',
    text: 'Someone typed a plus where a times should be, and here I am. That bright door is production. I only have to reach it.' },
  { long: 1.7, where: 'AJK University', role: 'Business Analyst and QA, 2017 to 2018', title: 'Somebody wrote it all down.',
    text: 'Junaid wrote the requirements for a university web portal and led UAT. A clear page leaves me less room.', won: [['+35%', 'requirement accuracy'], ['−25%', 'rework']] },
  { long: 1.8, where: 'CareCloud', role: 'Software Support Engineer, 2018 to 2019', title: 'I keep very still.',
    text: 'Junaid is looking into production issues on a healthcare portal, and testing each fix. Maybe the light will miss me.' },
  { long: 1.9, where: 'CareCloud', role: 'SQA Engineer, 2019 to 2022', title: 'I forgot about my footprints.',
    text: 'Junaid follows a defect back to its root cause. Mine is easy to follow.', won: [['−30%', 'recurring issues'], ['+25%', 'testing efficiency']] },
  { long: 1.9, where: 'DPL', role: 'SQA Engineer, 2022 to 2024', title: 'Three gates, each one lower.',
    text: 'On NTOS for NLC, Junaid verified fixes in DEV, QA and UAT. I am getting flatter.' },
  { long: 1.9, where: 'Systems Limited', role: 'QA Consultant, 2024 to 2025', title: 'The old tests still run.',
    text: 'Selenium regression in Java, for healthcare and US mortgage software. I do not stop to read it.', won: [['+40%', 'regression efficiency'], ['−35%', 'production leakage']] },
  { long: 2.2, where: 'Convo', role: 'Senior SQA Engineer, 2025 to today', title: 'I try every browser.',
    text: 'Junaid architected the Playwright, TypeScript and Cucumber framework here. It gets to each door before I do.', won: [['−56%', 'defects'], ['+40%', 'team productivity']] },
  { long: 1.8, where: 'SQA ZeroToHero', role: 'Junaid’s own course', title: 'Now there are a hundred of them.',
    text: 'Junaid trains testers too, and they all know where to look.', won: [['100+', 'testers trained worldwide'], ['Top Voice', 'in software testing, LinkedIn']] },
  { long: 1.7, title: 'The door is open. Junaid is standing in it.', text: 'I was so close. I could see the customers.' },
  { long: 1.6, title: 'The release goes out without me.', text: 'I live in a jar now. If you have more like me, you know who to call.', more: '<a class="btn" href="#contact">Contact Junaid</a>' }
];

const JOBS = [
  ['Convo', 'Senior SQA Engineer', 'Mar 2025 to today', 'XTEL and Nestlé USA. Test strategy, the automation framework, QA metrics dashboards and mentoring. Operational efficiency up 90%, sprint velocity up 30%.'],
  ['Systems Limited', 'QA Consultant', 'Mar 2024 to Mar 2025', 'Dubai Health Authority and Stewart LLC (At Close). Automation, test plans and scenarios. Sprint predictability up 15%.'],
  ['DPL', 'SQA Engineer', 'Aug 2022 to Feb 2024', 'NTOS for NLC. Test plans and cases from requirements and design specs, run by hand.'],
  ['CareCloud', 'SQA Engineer', 'Jul 2019 to Aug 2022', 'CareCloud Portal, WebSoft Healthcare. Defect analysis, test metrics, coverage and integration.'],
  ['CareCloud', 'Software Support Engineer', 'Jun 2018 to Jul 2019', 'WebSoft Healthcare Portal. Production issues, release testing, release notes and Angular solutions.'],
  ['AJK University', 'Business Analyst and QA', 'Jul 2017 to Jun 2018', 'Divine Economic web portal, Kashmir Institute of Economics. BRS, test cases and UAT.'],
  ['China Gezhouba Group', 'Office Manager', 'Jan 2017 to Jul 2017', 'M & E Construction. Office, communications and reporting.'],
  ['AJK University', 'Intern', 'Jul 2015 to Sep 2015', 'Troubleshot systems and restored the computer labs.']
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
  $('says').innerHTML = CHAPTERS.map((c, i) => `<section class="say${i ? ' panel' : ' open'}" data-i="${i}">` +
    (c.where ? `<p class="where"><b>${c.where}</b><span>${c.role}</span></p>` : '') +
    (i ? `<h2>${c.title}</h2>` : `<h1>${c.title}</h1>`) + `<p>${c.text}</p>` +
    (c.won ? `<ul>${c.won.map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('')}</ul>` : '') +
    (c.more ? `<p class="more">${c.more}</p>` : '') + '</section>').join('');
  $('jobs').innerHTML = JOBS.map(([who, role, when, did]) => `<li><h3>${who}</h3><p class="when">${role}, ${when}</p><p>${did}</p></li>`).join('');
  $('tools').innerHTML = TOOLS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const copy = $('copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('junaid.aziz93@gmail.com'); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select the address above'; }
    setTimeout(() => copy.textContent = 'Copy email', 2000);
  });
}
