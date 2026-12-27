/* Edit your career history and skills here. The page draws itself from these lists. */
{
const jobs = [
  ['Mar 2025 to today', 'Convo', 'Senior SQA Engineer', 'XTEL and Nestlé USA',
   'Architected the Playwright, TypeScript and Cucumber framework, own the end-to-end test strategy, built the QA metrics dashboards and mentor the QA team. Defects down 56%, team productivity up 40%, operational efficiency up 90%, sprint velocity up 30%, with every requirement covered and traceable.'],
  ['Mar 2024 to Mar 2025', 'Systems Limited', 'QA Consultant', 'Dubai Health Authority, Stewart LLC (At Close)',
   'Developed Selenium automation in Java, engineered the test plans and scenarios, and worked with stakeholders to resolve defects faster. Regression efficiency up 40%, production leakage down 35%, sprint predictability up 15%.'],
  ['Aug 2022 to Feb 2024', 'DPL', 'SQA Engineer', 'NTOS for NLC',
   'Wrote test plans and cases from requirements and design specs, ran them by hand, documented defects and verified fixes across DEV, QA and UAT.'],
  ['Jul 2019 to Aug 2022', 'CareCloud', 'SQA Engineer', 'CareCloud Portal, WebSoft Healthcare',
   'Analysed defects and their root causes, kept test metrics and coverage current, and worked across teams on integration and system stability. Testing efficiency up 25%, recurring issues down 30%.'],
  ['Jun 2018 to Jul 2019', 'CareCloud', 'Software Support Engineer', 'WebSoft Healthcare Portal',
   'Resolved production and SQL issues, tested fixes and releases, wrote release notes, and turned requirements into Angular solutions.'],
  ['Jul 2017 to Jun 2018', 'AJK University', 'Business Analyst and QA', 'Divine Economic web portal, Kashmir Institute of Economics',
   'Analysed requirements, authored the BRS, designed and ran the test cases, and led UAT. Requirement accuracy up 35%, rework down 25%.'],
  ['Jan 2017 to Jul 2017', 'China Gezhouba Group', 'Office Manager', 'M & E Construction',
   'Ran the office, its communications and its reporting.'],
  ['Jul 2015 to Sep 2015', 'AJK University', 'Intern', 'Computer labs',
   'Troubleshot systems and restored the computer labs.']
];
const wagons = [
  ['#c93a25', 'Automation', 'Playwright, TypeScript, Selenium, Cucumber, TestNG. Basic Java, JavaScript and Appium.'],
  ['#0f5a5e', 'API, data and load', 'API testing, Postman, SQL, JMeter'],
  ['#5a3f86', 'Core testing', 'Manual testing, UAT, STLC, Agile, Scrum'],
  ['#28527a', 'Test management', 'JIRA, X-ray, qTest, TestRail, Azure, Rally, Confluence, Clarizen One'],
  ['#8a4a12', 'Domains', 'Healthcare, US mortgage, e‑commerce, CPG, CRM and CMS, Salesforce, Dynamics 365'],
  ['#2f3a45', 'Browsers, devices and design', 'BrowserStack, Sauce Labs, Figma, Sketch']
];
document.getElementById('jobs').innerHTML = jobs.map(([when, who, role, project, did]) =>
  `<li><time>${when}</time><div><h3>${who}</h3><p>${role}</p><p class="on-p">${project}</p></div><p>${did}</p></li>`).join('');
document.getElementById('wagons').innerHTML = wagons.map(([c, name, list]) =>
  `<div class="wagon" style="--c:${c}"><h3>${name}</h3><p>${list}</p></div>`).join('');

const stops = [['top', 'Start'], ['yard', 'Build yard'], ['carecloud', 'CareCloud'], ['dpl', 'DPL'], ['systems', 'Systems Limited'], ['convo', 'Convo'], ['community', 'ZeroToHero'], ['delivered', 'Client']];
document.getElementById('line').innerHTML = stops.map(([id, name]) => `<a href="#${id}" aria-label="${name}"><span>${name}</span><i></i></a>`).join('');

const copy = document.getElementById('copy');
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('junaid.aziz93@gmail.com'); copy.textContent = 'Copied'; }
  catch { copy.textContent = 'Select the address above'; }
  setTimeout(() => copy.textContent = 'Copy email', 2000);
});
}
