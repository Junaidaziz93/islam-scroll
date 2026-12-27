/* All the words. Each stop of the story carries one part of the CV, and one line from the bug. */
const STOPS = [
  { hero: true, title: 'Junaid Aziz', text: 'Senior SQA engineer with 8+ years in software testing, 2X ISTQB certified.', more: 'Scroll down. A bug is trying to get past me, all the way through my career. It is invented; the jobs and the numbers are real.' },
  { id: 'about', title: 'What I do', list: ['Test strategy, automation and manual testing, from requirements to release', 'US mortgage, healthcare, e‑commerce, CRM and CMS products', 'Training and mentoring testers'],
    won: [['8+ years', 'in software testing'], ['2X ISTQB', 'Foundation and Agile Tester']], bug: 'Someone typed a plus where a times should be, and here I am. That bright door is production.' },
  { id: 'work', where: 'AJK University', role: 'Business Analyst and QA', when: 'Jul 2017 to Jun 2018', what: 'Divine Economic web portal, Kashmir Institute of Economics',
    list: ['Analysed the requirements and wrote the BRS', 'Designed and ran the test cases', 'Led UAT'], won: [['+35%', 'requirement accuracy'], ['−25%', 'rework']], bug: 'Somebody wrote it all down. That leaves me very little room.' },
  { where: 'CareCloud', role: 'Software Support Engineer', when: 'Jun 2018 to Jul 2019', what: 'WebSoft Healthcare Portal',
    list: ['Resolved production and SQL issues', 'Ran unit and integration tests on fixes and releases', 'Wrote the release notes', 'Turned requirements into Angular solutions'], bug: 'A light. I keep very still.' },
  { where: 'CareCloud', role: 'SQA Engineer', when: 'Jul 2019 to Aug 2022', what: 'CareCloud Portal and WebSoft Healthcare',
    list: ['Analysed defects down to their root cause', 'Kept test metrics and coverage', 'Reported QA insights to stakeholders'], won: [['−30%', 'recurring issues'], ['+25%', 'testing efficiency']], bug: 'I forgot about my footprints.' },
  { where: 'DPL', role: 'SQA Engineer', when: 'Aug 2022 to Feb 2024', what: 'NTOS for NLC',
    list: ['Verified bug fixes in DEV, QA and UAT', 'Wrote test cases and plans from requirements and design specs', 'Reported on coverage and defect trends'], bug: 'Three gates, each one lower. I am getting flatter.' },
  { where: 'Systems Limited', role: 'QA Consultant', when: 'Mar 2024 to Mar 2025', what: 'Dubai Health Authority and Stewart LLC (At Close)',
    list: ['Built Selenium automation in Java', 'Engineered test plans and scenarios', 'Sprint predictability up 15%'], won: [['+40%', 'regression efficiency'], ['−35%', 'production leakage']], bug: 'The old tests still run. I do not stop to read them.' },
  { where: 'Convo', role: 'Senior SQA Engineer', when: 'Mar 2025 to today', what: 'XTEL and Nestlé USA',
    list: ['Architected the Playwright, TypeScript and Cucumber framework', 'Own the end‑to‑end test strategy', 'Built the QA metrics dashboards and mentor the team', 'Operational efficiency up 90%, sprint velocity up 30%'], won: [['−56%', 'defects'], ['+40%', 'team productivity']], bug: 'I try every browser. The doors shut before I get there.' },
  { where: 'SQA ZeroToHero', role: 'My own course', what: 'Training, webinars and free career counselling for people starting out in QA', won: [['100+', 'testers trained worldwide'], ['Top Voice', 'in software testing, LinkedIn']], bug: 'Now there are a hundred of them.' },
  { id: 'skills', title: 'Skills', tools: true, bug: 'The door is open, and somebody is standing in it.' },
  { id: 'credentials', title: 'Credentials', html: 'credentials', bug: 'I was so close. I could see the customers.' },
  { id: 'contact', title: 'Contact', html: 'contact', bug: 'I live in a glass now. If you have more like me, you know who to call.' }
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
  const $ = id => document.getElementById(id), ul = a => a ? `<ul class="did">${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  $('story').innerHTML = STOPS.map((c, i) => c.hero ? `<section class="stop hero" data-i="0" id="top"><h1>${c.title}</h1><p>${c.text}</p><p class="more">${c.more}</p><button class="hush" type="button" data-sound="off"><i aria-hidden="true"></i><span class="say">Turn sound on</span></button></section>` :
    `<section class="stop" data-i="${i}"${c.id ? ` id="${c.id}"` : ''}><div class="panel"><h2>${c.where || c.title}</h2>` +
    (c.role ? `<p class="role">${c.role}${c.when ? `<span>${c.when}</span>` : ''}</p>` : '') + (c.what ? `<p class="what">${c.what}</p>` : '') + ul(c.list) +
    (c.won ? `<ul class="won">${c.won.map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('')}</ul>` : '') +
    (c.tools ? `<dl>${TOOLS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '') + (c.html ? $('t-' + c.html).innerHTML : '') +
    `<p class="bug"><span>The bug</span>${c.bug}</p>` + (c.id === 'contact' ? '<footer><span>Islamabad, Pakistan</span><a href="#top">Back to top</a></footer>' : '') + '</div></section>').join('');
  const copy = $('copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('junaid.aziz93@gmail.com'); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select the address above'; }
    setTimeout(() => copy.textContent = 'Copy email', 2000);
  });
}
