import {loadDesignAssets} from '../services/design-assets.js';
import {icon} from '../core/icons.js';
// Enveely — Builder page (Design-1.md §15–18).
// Three-area editor: Section Navigator | Live Canvas | Property Panel.
// Edits save independently of the contextual invitation preview.

import {savePendingMedia,deletePendingMedia,listPendingMedia} from '../services/pending-media.js';
import { renderPage } from '../ui/app-shell.js';
import { saveDraft } from '../services/draft-store.js';
import { saveInvitation, resolveOwnedDraft } from '../services/firestore-data.js';
import { renderInvitation } from '../engine/renderer.js';
import { editorPreviewDraft, ensureEditorSections, sectionIsVisible, updateSectionVisibility, sectionForVisibilityField } from './editor-draft.js';
import { startCountdowns, wireCopyButtons } from '../engine/interactions.js';
import { uploadImage } from '../services/image-service.js';
import { getSectionDef } from '../data/sections.js';
import { navigate } from '../router.js';
import { builderCss } from './builder.css.js';
import { openModal, toast } from '../ui/overlays.js';
import { invitationUrl, whatsappMessage, whatsappUrl, copyToClipboard, nativeShare } from '../services/share.js';
import { analyticsEvents } from '../services/analytics.js';
import { requireAuthenticated } from '../services/access.js';
import { getOrderForInvitation } from '../services/payment-store.js';
import { getGalleryLimit } from '../data/plans.js';
import { suggestEditorCopy } from '../services/editor-ai.js';
import { refreshPaymentOrder,resolvePaymentOrder } from '../services/payment-api.js';
import { ensurePaymentOrder } from '../services/payment-store.js';

export function renderBuilder(invitationId) {
  return requireAuthenticated(() => renderBuilderWorkspace(invitationId), `/builder/${invitationId}`);
}

