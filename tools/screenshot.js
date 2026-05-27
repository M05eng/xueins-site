const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

async function run() {
  const previewPath = path.resolve(__dirname, '..', 'public', 'homepage-preview.html');
  if (!fs.existsSync(previewPath)) {
    console.error('preview file not found:', previewPath);
    process.exit(1);
  }

  const url = 'file://' + previewPath;
  // Try to use system Chrome if available to avoid downloading Chromium
  const chromePaths = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'].filter(Boolean);
  let launchOpts = {args:['--no-sandbox','--disable-setuid-sandbox']};
  for (const p of chromePaths) {
    if (p && require('fs').existsSync(p)) { launchOpts.executablePath = p; break; }
  }
  const browser = await puppeteer.launch(launchOpts);
  try {
    // Desktop
    const page = await browser.newPage();
    await page.setViewport({width:1366, height:768, deviceScaleFactor:1});
    await page.goto(url, {waitUntil:'networkidle2'});
    const outDesktop = path.resolve(__dirname, '..', 'public', 'screenshot-desktop.png');
    await page.screenshot({path: outDesktop, fullPage: true});
    console.log('Saved desktop screenshot to', outDesktop);

    // Mobile (iPhone-like)
    const mobilePage = await browser.newPage();
    await mobilePage.setViewport({width:390, height:844, isMobile:true, deviceScaleFactor:2});
    await mobilePage.goto(url, {waitUntil:'networkidle2'});
    const outMobile = path.resolve(__dirname, '..', 'public', 'screenshot-mobile.png');
    await mobilePage.screenshot({path: outMobile, fullPage: true});
    console.log('Saved mobile screenshot to', outMobile);

  } finally {
    await browser.close();
  }
}

run().catch(err=>{console.error(err); process.exit(1)});
