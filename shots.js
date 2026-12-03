const puppeteer = require('puppeteer-core');
(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const base = 'http://localhost:3100';
  await page.goto(base + '/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: '/tmp/shot-landing.png', fullPage: false });
  // landing full
  await page.screenshot({ path: '/tmp/shot-landing-full.png', fullPage: true });
  // register fresh user via UI
  await page.goto(base + '/#/register', { waitUntil: 'networkidle0' });
  await page.type('input[name=name]', 'Ahmed Demo');
  await page.type('input[name=email]', 'demo' + Date.now() + '@test.com');
  await page.type('input[name=password]', 'demopass123');
  await page.click('button[type=submit]');
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: '/tmp/shot-dash.png', fullPage: true });
  // a tool page + generate
  await page.goto(base + '/#/tool/business-plan', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 400));
  await page.type('textarea[name=idea]', 'منصة تعلم إنجليزي للشباب في مصر');
  await page.type('input[name=audience]', 'شباب 18-30');
  await page.screenshot({ path: '/tmp/shot-tool-form.png' });
  await page.click('button[type=submit]');
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: '/tmp/shot-tool-result.png', fullPage: true });
  // English LTR check
  await page.click('#lang-toggle');
  await new Promise(r => setTimeout(r, 600));
  await page.goto(base + '/#/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-landing-en.png' });
  // pricing
  await page.goto(base + '/#/pricing', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-pricing.png', fullPage: true });
  await browser.close();
  console.log('screenshots done');
})().catch(e => { console.error(e.message); process.exit(1); });