async function renderBuilderWorkspace(invitationId) {
  let draft;
  try { draft = await resolveOwnedDraft(invitationId); } catch { toast('Undangan belum dapat dimuat.',{type:'error'}); return; }
  if (!draft) {
    navigate('/templates', { replace: true });
    return;
  }
  if (draft._conflict) {
    openModal({title:'Ada perubahan dari perangkat lain',body:'<p>Draf di perangkat ini belum tersinkron. Versi akun sudah berubah. Simpan salinan lokal sebelum memuat versi akun.</p>',actions:[{label:'Unduh salinan lokal',onClick:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));a.download=`${draft.id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);},closeOnClick:false},{label:'Muat versi akun',kind:'primary',onClick:async()=>{const {getInvitationForEdit}=await import('../services/firestore-data.js');const cloud=await getInvitationForEdit(invitationId);saveDraft(cloud,{synced:true});renderBuilder(invitationId);}}]});
    return;
  }
  await loadDesignAssets(draft.design.templateId);
  if(location.pathname!==`/builder/${invitationId}`)return;
  const pending=await listPendingMedia(draft.id).catch(()=>[]);
  for(const upload of pending){const url=URL.createObjectURL(upload.file);if(upload.path.startsWith('gallery.')){const slot=upload.path.slice(8);const photo=draft.content.gallery.find(photo=>photo._uploadId===slot) || draft.content.gallery[Number(slot)];if(photo?._local)photo.url=url;else {URL.revokeObjectURL(url);await deletePendingMedia(draft.id,upload.path);delete draft.content._pendingUploads?.[upload.path];}}else if(draft.content._pendingUploads?.[upload.path])setByPath(draft.content,upload.path,url);else {URL.revokeObjectURL(url);await deletePendingMedia(draft.id,upload.path);}}
  if(pending.length) toast(`${pending.length} foto belum terunggah. Gunakan tombol Coba unggah lagi.`);
  ensureEditorSections(draft);

  renderPage(
    `
    <style>${builderCss}</style>
    <div class="builder" data-builder data-mobile-preview="shown">
      <header class="builder__top">
        <a href="/" data-link class="builder__logo">ENVEELY</a>
        <span class="builder__title">${escapeHtml(invitationTitle(draft))}</span>
        <span class="builder__save" data-save-status role="status" aria-live="polite">Tersimpan</span>${pending.length ? '<button type="button" class="btn btn--ghost btn--sm" data-retry-media>Coba unggah lagi</button>' : ''}
        <div class="builder__top-actions">
          <button type="button" class="btn btn--ghost btn--sm" data-act="preview" aria-label="Pratinjau penuh" title="Pratinjau penuh">${icon('external',{size:14})}<span>Pratinjau penuh</span></button>
          <button type="button" class="btn btn--primary btn--sm" data-act="publish" aria-label="Publikasikan">${icon('send',{size:14})} Publikasikan</button>
        </div>
      </header>

      <aside class="builder__nav" data-nav aria-label="Bagian undangan"></aside>

      <section class="builder__preview" aria-label="Pratinjau editor">
        <div class="builder__preview-bar">
          <span>${icon('eye',{size:13})} Pratinjau langsung</span>
          <button type="button" class="builder__preview-toggle" data-preview-toggle aria-controls="editor-live-canvas" aria-expanded="true">Sembunyikan</button>
        </div>
        <div class="builder__canvas-wrap" id="editor-live-canvas" role="region" aria-label="Kanvas undangan" tabindex="0">
          <p class="builder__preview-note" data-preview-note role="status" hidden></p>
          <div class="builder__canvas" data-canvas></div>
        </div>
      </section>

      <aside class="builder__props" data-props></aside>
    </div>
    `,
    () => {
      const state = {
        draft,
        selectedSection: 'cover',
        uploading: false,
        aiBusy: false,
      };

      const rootEl = document.querySelector('[data-builder]');
      const nav = rootEl.querySelector('[data-nav]');
      const canvas = rootEl.querySelector('[data-canvas]');
      const props = rootEl.querySelector('[data-props]');
      const scroller = rootEl.querySelector('.builder__canvas-wrap');
      const previewNote = rootEl.querySelector('[data-preview-note]');
      const mobile = matchMedia('(max-width: 900px)');
      const previewToggle = rootEl.querySelector('[data-preview-toggle]');
      const visualViewport = window.visualViewport;
      let previewTimer = null;
      let previewDirty = true;
      let previewSections = new Map();

      function canvasVisible() {
        return !mobile.matches || rootEl.dataset.mobilePreview === 'shown';
      }

      previewToggle.addEventListener('click', () => {
        const show = !canvasVisible();
        rootEl.dataset.mobilePreview = show ? 'shown' : 'hidden';
        previewToggle.setAttribute('aria-expanded', String(show));
        previewToggle.textContent = show ? 'Sembunyikan' : 'Tampilkan';
        if (show) {
          paintCanvas({ flush: true });
          revealSection(state.selectedSection);
          syncCountdown();
        } else {
          clearTimeout(previewTimer);
          clearCountdowns();
        }
      });

      function fitEditor() {
        // Mobile keyboards resize the visual viewport on browsers where dvh does not.
        const height = mobile.matches && visualViewport?.scale === 1
          ? Math.round(visualViewport.height) + 'px' : '';
        if (rootEl.style.getPropertyValue('--editor-height') !== height) {
          rootEl.style.setProperty('--editor-height', height);
        }
      }
      const handleResize = () => {
        fitEditor();
        previewDirty = true;
        if (canvasVisible()) {
          paintCanvas({ flush: true });
          revealSection(state.selectedSection);
          syncCountdown();
        }
      };
      fitEditor();
      mobile.addEventListener('change', handleResize);
      visualViewport?.addEventListener('resize', fitEditor);
      const saveStatus = rootEl.querySelector('[data-save-status]');

      rootEl.querySelector('[data-retry-media]')?.addEventListener('click',async event=>{
        const button=event.currentTarget;button.disabled=true;
        for(const upload of await listPendingMedia(draft.id)) {
          try {
            const version=upload.version || draft.content._pendingUploads?.[upload.path];
            if(!version || draft.content._pendingUploads?.[upload.path]!==version)continue;
            await saveInvitation(draft);
            const hosted=await uploadImage(upload.file,{preset:upload.preset,invitationId:draft.id});
            if(draft.content._pendingUploads?.[upload.path]===version){
              if(upload.path.startsWith('gallery.')){const slot=upload.path.slice(8);const i=draft.content.gallery.findIndex(photo=>photo._uploadId===slot);const index=i>=0?i:Number(slot);if(Number.isInteger(index) && draft.content.gallery[index]?._local)draft.content.gallery[index]=hosted;}else setByPath(draft.content,upload.path,hosted.url);
              delete draft.content._pendingUploads?.[upload.path];
            }
            if(upload.version || !draft.content._pendingUploads?.[upload.path])await deletePendingMedia(draft.id,upload.path,upload.version);
          }catch(error){toast(error.message,{type:'error'});}
        }
        persist();paintCanvas();paintProps();button.disabled=false;
      });
      // ---- persistence ----
      let saveTimer = null;
      let cloudTimer = null;
      let saveVersion = 0;
      let localSaved = true;
      function persist() {
        clearTimeout(saveTimer);
        clearTimeout(cloudTimer);
        const version = ++saveVersion;
        saveStatus.textContent = 'Menyimpan…';
        saveTimer = setTimeout(() => {
          saveTimer = null;
          localSaved = saveDraft(state.draft);
          saveStatus.textContent = localSaved ? 'Tersimpan di perangkat' : 'Belum tersimpan';
        }, 500);
        cloudTimer = setTimeout(async () => {
          cloudTimer = null;
          try {
            const result = await saveInvitation(state.draft);
            if (version === saveVersion) saveStatus.textContent = result.cloud ? 'Tersimpan di akun' : localSaved ? 'Tersimpan di perangkat' : 'Belum tersimpan';
          } catch(error) {
            if (version === saveVersion) saveStatus.textContent = error.code === 'draft-conflict' ? 'Konflik draf. Muat ulang untuk meninjau.' : localSaved ? 'Tersimpan di perangkat' : 'Belum tersimpan';
          }
        }, 2200);
      }
      const retrySave = async () => {
        if (!state.draft._dirty) return;
        const version = saveVersion;
        try {
          const result = await saveInvitation(state.draft);
          if (version === saveVersion && result.cloud) saveStatus.textContent = 'Tersimpan di akun';
        } catch (error) {
          if (version === saveVersion && error.code === 'draft-conflict') saveStatus.textContent = 'Konflik draf. Muat ulang untuk meninjau.';
        }
      };
      window.addEventListener('online',retrySave);
      const pageHide = () => saveDraft(state.draft); window.addEventListener('pagehide',pageHide);
      document.addEventListener('env:navigate', () => {
        clearTimeout(saveTimer); clearTimeout(cloudTimer); clearTimeout(previewTimer);
        mobile.removeEventListener('change', handleResize);
        visualViewport?.removeEventListener('resize', fitEditor);
        clearCountdowns();
        if (state.draft._dirty || saveTimer || cloudTimer) { saveDraft(state.draft); retrySave(); }
        window.removeEventListener('online', retrySave);
        window.removeEventListener('pagehide', pageHide);
      }, { once: true });

      // ---- rendering ----
      function sectionLabel(id) {
        return id === 'rsvp' ? 'Konfirmasi hadir' : getSectionDef(id)?.labelID || id;
      }

      function paintNav({ align = false } = {}) {
        let list = nav.querySelector('.builder__section-list');
        if (!list) {
          nav.innerHTML = `
            <div class="builder__nav-head">Bagian undangan</div>
            <div class="builder__section-list" role="group" aria-label="Pintasan bagian undangan">
              ${state.draft.sections.map(section => {
                const id = escapeAttr(section.id);
                return `<div class="bnav__row"><button type="button" class="bnav__item" data-nav-item="${id}"><span>${escapeHtml(sectionLabel(section.id))}</span></button>
                <button type="button" class="bnav__toggle" data-section-toggle="${id}" aria-label="${escapeAttr(`Tampilkan ${sectionLabel(section.id)} di undangan`)}"></button></div>`;
              }).join('')}
              <button type="button" class="builder__suggest-all" data-act="assist">Saran isi</button>
            </div>`;
          list = nav.querySelector('.builder__section-list');
        }
        for (const row of list.querySelectorAll(':scope > .bnav__row')) {
          const [button, toggle] = row.children;
          const section = state.draft.sections.find(item => item.id === button.dataset.navItem);
          if (!section) continue;
          const active = section.id === state.selectedSection;
          const enabled = sectionIsVisible(state.draft, section);
          row.classList.toggle('is-active', active);
          row.classList.toggle('is-off', !enabled);
          button.classList.toggle('is-active', active);
          if (active) button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
          button.setAttribute('aria-label', enabled ? sectionLabel(section.id) : `${sectionLabel(section.id)} (tidak tampil)`);
          toggle.hidden = getSectionDef(section.id)?.flexibility === 'required' && enabled;
          toggle.setAttribute('aria-pressed', String(enabled));
          toggle.title = enabled ? 'Sembunyikan bagian' : 'Tampilkan bagian';
          if (toggle.dataset.enabled !== String(enabled)) {
            toggle.dataset.enabled = String(enabled);
            toggle.innerHTML = icon(enabled ? 'eye' : 'plus', { size: 13 });
          }
        }
        const assist = nav.querySelector('[data-act="assist"]');
        assist.disabled = state.aiBusy;
        assist.textContent = state.aiBusy ? 'Menyiapkan saran…' : 'Saran isi';
        if (align) alignSectionShortcut();
      }

      function alignSectionShortcut() {
        if (!mobile.matches) return;
        const list = nav.querySelector('.builder__section-list');
        const active = list?.querySelector('[aria-current="true"]');
        if (!active) return;
        const bounds = list.getBoundingClientRect();
        const target = active.getBoundingClientRect();
        if (target.left < bounds.left + 8 || target.right > bounds.right - 8) {
          list.scrollLeft += target.left - bounds.left - (bounds.width - target.width) / 2;
        }
      }

      let clearCountdowns = () => {};
      function syncCountdown() {
        clearCountdowns();
        clearCountdowns = canvasVisible() ? startCountdowns(canvas) : () => {};
      }
      const sectionNode = id => [...canvas.querySelectorAll('.sec[data-section]')].find(node => node.dataset.section === id);
      const sectionOffset = node => node.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
      wireCopyButtons(canvas);

      function paintCanvas({ flush = false } = {}) {
        if (!flush) previewDirty = true;
        clearTimeout(previewTimer);
        if (!canvasVisible() || !previewDirty) return;
        if (!flush) {
          previewTimer = setTimeout(() => paintCanvas({ flush: true }), 170);
          return;
        }
        previewDirty = false;
        const anchor = [...canvas.querySelectorAll('.sec[data-section]')]
          .find(node => node.getBoundingClientRect().bottom > scroller.getBoundingClientRect().top + 18);
        const previousOffset = anchor && sectionOffset(anchor);
        const next = document.createElement('template');
        next.innerHTML = renderInvitation(editorPreviewDraft(state.draft, { inline: true }), {
          onlySection: mobile.matches ? state.selectedSection : null,
        });
        const desired = next.content.querySelector('.inv');
        if (!desired) {
          clearCountdowns();
          canvas.replaceChildren(next.content);
          previewSections.clear();
          return;
        }
        // Keep existing sections when their rendered markup did not change.
        const nextSections = new Map();
        let countdownChanged = false;
        const article = canvas.querySelector('.builder__device > .inv');
        const compatible = article?.className === desired.className && article.getAttribute('style') === desired.getAttribute('style');
        for (const child of [...desired.children]) {
          const id = child.dataset.section;
          if (!id) continue;
          const html = child.outerHTML;
          child.querySelectorAll('a,button,input,textarea,select').forEach(control => { control.tabIndex = -1; });
          nextSections.set(id, { html, node: child });
        }
        if (compatible) {
          for (const [id, current] of previewSections) {
            if (!nextSections.has(id)) { current.node.remove(); countdownChanged ||= id === 'countdown'; }
          }
          let cursor = article.firstElementChild;
          for (const [id, desired] of nextSections) {
            const current = previewSections.get(id);
            if (current?.html === desired.html) desired.node = current.node;
            else if (current) { current.node.replaceWith(desired.node); if (cursor === current.node) cursor = desired.node; }
            if (desired.node !== cursor) article.insertBefore(desired.node, cursor);
            cursor = desired.node.nextElementSibling;
            if (id === 'countdown' && current?.node !== desired.node) countdownChanged = true;
          }
        } else {
          canvas.innerHTML = '<div class="builder__frame"><div class="builder__device"></div></div>';
          canvas.querySelector('.builder__device').append(desired);
          countdownChanged = true;
        }
        previewSections = nextSections;
        if (countdownChanged) syncCountdown();
        const sameAnchor = anchor && sectionNode(anchor.dataset.section);
        if (sameAnchor) scroller.scrollTop += sectionOffset(sameAnchor) - previousOffset;
        paintSelection();
      }

      function paintSelection() {
        for (const [id, { node }] of previewSections) node.classList.toggle('is-editor-selected', id === state.selectedSection);
        const section = state.draft.sections.find(item => item.id === state.selectedSection);
        const message = section && !sectionIsVisible(state.draft, section) ? `${sectionLabel(section.id)} tidak ditampilkan di undangan.`
          : state.selectedSection === 'music' ? 'Musik bisa dicoba di Pratinjau penuh.'
          : !previewSections.has(state.selectedSection) ? 'Bagian ini tidak memiliki tampilan tersendiri.' : '';
        if (previewNote.textContent !== message) previewNote.textContent = message;
        previewNote.hidden = !message;
      }

      function revealSection(id) {
        paintSelection();
        const node = sectionNode(id);
        if (!canvasVisible()) return;
        if (!node) { scroller.scrollTop = 0; return; }
        // Start near the name/title instead of a tall decorative lead-in on small screens.
        const subject = mobile.matches && node.querySelector(id === 'cover' ? '.cover__names'
          : id === 'event' ? '.event-card__info h3' : 'h2');
        const target = subject || node;
        const inset = subject ? 18 : 12;
        scroller.scrollTo({ top: Math.max(0, scroller.scrollTop + sectionOffset(target) - inset), behavior: 'instant' });
      }

      function paintProps() {
        const id = state.selectedSection;
        const title = escapeHtml(sectionLabel(id));
        const activeSection = state.draft.sections.find(section => section.id === id);
        const enabled = activeSection && sectionIsVisible(state.draft, activeSection);
        const toggleable = activeSection && (getSectionDef(id)?.flexibility !== 'required' || !enabled);
        const mobileToggle = toggleable ? `<button type="button" class="bnav__toggle bnav__toggle--mobile" data-panel-toggle aria-pressed="${enabled}" aria-label="${escapeAttr(`Tampilkan ${sectionLabel(id)} di undangan`)}">${enabled ? 'Tampil' : 'Tidak tampil'}</button>` : '';
        const heading = propsHeader(icon(({cover:'mail',couple:'users',event:'calendar',gallery:'image',rsvp:'chat',gift:'gift',music:'music',story:'edit',closing:'send'})[id] || 'layers', { size: 14 }), title, mobileToggle);
        props.innerHTML = heading + propsFor(state);
        const redundantTitle = props.querySelector('.bprops__group > .bprops__title');
        redundantTitle?.remove();
        const panelToggle = props.querySelector('[data-panel-toggle]');
        panelToggle?.addEventListener('click', () => {
          setVisible(activeSection, !sectionIsVisible(state.draft, activeSection));
          refreshVisibilityControls();
          (props.querySelector('[data-panel-toggle]') || props.querySelector('input,textarea,button'))?.focus({ preventScroll: true });
        });
        wireProps(props, state, { persist, paintCanvas, repaintProps: paintProps, refreshVisibilityControls });
        props.querySelectorAll('[data-editor-go]').forEach(button => button.addEventListener('click', () => {
          selectSection(button.dataset.editorGo, { focusControl: true });
        }));
      }

      function setVisible(section, enabled) {
        if (!section || (getSectionDef(section.id)?.flexibility === 'required' && !enabled)) return;
        updateSectionVisibility(state.draft, section, enabled);
        persist();
        paintCanvas();
      }

      function refreshVisibilityControls() {
        paintNav();
        const section = state.draft.sections.find(item => item.id === state.selectedSection);
        const toggle = props.querySelector('[data-panel-toggle]');
        const enabled = section && sectionIsVisible(state.draft, section);
        if (toggle) {
          toggle.hidden = enabled && getSectionDef(section.id)?.flexibility === 'required';
          toggle.textContent = enabled ? 'Tampil' : 'Tidak tampil';
          toggle.setAttribute('aria-pressed', String(enabled));
        }
        const field = [...props.querySelectorAll('[data-prop-check]')].find(input => sectionForVisibilityField(input.name) === section?.id);
        if (field) field.checked = Boolean(enabled);
      }

      function selectSection(id, { fromCanvas = false, focusControl = false } = {}) {
        if (!state.draft.sections.some(section => section.id === id)) return;
        if (state.selectedSection !== id) {
          state.selectedSection = id;
          if (mobile.matches) previewDirty = true;
          paintNav({ align: true });
          paintProps();
          props.scrollTop = 0;
          if (focusControl) {
            const control = [...nav.querySelectorAll('[data-nav-item]')].find(button => button.dataset.navItem === id);
            control?.focus({ preventScroll: true });
          }
        }
        if (canvasVisible()) paintCanvas({ flush: true });
        if (fromCanvas) paintSelection();
        else revealSection(id);
      }
      canvas.addEventListener('click', event => {
        const section = event.target.closest('.sec[data-section]');
        if (section && !event.target.closest('a,button,input,textarea,select')) selectSection(section.dataset.section, { fromCanvas: true });
      });

      // ---- top actions ----
      rootEl.querySelector('[data-act="preview"]').addEventListener('click', () => {
        saveDraft(state.draft);
        window.open(`/builder/${state.draft.id}/preview`, '_blank', 'noopener');
      });
      rootEl.querySelector('[data-act="publish"]').addEventListener('click', () => publishFlow(state, { persist, saveStatus }));

      nav.addEventListener('click', async event => {
        const toggle = event.target.closest('[data-section-toggle]');
        const item = event.target.closest('[data-nav-item]');
        const assist = event.target.closest('[data-act="assist"]');
        if (toggle) {
          const section = state.draft.sections.find(item => item.id === toggle.dataset.sectionToggle);
          if (!section) return;
          setVisible(section, !sectionIsVisible(state.draft, section));
          refreshVisibilityControls();
          if (toggle.hidden) toggle.previousElementSibling?.focus({ preventScroll: true });
        } else if (item) {
          selectSection(item.dataset.navItem, { focusControl: true });
        } else if (assist && !state.aiBusy) {
          state.aiBusy = true;
          assist.disabled = true;
          assist.textContent = 'Menyiapkan saran…';
          try {
            const result = await suggestEditorCopy({ task: 'complete', draft: state.draft });
            applyAssistantDraft(state.draft, result.content);
            persist(); paintCanvas(); paintProps();
            toast('Saran isi diterapkan ke kolom yang kosong.', { type: 'success' });
          } catch {
            toast('Saran belum tersedia. Isi undangan tidak berubah.', { type: 'error' });
          } finally {
            state.aiBusy = false;
            paintNav();
          }
        }
      });

      // initial paint
      paintNav(); paintCanvas({ flush: true }); paintProps();
      revealSection(state.selectedSection);
    },
  );
}

function invitationTitle(draft) {
  const g = draft.content.groom?.name || '';
  const b = draft.content.bride?.name || '';
  const t = [g, b].filter(Boolean).join(' & ');
  return t ? `${t} · ${draft.design.templateId}` : 'Undangan baru';
}

function propsFor(state) {
  const { draft, selectedSection } = state;
  switch (selectedSection) {
    case 'cover': return coverProps(draft);
    case 'welcome': return welcomeProps(draft);
    case 'couple': return coupleProps(draft);
    case 'parents': return parentsProps(draft);
    case 'event': return eventsProps(draft);
    case 'countdown': return infoProps(draft);
    case 'story': return storyProps(draft);
    case 'gallery': return galleryProps(draft, state);
    case 'rsvp': return rsvpProps(draft);
    case 'gift': return giftProps(draft);
    case 'closing': return closingProps(draft);
    case 'music': return musicProps(draft);
    case 'quote': return quoteProps(draft);
    case 'info': return infoSectionProps(draft);
    case 'map': return panel('Lokasi Acara','<p class="bprops__hint">Peta memakai lokasi acara pertama yang terisi.</p><button type="button" class="bevent-add" data-editor-go="event">Ubah alamat acara</button>');
    case 'wishes': return panel('Ucapan',`<label class="fld-ui fld-ui--check"><input type="checkbox" name="wishesEnabled" ${sectionIsVisible(draft, draft.sections.find(section => section.id === 'wishes'))?'checked':''} data-prop-check/><span>Terima ucapan dari tamu</span></label><p class="bprops__hint">Setujui ucapan dari dashboard Tamu & Ucapan sebelum ditampilkan.</p>`);
    default: return genericProps(draft, selectedSection);
  }
}

/* ---------- Property panels ---------- */

function panel(title, body, hint = '') {
  return `
  <div class="bprops__group">
    <h3 class="bprops__title">${title}</h3>
    ${body}
    ${hint ? `<p class="bprops__hint">${hint}</p>` : ''}
  </div>`;
}

function propsHeader(iconChar, title, mobileToggle) {
  return `
  <header class="builder__props-head">
    <span class="builder__props-head-icon">${iconChar || icon('layers',{size:20})}</span>
    <h2 class="builder__props-heading">${title}</h2>${mobileToggle}
  </header>`;
}

function field(label, name, value, attrs = '') {
  return `
  <div class="fld-ui fld-ui--sm">
    <label for="editor-${name}">${label}</label>
    <input id="editor-${name}" name="${name}" value="${escapeAttr(value)}" ${attrs} data-prop-input/>
    ${aiButton(name)}
  </div>`;
}

function textarea(label, name, value, rows = 3) {
  return `
  <div class="fld-ui fld-ui--sm">
    <label for="editor-${name}">${label}</label>
    <textarea id="editor-${name}" name="${name}" rows="${rows}" data-prop-input>${escapeHtml(value)}</textarea>
    ${aiButton(name)}
  </div>`;
}

function aiButton(name) {
  return isAiField(name) ? `<button type="button" class="field-suggest" data-ai-suggest="${name}">Saran teks</button>` : '';
}

function isAiField(name) {
  return /^(coverEyebrow|welcomeMessage|closingMessage|quoteSettings\.(text|source)|infoSettings\.(dressCode|access|notes)|story\.\d+\.text)$/.test(name);
}

function coupleProps(draft) {
  const c = draft.content;
  return panel(
    'Mempelai',
    `
    ${field('Nama mempelai pria', 'groom.name', c.groom.name)}
    ${field('Nama panggilan (opsional)', 'groom.nickname', c.groom.nickname)}
    ${textarea('Keterangan mempelai pria (opsional)', 'groom.description', c.groom.description, 2)}
    <div class="fld-ui fld-ui--sm">
      <span>Foto pria</span>
      ${photoControl('groom.photoUrl', c.groom.photoUrl)}
    </div>
    <hr class="bprops__sep"/>
    ${field('Nama mempelai wanita', 'bride.name', c.bride.name)}
    ${field('Nama panggilan (opsional)', 'bride.nickname', c.bride.nickname)}
    ${textarea('Keterangan mempelai wanita (opsional)', 'bride.description', c.bride.description, 2)}
    <div class="fld-ui fld-ui--sm">
      <span>Foto wanita</span>
      ${photoControl('bride.photoUrl', c.bride.photoUrl)}
    </div>
    ${field('Tanggal pernikahan', 'weddingDate', c.weddingDate, 'type="date"')}
    `,
  );
}

function eventsProps(draft) {
  const events = draft.content.events;
  return panel(
    'Acara',
    `
    <div class="bevents">
      ${events.map((ev, i) => `
        <div class="bevent" data-event-index="${i}">
          <div class="bevent__head">
            <strong>${escapeHtml(ev.title || `Acara ${i + 1}`)}</strong>
            <button type="button" class="icon-btn" data-del-event="${i}" title="Hapus acara" aria-label="Hapus acara ${i + 1}">${icon('trash',{size:15})}</button>
          </div>
          ${field('Nama acara', `events.${i}.title`, ev.title)}
          <div class="form-row form-row--2">
            ${field('Tanggal', `events.${i}.date`, ev.date || '', 'type="date"')}
            ${field('Jam mulai', `events.${i}.startTime`, ev.startTime || '', 'placeholder="08.00"')}
          </div>
          ${field('Jam selesai (opsional)', `events.${i}.endTime`, ev.endTime || '', 'placeholder="10.00"')}
          ${field('Nama tempat', `events.${i}.venue`, ev.venue || '')}
          ${textarea('Alamat lengkap', `events.${i}.address`, ev.address || '', 2)}
        </div>`).join('')}
      <button type="button" class="bevent-add" data-add-event>+ Tambah acara</button>
    </div>
    `,
    'Isi akad dan resepsi terpisah jika waktu atau lokasinya berbeda.',
  );
}

function galleryProps(draft, state) {
  const photos = draft.content.gallery;
  const pending = draft.content._pendingUploads || {};
  const limit = getGalleryLimit(draft.design.variantId);
  const remaining = Math.max(0, limit - photos.length);
  return panel(
    'Galeri Foto',
    `
    <div class="bgallery__meta"><strong>${photos.length} / ${limit} foto</strong><span>${remaining ? `${remaining} slot masih tersedia` : 'Batas foto paket ini sudah tercapai'}</span></div>
    <div class="bgallery">
      ${photos.map((p, i) => `
        <figure class="bgallery__item">
          <img src="${escapeAttr(p.url)}" alt="" loading="lazy"/>
          ${p._local ? '<span class="bgallery__uploading">Mengunggah</span>' : ''}
          <button type="button" class="icon-btn icon-btn--danger" data-del-photo="${i}" title="Hapus">${icon('trash',{size:15})}</button>
        </figure>`).join('')}
      <label class="upload-drop ${state.uploading || !remaining ? 'is-busy' : ''}">
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="builder__file-input" data-gallery-upload ${remaining && !state.uploading ? '' : 'disabled'}/>
        <strong>${state.uploading ? 'Mengunggah…' : remaining ? '+ Tambah Foto' : 'Galeri sudah lengkap'}</strong>
        <small>${state.uploading ? 'Mohon tunggu sebentar' : remaining ? `JPG, PNG, atau WebP · tambah hingga ${remaining} foto lagi` : 'Hapus satu foto untuk menambahkan foto baru'}</small>
      </label>
    </div>
    `,
  );
}

function infoProps(draft) {
  return panel(
    'Hitung Mundur',
    `
    ${field('Tanggal target', 'weddingDate', draft.content.weddingDate, 'type="date"')}
    `,
    'Tanggal ini juga dipakai di sampul.',
  );
}

function musicProps(draft) {
  const m = draft.content.musicSettings || {};
  return panel(
    'Musik Latar',
    `
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="musicSettings.enabled" ${sectionIsVisible(draft, draft.sections.find(section => section.id === 'music')) ? 'checked' : ''} data-prop-check/>
      <span>Aktifkan musik</span>
    </label>
    ${field('Tautan file MP3', 'musicSettings.url', m.url || '', 'placeholder="https://.../lagu.mp3"')}
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="musicSettings.autoplay" ${(m.autoplay !== false) ? 'checked' : ''} data-prop-check/>
      <span>Putar setelah undangan dibuka</span>
    </label>
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="musicSettings.loop" ${(m.loop !== false) ? 'checked' : ''} data-prop-check/>
      <span>Ulangi terus</span>
    </label>
    ${field('Volume (0–1)', 'musicSettings.volume', m.volume ?? 0.55, 'type="number" min="0" max="1" step="0.05"')}
    `,
    'Gunakan tautan langsung ke file MP3, bukan tautan Spotify atau YouTube.',
  );
}

function genericProps(draft, sectionId) {
  const def = getSectionDef(sectionId);
  return panel(
    def?.labelID || sectionId,
    `<p class="bprops__hint">Bagian ini mengikuti desain undangan dan tidak punya kolom isian.</p>`,
  );
}

/* ---------- Panel: Cover ---------- */
function coverProps(draft) {
  const c = draft.content;
  return panel(
    'Sampul',
    `
    ${field('Teks kecil di atas nama', 'coverEyebrow', c.coverEyebrow ?? 'THE WEDDING OF', 'maxlength="60"')}
    ${field('Sapaan tamu (opsional)', 'guestGreeting', c.guestGreeting || '', 'maxlength="85"')}
    <p class="bprops__hint">Sapaan muncul saat tautan dibuka dengan nama tamu.</p>
    <div class="fld-ui fld-ui--sm">
      <span>Foto sampul</span>
      ${photoControl('coverImage', c.coverImage)}
    </div>
    `,
    'Pilih foto vertikal. Cek potongan fotonya di pratinjau.',
  );
}

/* ---------- Panel: Welcome ---------- */
function welcomeProps(draft) {
  const c = draft.content;
  return panel(
    'Pembuka',
    `
    ${textarea('Teks pembuka', 'welcomeMessage', c.welcomeMessage || '')}
    ${field('Nama yang mengundang (opsional)', 'hostName', c.hostName || '', 'placeholder="cth. Keluarga Bapak Hartono"')}
    `,
    'Bagian ini tampil tepat setelah tamu membuka sampul.',
  );
}

/* ---------- Panel: Parents ---------- */
function parentsProps(draft) {
  const p = draft.content.parents || {};
  return panel(
    'Orang Tua',
    `
    ${textarea('Orang tua mempelai pria', 'parents.groom', p.groom || '')}
    ${textarea('Orang tua mempelai wanita', 'parents.bride', p.bride || '')}
    `,
  );
}

/* ---------- Panel: Story ---------- */
function storyProps(draft, state) {
  const items = draft.content.story || [];
  return panel(
    'Cerita',
    `
    <div class="bstory">
      ${items.map((s, i) => `
        <div class="bstory__item" data-story-index="${i}">
          <div class="bstory__head">
            <strong>${escapeHtml(s.title || `Momen ${i + 1}`)}</strong>
            <button type="button" class="icon-btn" data-del-story="${i}" title="Hapus">${icon('trash',{size:15})}</button>
          </div>
          ${field('Waktu / Tahun', `story.${i}.date`, s.date || '', 'placeholder="cth. 2022"')}
          ${field('Judul', `story.${i}.title`, s.title || '')}
          ${textarea('Cerita singkat', `story.${i}.text`, s.text || '')}
          <div class="fld-ui fld-ui--sm">
            <span>Foto (opsional)</span>
            ${photoControl(`story.${i}.image`, s.image || '')}
          </div>
        </div>`).join('')}
      <button type="button" class="bevent-add" data-add-story>+ Tambah momen</button>
    </div>
    `,
    'Ceritakan 2–4 momen penting. Foto opsional, boleh ditambahkan nanti.',
  );
}

/* ---------- Panel: RSVP ---------- */
function rsvpProps(draft) {
  const s = draft.content.rsvpSettings || {};
  return panel(
    'Konfirmasi Kehadiran',
    `
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="rsvpSettings.enabled" ${sectionIsVisible(draft, draft.sections.find(section => section.id === 'rsvp')) ? 'checked' : ''} data-prop-check/>
      <span>Aktifkan RSVP</span>
    </label>
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="rsvpSettings.askAttendance" ${s.askAttendance !== false ? 'checked' : ''} data-prop-check/>
      <span>Tanya kehadiran / berhalangan</span>
    </label>
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="rsvpSettings.askGuestCount" ${s.askGuestCount !== false ? 'checked' : ''} data-prop-check/>
      <span>Tanya jumlah tamu</span>
    </label>
    ${field('Maksimal tamu per undangan', 'rsvpSettings.maxGuestCount', s.maxGuestCount || 5, 'type="number" min="1" max="20"')}
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="rsvpSettings.allowMessage" ${s.allowMessage !== false ? 'checked' : ''} data-prop-check/>
      <span>Izinkan tamu tulis ucapan</span>
    </label>
    `,
    'Pengaturan ini berlaku untuk semua tamu yang mengisi RSVP.',
  );
}

/* ---------- Panel: Gift ---------- */
function giftProps(draft, state) {
  const g = draft.content.giftSettings || {};
  const accounts = g.accounts || [];
  return panel(
    'Hadiah',
    `
    <label class="fld-ui fld-ui--sm fld-ui--check">
      <input type="checkbox" name="giftSettings.enabled" ${sectionIsVisible(draft, draft.sections.find(section => section.id === 'gift')) ? 'checked' : ''} data-prop-check/>
      <span>Tampilkan info hadiah</span>
    </label>
    ${textarea('Alamat kirim kado (opsional)', 'giftSettings.address', g.address || '')}
    <div class="bgift-accounts">
      <label class="bprops__hint">Rekening</label>
      ${accounts.map((a, i) => `
        <div class="bgift-account" data-gift-index="${i}">
          <div class="bgift-account__head">
            <strong>${escapeHtml((a.bank || 'Bank') + ' · ' + (a.holder || ''))}</strong>
            <button type="button" class="icon-btn" data-del-gift="${i}" title="Hapus">${icon('trash',{size:15})}</button>
          </div>
          ${field('Bank', `giftSettings.accounts.${i}.bank`, a.bank || '')}
          ${field('Nomor rekening', `giftSettings.accounts.${i}.number`, a.number || '')}
          ${field('Atas nama', `giftSettings.accounts.${i}.holder`, a.holder || '')}
        </div>
      `).join('')}
      <button type="button" class="bevent-add" data-add-gift>+ Tambah Rekening</button>
    </div>
    `,
    'Bisa lebih dari satu rekening. Tamu tinggal ketuk untuk menyalin nomor.',
  );
}

/* ---------- Panel: Closing ---------- */
function closingProps(draft) {
  const c = draft.content;
  return panel(
    'Penutup',
    `
    ${textarea('Kalimat penutup', 'closingMessage', c.closingMessage || '')}
    <div class="fld-ui fld-ui--sm">
      <span>Foto penutup (opsional)</span>
      ${photoControl('closingImage', c.closingImage || '')}
    </div>
    `,
  );
}

/* ---------- Panel: Quote (section baru) ---------- */
function quoteProps(draft) {
  const q = draft.content.quoteSettings || {};
  return panel(
    'Kutipan',
    `
    ${textarea('Teks kutipan', 'quoteSettings.text', q.text || '')}
    ${field('Sumber kutipan (opsional)', 'quoteSettings.source', q.source || '', 'placeholder="cth. QS. Ar-Rum: 21"')}
    `,
  );
}

/* ---------- Panel: Info Penting (section baru) ---------- */
function infoSectionProps(draft) {
  const i = draft.content.infoSettings || {};
  return panel(
    'Info Penting',
    `
    ${field('Pakaian tamu (opsional)', 'infoSettings.dressCode', i.dressCode || '', 'placeholder="cth. Hindari putih dan merah"')}
    ${textarea('Akses dan parkir (opsional)', 'infoSettings.access', i.access || '')}
    ${textarea('Catatan tambahan (opsional)', 'infoSettings.notes', i.notes || '')}
    `,
  );
}

function photoControl(path, url) {
  return `
  <div class="photo-slot" data-photo-path="${path}">
    <span class="photo-slot__thumb">${url ? `<img src="${escapeAttr(url)}" alt=""/>` : '<em>Kosong</em>'}</span>
    <span class="photo-slot__actions">
      <label class="upload-btn ${url ? '' : 'upload-btn--primary'}">
        <input type="file" class="builder__file-input" accept="image/jpeg,image/png,image/webp" data-photo-upload/>
        <span data-photo-cta>${url ? 'Ganti foto' : 'Pilih foto'}</span>
      </label>
      ${url ? `<button type="button" class="text-link" data-photo-remove>Hapus foto</button>` : ''}
    </span>
  </div>`;
}

/* ---------- Property wiring ---------- */

function wireProps(root, state, { persist, paintCanvas, repaintProps, refreshVisibilityControls }) {
  const draft = state.draft;

  // text/date inputs + textareas — path based binding e.g. "groom.name", "events.0.title"
  root.querySelectorAll('[data-prop-input]').forEach((input) => {
    input.addEventListener('input', () => {
      let value = input.value;
      if (input.type === 'number') value = Number(value);
      setByPath(draft.content, input.name, value);
      persist();
      if (input.name === 'groom.name' || input.name === 'bride.name') {
        document.querySelector('.builder__title').textContent = invitationTitle(draft);
      }
      const group = input.closest('.bevent, .bstory__item');
      const heading = group?.querySelector('strong');
      if (heading && input.name.endsWith('.title')) heading.textContent = value || 'Tanpa judul';
      paintCanvas();
    });
  });

  root.querySelectorAll('[data-ai-suggest]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      const path = button.dataset.aiSuggest;
      const original = getByPath(draft.content, path);
      button.disabled = true;
      button.textContent = 'Menyusun…';
      const result = await suggestEditorCopy({ task: 'field', field: path, draft });
      const value = String(result.value || '').trim();
      if (value && getByPath(draft.content, path) !== original) {
        toast('Isian yang barusan kamu ubah tetap dipakai.');
      } else if (value) {
        setByPath(draft.content, path, value);
        const input = [...root.querySelectorAll('[data-prop-input]')].find((item) => item.name === path);
        if (input) input.value = value;
        persist(); paintCanvas();
        toast(result.source !== 'local' ? 'Saran teks sudah diterapkan. Silakan sesuaikan dengan gaya kalian.' : 'Saran dasar diterapkan. Silakan sesuaikan bahasanya.', { type: 'success' });
      } else {
        toast('Lengkapi nama atau detail acara dulu agar saran lebih relevan.', { type: 'error' });
      }
      button.disabled = false;
      button.textContent = 'Saran teks';
    });
  });

  // checkboxes (music settings etc.)
  root.querySelectorAll('[data-prop-check]').forEach((input) => {
    input.addEventListener('change', () => {
      const section = draft.sections.find(item => item.id === sectionForVisibilityField(input.name));
      if (section) {
        updateSectionVisibility(draft, section, input.checked);
        refreshVisibilityControls();
      } else setByPath(draft.content, input.name, input.checked);
      persist();
      paintCanvas();
    });
  });

  // add/remove event
  root.querySelector('[data-add-event]')?.addEventListener('click', () => {
    draft.content.events.push({ id: `event-${Date.now()}`, title: 'Acara Baru', date: draft.content.weddingDate || '', startTime: '', endTime: '', venue: '', address: '' });
    persist(); paintCanvas(); repaintProps();
  });
  root.querySelectorAll('[data-del-event]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.content.events.splice(Number(btn.dataset.delEvent), 1);
      persist(); paintCanvas(); repaintProps();
    });
  });

  // story items: add/remove
  root.querySelector('[data-add-story]')?.addEventListener('click', () => {
    if (!Array.isArray(draft.content.story)) draft.content.story = [];
    draft.content.story.push({ date: '', title: '', text: '', image: '' });
    persist(); paintCanvas(); repaintProps();
  });
  root.querySelectorAll('[data-del-story]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.dataset.delStory);
      if (Object.keys(draft.content._pendingUploads || {}).some(path => /^story\.\d+\.image$/.test(path) && Number(path.split('.')[1]) >= index)) {
        toast('Selesaikan unggahan foto cerita, atau hapus fotonya sebelum menghapus momen.', { type: 'error' });
        return;
      }
      draft.content.story.splice(index, 1);
      persist(); paintCanvas(); repaintProps();
    });
  });

  // gift accounts: add/remove
  root.querySelector('[data-add-gift]')?.addEventListener('click', () => {
    if (!draft.content.giftSettings) draft.content.giftSettings = { enabled: false, accounts: [], address: '' };
    if (!Array.isArray(draft.content.giftSettings.accounts)) draft.content.giftSettings.accounts = [];
    draft.content.giftSettings.accounts.push({ bank: '', number: '', holder: '' });
    persist(); paintCanvas(); repaintProps();
  });
  root.querySelectorAll('[data-del-gift]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.content.giftSettings.accounts.splice(Number(btn.dataset.delGift), 1);
      persist(); paintCanvas(); repaintProps();
    });
  });

  // gallery upload (multi, optimistic local preview)
  root.querySelector('[data-gallery-upload]')?.addEventListener('change', async (e) => {
    const files = [...e.target.files || []];
    if (!files.length) return;
    e.target.value = '';
    const limit = getGalleryLimit(draft.design.variantId);
    const remaining = Math.max(0, limit - draft.content.gallery.length);
    const accepted = files.slice(0, remaining);
    if (!accepted.length) {
      toast(`Galeri ${limit} foto untuk desain ini sudah penuh.`, { type: 'error' });
      return;
    }
    if (accepted.length < files.length) toast(`Kami menambahkan ${accepted.length} foto sesuai sisa jatah galeri.`, { type: 'success' });
    state.uploading = true;
    const tasks = accepted.map(file => uploadWithLocalPreview(file, draft, 'gallery'));
    // uploadWithLocalPreview inserts all local thumbnails before awaiting storage.
    paintCanvas(); repaintProps();
    await Promise.allSettled(tasks);
    state.uploading = false;
    persist(); paintCanvas();
    if (state.selectedSection === 'gallery') repaintProps();
  });

  // remove gallery photo
  root.querySelectorAll('[data-del-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.delPhoto);
      const photo = draft.content.gallery[idx];
      if (photo?._local) {URL.revokeObjectURL(photo.url);const path=`gallery.${photo._uploadId || idx}`;deletePendingMedia(draft.id,path).catch(()=>{});delete draft.content._pendingUploads?.[path];}
      draft.content.gallery.splice(idx, 1);
      persist(); paintCanvas(); repaintProps();
    });
  });

  // couple / generic photo slots — optimistic local preview
  root.querySelectorAll('[data-photo-upload]').forEach((input) => {
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      input.value = '';
      const slot = input.closest('[data-photo-path]');
      const path = slot.dataset.photoPath;
      const label = slot.querySelector('.upload-btn');
      const labelText = label.querySelector('[data-photo-cta]');
      const original = labelText.textContent;
      const selected = state.selectedSection;
      const thumb = slot.querySelector('.photo-slot__thumb');
      input.disabled = true;
      labelText.textContent = 'Mengunggah…';
      await uploadWithLocalPreview(file, draft, 'hero', { path, setPath: true, onLocal: url => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        thumb.replaceChildren(img);
        paintCanvas();
      }});
      input.disabled = false;
      labelText.textContent = original;
      persist(); paintCanvas();
      if (selected === state.selectedSection && slot.isConnected) repaintProps();
    });
  });
  root.querySelectorAll('[data-photo-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.closest('[data-photo-path]')?.dataset.photoPath;
      if (!path) return;
      const current = getByPath(draft.content, path);
      if (current && /^blob:/.test(current)) URL.revokeObjectURL(current);
      deletePendingMedia(draft.id,path,draft.content._pendingUploads?.[path]).catch(()=>{});delete draft.content._pendingUploads?.[path];
      setByPath(draft.content, path, '');
      persist(); paintCanvas(); repaintProps();
    });
  });
}

/**
 * Optimistic image upload: show local blob URL immediately, then swap to the
 * hosted URL once storage responds. If the upload fails, keep the local URL
 * (with a `_local: true` marker) so the user still sees the photo.
 *
 * @param {File} file
 * @param {object} draft
 * @param {'hero'|'gallery'} preset
 * @param {{path?: string, setPath?: boolean}} [opts] when setPath=true, treat as a single-path slot
 */
async function uploadWithLocalPreview(file, draft, preset, opts = {}) {
  const uploadId=crypto.randomUUID();
  const localUrl = URL.createObjectURL(file);
  const placeholder = {
    url: localUrl,
    _local: true,
    _uploadId: uploadId,
    thumbUrl: localUrl,
    provider: 'local',
    width: null,
    height: null,
  };

  if (opts.setPath && opts.path) {
    const previous = getByPath(draft.content, opts.path);
    if (String(previous).startsWith('blob:')) URL.revokeObjectURL(previous);
    setByPath(draft.content, opts.path, localUrl);
    if (!draft.content._pendingUploads) draft.content._pendingUploads = {};
    draft.content._pendingUploads[opts.path] = uploadId;
  } else {
    draft.content.gallery.push({ ...placeholder });
    if (!draft.content._pendingUploads) draft.content._pendingUploads = {};
    draft.content._pendingUploads[`gallery.${uploadId}`] = uploadId;
  }

  opts.onLocal?.(localUrl);
  const pendingPath=opts.setPath ? opts.path : `gallery.${uploadId}`;
  try {await savePendingMedia(draft.id,pendingPath,file,preset,uploadId);}catch{toast('Penyimpanan foto lokal penuh. Biarkan halaman terbuka sampai upload selesai.',{type:'error'});}
  saveDraft(draft);

  try {
    await saveInvitation(draft);
    const hosted = await uploadImage(file, { preset, invitationId:draft.id, name: `${draft.id}-${preset}-${Date.now()}` });
    if (opts.setPath && opts.path) {
      if(draft.content._pendingUploads?.[opts.path]===uploadId){setByPath(draft.content, opts.path, hosted.url);delete draft.content._pendingUploads?.[opts.path];}
    } else {
      // find by local URL and replace
      const i = draft.content.gallery.findIndex((p) => p.url === localUrl);
      if (i >= 0) {
        draft.content.gallery[i] = { ...hosted, _local: false };
        delete draft.content._pendingUploads?.[`gallery.${uploadId}`];
      }
    }
    await deletePendingMedia(draft.id,pendingPath,uploadId).catch(()=>{});
    URL.revokeObjectURL(localUrl);
  } catch (err) {
    console.warn('[upload] gagal, foto tetap tersimpan lokal', err);
    toast(err.message || 'Foto belum diunggah. Salinan tersimpan di perangkat untuk dicoba kembali.',{type:'error'});
    // keep local URL; user sees a toast via caller if desired

  }
}

function getByPath(obj, path) {
  return path.split('.').reduce((cur, k) => (cur == null ? cur : cur[k]), obj);
}

function setByPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (cur[k] == null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    cur = cur[k];
  }
  cur[parts.at(-1)] = value;
}

function applyAssistantDraft(draft, suggestion = {}) {
  const content = draft.content;
  const putIfEmpty = (path, value) => {
    if (!String(value || '').trim()) return;
    if (!String(getByPath(content, path) || '').trim()) setByPath(content, path, value);
  };
  putIfEmpty('coverEyebrow', suggestion.coverEyebrow);
  putIfEmpty('welcomeMessage', suggestion.welcomeMessage);
  putIfEmpty('closingMessage', suggestion.closingMessage);
  putIfEmpty('quoteSettings.text', suggestion.quoteSettings?.text);
  putIfEmpty('quoteSettings.source', suggestion.quoteSettings?.source);
  putIfEmpty('infoSettings.dressCode', suggestion.infoSettings?.dressCode);
  putIfEmpty('infoSettings.access', suggestion.infoSettings?.access);
  putIfEmpty('infoSettings.notes', suggestion.infoSettings?.notes);
  const enable = (id) => {
    const section = draft.sections?.find((item) => item.id === id);
    if (section) section.enabled = true;
  };
  if (suggestion.quoteSettings?.text) enable('quote');
  if (suggestion.infoSettings?.dressCode || suggestion.infoSettings?.access || suggestion.infoSettings?.notes) enable('info');
  if (Array.isArray(suggestion.story) && !content.story?.length) content.story = suggestion.story.filter((item) => item?.title || item?.text);
  if (Array.isArray(content.story) && Array.isArray(suggestion.story)) {
    content.story.forEach((item, index) => {
      if (!item.text && suggestion.story[index]?.text) item.text = suggestion.story[index].text;
    });
    if (content.story.some((item) => item.text)) enable('story');
  }
}

/* ---------- Publish + share flow (Phase 3/5) ---------- */

function publishChecklist(draft) {
  const c = draft.content;
  return [
    { ok: Boolean(c.groom?.name && c.bride?.name), label: 'Nama mempelai terisi' },
    { ok: Boolean(c.weddingDate), label: 'Tanggal pernikahan terisi' },
    { ok: (c.events || []).some((e) => e.title && e.date), label: 'Minimal satu acara lengkap' },
    { ok: Boolean(c.coverImage), label: 'Foto sampul dipilih', warnOnly: true },
  ];
}

async function publishFlow(state, { persist, saveStatus }) {
  const draft = state.draft;
  if (JSON.stringify(draft.content).includes('blob:') || Object.values(draft.content._pendingUploads || {}).some(Boolean)) {
    toast('Tunggu upload selesai atau pilih kembali foto yang gagal sebelum publikasi.',{type:'error'});return;
  }
  let payment;
  try { payment = await resolvePaymentOrder(draft); } catch(error) { toast(error.message,{type:'error'});return; }
  if (!payment || payment.status !== 'active' || (payment.expiresAt && payment.expiresAt <= Date.now())) {
    openModal({
      title: 'Aktifkan sebelum tayang',
      body: `
        <p>Desain dan isi undangan kalian sudah aman. Aktifkan paketnya agar tautan publik bisa dibuka oleh tamu.</p>
        <p class="bprops__hint">Draft editor tidak akan hilang saat kalian melanjutkan ke pembayaran.</p>`,
      actions: [
        { label: 'Nanti Dulu' },
        { label: 'Lanjut Pembayaran', kind: 'primary', onClick: () => navigate(`/checkout/${draft.id}`) },
      ],
    });
    return;
  }
  const checks = publishChecklist(draft);
  const blocking = checks.filter((c) => !c.ok && !c.warnOnly);

  openModal({
    title: 'Siap Tayang?',
    body: `
      <ul class="publish-checks">
        ${checks.map((c) => `<li class="${c.ok ? 'ok' : c.warnOnly ? 'warn' : 'bad'}">${c.ok ? '✓' : c.warnOnly ? '△' : '✕'} ${c.label}</li>`).join('')}
        ${blocking.length ? '<p class="bprops__hint">Lengkapi dulu yang bertanda ✕ sebelum tayang.</p>' : ''}
        <p class="bprops__hint">Siapapun yang punya tautan bisa buka undangan ini.</p>
      </ul>`,
    actions: [
      { label: 'Kembali Edit' },
      {
        label: blocking.length ? 'Belum Lengkap' : 'Tayangkan Sekarang',
        kind: 'primary',
        closeOnClick: false,
        onClick: async (close) => {
          if (blocking.length) return;
          const btns = document.querySelectorAll('.env-modal__actions .btn');
          btns[btns.length - 1].textContent = 'Menyiapkan...';
          saveStatus.textContent = 'Menyimpan ke cloud...';
          try {
            await saveInvitation(draft);
            const res = await saveInvitation({...draft,status:'published'});
            if (!res.cloud) throw new Error('cloud-unavailable');
            Object.assign(draft,res.saved || {},{status:'published'});
            saveDraft(draft,{synced:true});
            saveStatus.textContent = 'Sudah tayang';
          } catch(error) {
            saveStatus.textContent = 'Publikasi belum berhasil';
            close();
            toast('Undangan belum dapat dipublikasikan. Periksa koneksi dan aktivasi paket, lalu coba kembali.',{type:'error'});
            return;
          }
          analyticsEvents.publishInvitation();
          close();
          showShareModal(state, { cloud:true });
        },
      },
    ],
  });
}

function showShareModal(state, { cloud }) {
  const draft = state.draft;
  const url = invitationUrl(draft.id);
  const msg = whatsappMessage({
    groomName: draft.content.groom?.name,
    brideName: draft.content.bride?.name,
    url,
  });

  openModal({
    title: 'Undangan sudah tayang',
    body: `
      ${cloud ? '' : '<p class="bprops__hint">Undangan belum tersinkron. Coba publikasikan kembali sebelum membagikan tautan.</p>'}
      <div class="share-link-box">
        <input readonly value="${url}" data-share-url/>
        <button type="button" class="btn btn--ghost btn--sm" data-copy-link>Salin</button>
      </div>
      <div class="share-actions">
        <a class="btn btn--primary btn--sm" target="_blank" rel="noopener" href="${whatsappUrl(msg)}" data-share-wa>Kirim via WhatsApp</a>
        <button type="button" class="btn btn--ghost btn--sm" data-share-native>Bagikan Lainnya</button>
      </div>
      <a href="/invite/${draft.id}" data-link class="text-link">Buka undangan ${icon('arrowRight',{size:16})}</a>`,
    actions: [{ label: 'Selesai', kind: 'primary' }],
  });

  document.querySelector('[data-copy-link]')?.addEventListener('click', async () => {
    const ok = await copyToClipboard(url);
    toast(ok ? 'Tautan tersalin' : 'Gagal menyalin', { type: ok ? 'success' : 'error' });
    if (ok) analyticsEvents.shareUrl();
  });
  document.querySelector('[data-share-wa]')?.addEventListener('click', () => analyticsEvents.shareWhatsapp());
  document.querySelector('[data-share-native]')?.addEventListener('click', async () => {
    const res = await nativeShare({ title: `${draft.content.groom?.name || ''} & ${draft.content.bride?.name || ''}`, text: msg, url });
    if (res === 'unsupported') toast('Bagikan lewat tombol Salin tautan.');
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function escapeAttr(s) {
  return escapeHtml(s);
}
