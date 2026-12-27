/* All the words that change over time: the story chapters, the job list and the skills. */

/* "long" is how much scrolling a chapter takes, in screens. */
const CHAPTERS = [
  { long: .9, title: 'Junaid Aziz', text: 'Senior SQA engineer. I find the bug before your customers do.', more: 'Scroll to follow one bug through one release.' },
  { long: 1.5, where: 'AJK University', role: 'Business Analyst and QA, 2017 to 2018', title: 'It starts with a clear requirement.',
    text: 'I wrote the requirements for a university web portal, designed its test cases and led UAT.', won: [['+35%', 'requirement accuracy'], ['−25%', 'rework']] },
  { long: 1.6, where: 'CareCloud', role: 'Software Support Engineer, 2018 to 2019', title: 'Then a bug gets in.',
    text: 'The total is suddenly wrong. My job was finding and fixing live production and SQL issues on a healthcare portal.' },
  { long: 1.7, where: 'CareCloud', role: 'SQA Engineer, 2019 to 2022', title: 'I trace it to the root cause.',
    text: 'The screen shows the problem. The fault sits three layers down, in the data.', won: [['−30%', 'recurring issues'], ['+25%', 'testing efficiency']] },
  { long: 1.6, where: 'DPL', role: 'SQA Engineer, 2022 to 2024', title: 'I verify the fix everywhere.',
    text: 'On NTOS for NLC, no fix was done until I had confirmed it in DEV, QA and UAT.' },
  { long: 1.6, where: 'Systems Limited', role: 'QA Consultant, 2024 to 2025', title: 'I check that nothing else broke.',
    text: 'Selenium regression in Java, for healthcare and US mortgage software.', won: [['+40%', 'regression efficiency'], ['−35%', 'production leakage']] },
  { long: 1.7, where: 'Convo', role: 'Senior SQA Engineer, 2025 to today', title: 'Then the checks run themselves.',
    text: 'I architected the Playwright, TypeScript and Cucumber framework behind the test strategy.', won: [['−56%', 'defects'], ['+40%', 'team productivity']] },
  { long: 1.6, where: 'SQA ZeroToHero', role: 'My own course', title: 'And I teach others to do it.',
    text: 'More people looking means fewer bugs getting through.', won: [['100+', 'testers trained worldwide'], ['Top Voice', 'in software testing, LinkedIn']] },
  { long: 1.3, title: 'The release goes out.', text: 'The total is right, the customer is happy, and the bug stays with me.', more: '<a class="btn" href="#contact">Contact me</a>' }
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
  $('says').innerHTML = CHAPTERS.map((c, i) => `<section class="say${c.where ? ' panel' : ' open'}" data-i="${i}">` +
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
