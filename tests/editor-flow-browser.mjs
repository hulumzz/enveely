import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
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
    await context.route('**/src/services/image-service.js', route => route.fulfill({
      contentType: 'application/javascript',
      body: 'export const UPLOAD_LIMITS = {}; export async function uploadImage(){await new Promise(resolve => setTimeout(resolve, 350));return {url:"/favicon.svg", provider:"fixture"};}',
    }));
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
    const pick = id => page.locator(`[data-nav-item="${id}"]`).click();
    const title = page.getByRole('textbox', { name: 'Nama acara', exact: true }).first();
    const previewBtn = page.getByRole('button', { name: 'Lihat hasil', exact: true });
    const editBtn = page.getByRole('button', { name: 'Edit isi', exact: true });
    const sectionOffset = id => page.locator(`[data-canvas] [data-section="${id}"]`).evaluate(el =>
      Math.round(el.getBoundingClientRect().top - el.closest('.builder__canvas-wrap').getBoundingClientRect().top));
    assert(await noOverflow(), `Editor overflows at ${width}px`);
    assert.equal(await canvas.locator('.inv').count(), mobile ? 0 : 1);
    assert.equal(await page.locator('[data-section-select]').count(), 0);
    if (mobile && width < 900) assert(await page.locator('.builder__section-list').evaluate(node => node.scrollWidth > node.clientWidth));
    assert.match(await page.locator('[data-nav-item="parents"]').getAttribute('aria-label'), /tidak tampil/);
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
    await page.getByRole('textbox', { name: 'Jam selesai (opsional)' }).first().fill('12.30');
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
      assert.equal(await page.locator('[data-nav-item="event"]').getAttribute('aria-current'), 'true');
    } else {
      await page.waitForFunction(() => document.querySelector('[data-canvas] [data-section="event"]').innerText.includes('Akad Uji'));
      assert.equal(await page.evaluate(() => window.originalCover === document.querySelector('[data-canvas] [data-section="cover"]')), true, 'unchanged cover is not replaced');
      assert(Math.abs(await sectionOffset('event') - 12) <= 3, 'desktop canvas preserves scroll position');
    }
    assert((await canvas.locator('[data-section="event"]').textContent()).includes('Akad Uji'));
    await pick('quote');
    const toggle = page.getByRole('button', { name: 'Tampilkan Kutipan di undangan', exact: true }).filter({ visible: true });
    await toggle.click();
    assert.match(await page.locator('[data-nav-item="quote"]').getAttribute('aria-label'), /tidak tampil/);
    if (mobile) await previewBtn.click();
    await canvas.locator('[data-section="quote"]').waitFor({ state: 'detached' });
    assert.match(await page.locator('[data-preview-note]').textContent(), /tidak ditampilkan/);
    if (mobile) await editBtn.click();
    await toggle.click();
    if (mobile) await previewBtn.click();
    await canvas.locator('[data-section="quote"]').waitFor();
    if (mobile) await editBtn.click();

    if (width === 390) {
      await pick('cover');
      const eyebrow = page.getByRole('textbox', { name: 'Teks kecil di atas nama' });
      await eyebrow.fill('');
      const greeting = page.getByRole('textbox', { name: 'Sapaan tamu (opsional)' });
      await greeting.fill('Untuk sahabat kami');
      const photo = page.locator('[data-photo-path="coverImage"] input');
      await photo.setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: await readFile(new URL('../public/logo.png', import.meta.url)) });
      await page.waitForFunction(() => document.querySelector('[data-photo-path="coverImage"] img')?.src.startsWith('blob:'));
      // Changing sections while the upload finishes must not reset the new form.
      await pick('couple');
      const desc = page.getByRole('textbox', { name: 'Keterangan mempelai pria (opsional)' });
      await desc.fill('Keterangan yang ditulis sendiri');
      await desc.focus();
      await page.waitForFunction(({ id }) => {
        const content = JSON.parse(localStorage.getItem('env_draft_' + id)).content;
        return content.coverImage === '/favicon.svg' && content.groom.description === 'Keterangan yang ditulis sendiri';
      }, fixture);
      assert(await desc.evaluate(el => el === document.activeElement));
      await previewBtn.click();
      assert.match(await canvas.locator('[data-section="couple"]').textContent(), /Keterangan yang ditulis sendiri/);
      assert.match(await canvas.locator('[data-section="cover"]').textContent(), /Untuk sahabat kami/);
      assert.equal(await canvas.locator('[data-section="map"] iframe').count(), 0);
      await pick('gift');
      await editBtn.click();
      const gift = page.getByRole('checkbox', { name: 'Tampilkan info hadiah' });
      await gift.uncheck();
      assert.match(await page.locator('[data-nav-item="gift"]').getAttribute('aria-label'), /tidak tampil/);
      await page.getByRole('button', { name: 'Tampilkan Hadiah di undangan', exact: true }).filter({ visible: true }).click();
      assert(await gift.isChecked());
      await pick('music');
      await page.getByRole('checkbox', { name: 'Aktifkan musik' }).check();
      assert.equal(await page.locator('[data-nav-item="music"]').getAttribute('aria-label'), 'Musik');
      await page.getByRole('textbox', { name: 'Tautan file MP3' }).fill('https://example.invalid/tes.mp3');
      await page.getByRole('button', { name: 'Tampilkan Musik di undangan', exact: true }).filter({ visible: true }).click();
      assert.equal(await page.getByRole('checkbox', { name: 'Aktifkan musik' }).isChecked(), false);
    }

    await pick('event');
    if (mobile) await previewBtn.click();
    assert.match(await canvas.locator('[data-section="event"]').textContent(), /12.30/);
    if (shotDir && width === 1440) await page.screenshot({ path: `${shotDir}/enveely-editor-desktop.png` });
    const popup = context.waitForEvent('page');
    await page.getByRole('button', { name: 'Pratinjau penuh', exact: true }).click();
    const full = await popup;
    await full.locator('.livepreview--draft').waitFor();
    assert((await full.locator('[data-section="event"]').textContent()).includes('Akad Uji'));
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS: five widths; horizontal shortcuts, section preview and restored scroll, local autosave, no map embed inline, editable end time/greeting/bio, instant mocked photo, and synced visibility.');
} finally {
  await browser.close();
}
