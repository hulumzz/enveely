import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { sampleInvitation } from '../src/data/sample-invitation.js';

const modulePath = process.env.PLAYWRIGHT_MODULE_PATH;
if (!modulePath) throw new Error('Set PLAYWRIGHT_MODULE_PATH to the Playwright entrypoint.');
const { chromium } = await import(pathToFileURL(modulePath).href);
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath
  ? { headless: true, executablePath, args: ['--no-sandbox'] }
  : { headless: true, channel: 'chrome' });
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:5173';
const fixture = { ...sampleInvitation('mayura', 'mayura-jade'), id: 'enveely-editor-fixture', status: 'draft' };
const errors = [];
const shotDir = process.env.SCREENSHOT_DIR;
if (shotDir) await mkdir(shotDir, { recursive: true });

try {
  for (const width of [320, 390, 900, 1024, 1440]) {
    const mobile = width <= 900;
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    await context.route('**/src/services/auth.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: `
        export async function getCurrentUser(){return {uid:'visual-fixture',displayName:'Editor Fixture'}};
        export function onAuthChange(cb){cb({uid:'visual-fixture',displayName:'Editor Fixture'});return ()=>{}}
        ${['registerWithEmail','loginWithEmail','loginWithGoogle','sendPasswordReset','logout','getAuthToken','updateDisplayName','sendVerificationEmail'].map(name => `export async function ${name}(){return null}`).join(';')}
      `,
    }));
    await context.route(/https?:\/\/(?:identitytoolkit\.googleapis\.com|firestore\.googleapis\.com|securetoken\.googleapis\.com)\//, route => route.abort());
    await context.route('**/api/**', route => route.abort());
    await context.route('https://www.google.com/maps**', route => route.fulfill({ body: '' }));
    await context.addInitScript(draft => {
      if (!localStorage.getItem('env_draft_' + draft.id)) localStorage.setItem('env_draft_' + draft.id, JSON.stringify(draft));
    }, fixture);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`${width}: ${e.message}`));
    await page.goto(`${base}/builder/${fixture.id}`);
    await page.locator('.builder__props-heading').waitFor();
    const canvas = page.locator('[data-canvas]');
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    const pick = id => mobile ? page.locator('[data-section-select]').selectOption(id) : page.locator(`[data-nav-item="${id}"]`).click();
    const title = page.getByRole('textbox', { name: 'Nama acara', exact: true }).first();
    const previewBtn = page.getByRole('button', { name: 'Lihat hasil', exact: true });
    const editBtn = page.getByRole('button', { name: 'Edit isi', exact: true });
    const sectionOffset = id => page.locator(`[data-canvas] [data-section="${id}"]`).evaluate(el =>
      Math.round(el.getBoundingClientRect().top - el.closest('.builder__canvas-wrap').getBoundingClientRect().top));
    assert(await noOverflow(), `Editor overflows at ${width}px`);
    assert.equal(await canvas.locator('.inv').count(), mobile ? 0 : 1);
    await pick('map');
    await page.getByRole('button', { name: 'Ubah alamat acara', exact: true }).click();
    if (shotDir && width === 390) await page.screenshot({ path: `${shotDir}/enveely-editor-acara-hp.png` });
    assert.equal(await page.locator('.builder__props-heading').textContent(), 'Acara');
    assert.equal(await page.getByRole('textbox', { name: 'Alamat lengkap', exact: true }).first().getAttribute('rows'), '2');
    await title.fill('');
    await page.evaluate(() => {
      const root = document.querySelector('[data-canvas]');
      window.previewChanges = 0;
      window.originalCover = root.querySelector('[data-section="cover"]');
      new MutationObserver(records => window.previewChanges += records.length).observe(root, { childList: true, subtree: true });
    });
    await title.pressSequentially('Akad Uji', { delay: 8 });
    await page.waitForFunction(({ id }) => JSON.parse(localStorage.getItem('env_draft_' + id)).content.events[0].title === 'Akad Uji', fixture);
    assert.equal(await page.locator('.bevent__head strong').first().textContent(), 'Akad Uji');
    if (mobile) {
      assert.equal(await page.evaluate(() => window.previewChanges), 0, 'hidden preview does not render while typing');
      await page.evaluate(() => window.scrollTo(0, 200));
      const scrollY = await page.evaluate(() => window.scrollY);
      await previewBtn.click();
      await page.waitForFunction(() => Math.abs(document.querySelector('[data-canvas] [data-section="event"]')?.getBoundingClientRect().top - document.querySelector('.builder__canvas-wrap').getBoundingClientRect().top - 12) <= 3);
      assert(await noOverflow(), `Preview overflows at ${width}px`);
      if (shotDir && width === 390) await page.screenshot({ path: `${shotDir}/enveely-editor-hasil-hp.png` });
      await editBtn.click();
      await page.waitForFunction(y => Math.abs(window.scrollY - y) <= 3, scrollY);
      assert.equal(await title.inputValue(), 'Akad Uji', 'switching panes preserves form values');
      await previewBtn.click();
    } else {
      await page.waitForFunction(() => document.querySelector('[data-canvas] [data-section="event"]').innerText.includes('Akad Uji'));
      assert.equal(await page.evaluate(() => window.originalCover === document.querySelector('[data-canvas] [data-section="cover"]')), true, 'unchanged cover is not replaced');
      assert(Math.abs(await sectionOffset('event') - 12) <= 3, 'desktop canvas preserves scroll position');
    }
    assert((await canvas.locator('[data-section="event"]').textContent()).includes('Akad Uji'));
    await pick('quote');
    const toggle = page.getByRole('button', { name: 'Tampilkan Kutipan di undangan', exact: true }).filter({ visible: true });
    await toggle.click();
    await canvas.locator('[data-section="quote"]').waitFor({ state: 'detached' });
    assert.match(await page.locator('[data-preview-note]').textContent(), /tidak ditampilkan/);
    await toggle.click();
    await canvas.locator('[data-section="quote"]').waitFor();
    await pick('event');
    if (shotDir && width === 1440) await page.screenshot({ path: `${shotDir}/enveely-editor-desktop.png` });
    const popup = context.waitForEvent('page');
    await page.getByRole('button', { name: 'Pratinjau penuh', exact: true }).click();
    const full = await popup;
    await full.locator('.livepreview--draft').waitFor();
    assert((await full.locator('[data-section="event"]').textContent()).includes('Akad Uji'));
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS: five viewport sizes; section-scoped preview, restored scroll, local autosave, preserved canvas nodes, visibility controls, and full preview.');
} finally {
  await browser.close();
}
