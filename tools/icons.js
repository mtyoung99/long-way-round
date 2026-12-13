// Renders the icons from dev/icon.html. Needs the dev server on :8820. node tools/icons.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shot = async (q, out, size) => {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto('http://localhost:8820/dev/icon.html?s=' + size + q); await p.waitForFunction(() => window.done, null, { timeout: 60000 });
    await p.screenshot({ path: out }); await p.close();
  };
  await shot('', 'icon-512.png', 512); await shot('', 'icon-192.png', 192); await shot('', 'apple-touch-icon.png', 180);
  await shot('&safe=1', 'icon-maskable-512.png', 512);
  await b.close();
})();
