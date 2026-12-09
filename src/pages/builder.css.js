// Enveely — Builder styles (exported as a JS string so the builder page can
// inject them scoped with the page; keeps Product UI CSS out of the main
// bundle for visitors who never open the editor).

export const builderCss = `
.builder {
  display: grid;
  grid-template-columns: 210px minmax(0,1fr) 320px;
  grid-template-rows: auto minmax(0,1fr);
  grid-template-areas:
    "top top top"
    "nav canvas props";
  height: calc(100dvh - var(--navbar-h));
  background: linear-gradient(180deg, var(--surface) 0%, var(--surface-soft) 100%);
}

/* ---------- Top bar ---------- */
.builder__top {
  grid-area: top;
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  padding: var(--sp-3) var(--sp-5);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  z-index: 5;
}
.builder__logo {
  font-family: var(--font-display);
  letter-spacing: 0.14em;
  text-decoration: none;
  color: var(--text);
  font-size: 1.15rem;
}
.builder__title {
  font-size: var(--fs-body-s);
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 280px;
}
.builder__save {
  font-size: var(--fs-caption);
  color: var(--success);
  min-width: 110px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.builder__save::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 22%, transparent);
}
.builder__top-actions {
  margin-inline-start: auto;
  display: flex;
  gap: var(--sp-2);
}
.btn--ai { background: #2d2520; color: #f8efe7; border-color: #2d2520; }
.btn--ai:hover { background: #4a392f; border-color: #4a392f; }

/* ---------- Section navigator (kiri) ---------- */
.builder__nav {
  grid-area: nav;
  overflow-y: auto;
  padding: var(--sp-5) var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-right: 1px solid var(--border);
  background: var(--surface);
}
.builder__nav-head {
  font-family: var(--font-sans);
  font-size: var(--fs-caption);
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: var(--sp-3);
  padding-inline: var(--sp-2);
}
.bnav__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-3);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  font-size: var(--fs-body-s);
  color: var(--text-soft);
  cursor: pointer;
  text-align: left;
  font-weight: 500;
  transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease, transform 160ms ease;
}
.bnav__item:hover { background: var(--surface-soft); color: var(--text); transform: translateX(2px); }
.bnav__item.is-active {
  background: linear-gradient(95deg, var(--accent-soft) 0%, transparent 100%);
  color: var(--accent);
  font-weight: 700;
  border-color: color-mix(in srgb, var(--accent) 30%, transparent);
  padding-inline-start: var(--sp-4);
}
.bnav__item.is-active::before {
  content: '';
  width: 4px;
  height: 18px;
  border-radius: 2px;
  background: var(--accent);
  margin-inline-start: -10px;
}
.bnav__item.is-off { opacity: 0.45; text-decoration: line-through; }
.bnav__eye {
  font-size: 0.85rem;
  opacity: 0.7;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  transition: background 160ms ease;
}
.bnav__eye:hover { background: var(--surface); opacity: 1; }

/* ---------- Canvas ---------- */
.builder__canvas-wrap {
  grid-area: canvas;
  overflow: auto;
  padding: var(--sp-6);
  display: grid;
  align-content: start;
  background:
    radial-gradient(60% 40% at 50% 0%, rgba(193, 163, 122, 0.12), transparent),
    repeating-linear-gradient(45deg, transparent 0 12px, rgba(0,0,0,0.012) 12px 24px);
}
.builder__canvas {
  margin-inline: auto;
  width: 100%;
  max-width: 440px;
}
.builder__frame {
  border-radius: var(--radius-xl);
  box-shadow: 0 28px 80px rgba(39, 35, 33, 0.16);
  overflow: hidden;
  background: #fff;
  position: relative;
}
.builder__frame::before {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: var(--radius-xl);
  background: linear-gradient(180deg, transparent, rgba(193, 163, 122, 0.18));
  z-index: -1;
  filter: blur(20px);
}

/* Selected section highlight inside the live invitation */
.builder__device .sec {
  cursor: pointer;
  transition: box-shadow 160ms ease, outline 160ms ease;
  outline: 0 dashed transparent;
  outline-offset: -6px;
}
.builder__device .sec:hover {
  box-shadow: inset 0 0 0 2px rgba(139, 111, 90, 0.32);
}

/* ---------- Property panel (kanan) ---------- */
.builder__props {
  grid-area: props;
  overflow-y: auto;
  padding: var(--sp-5);
  border-left: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.builder__props-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--border);
}
.builder__props-head-icon {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background: var(--accent-soft);
  color: var(--accent);
  display: grid;
  place-items: center;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 700;
}
.builder__props-head-text {
  display: grid;
  gap: 2px;
}
.builder__props-head-text strong {
  font-size: var(--fs-body-s);
  color: var(--text);
  font-weight: 700;
  letter-spacing: 0.02em;
}
.builder__props-head-text small {
  font-size: var(--fs-caption);
  color: var(--muted);
}
.builder__props-ai { margin-left: auto; color: var(--accent); font-size: .68rem; text-align: right; max-width: 110px; line-height: 1.35; }

.bprops__group {
  display: grid;
  gap: var(--sp-3);
  padding: var(--sp-4);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}
.bprops__group + .bprops__group { margin-top: 0; }

.bprops__title {
  font-family: var(--font-sans);
  font-size: var(--fs-body-s);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.bprops__title::before {
  content: '';
  width: 4px;
  height: 16px;
  background: var(--accent);
  border-radius: 2px;
}
.bprops__hint {
  font-size: var(--fs-caption);
  color: var(--muted);
  background: var(--surface);
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border: 1px dashed var(--border);
  line-height: 1.55;
}
.bprops__sep { border: 0; border-top: 1px dashed var(--border); margin-block: var(--sp-2); }

/* Fields */
.fld-ui { display: grid; gap: 6px; font-size: var(--fs-body-s); }
.fld-ui > span {
  color: var(--text-soft);
  font-weight: 600;
  font-size: var(--fs-body-s);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.fld-ui input,
.fld-ui textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--border);
  background: var(--surface);
  font: inherit;
  color: var(--text);
  transition: border-color 180ms ease, box-shadow 180ms ease;
}
.field-suggest { justify-self: start; padding: 0; border: 0; background: transparent; color: var(--accent); font: inherit; font-size: .72rem; cursor: pointer; }
.field-suggest:hover { text-decoration: underline; text-underline-offset: 3px; }
.field-suggest:disabled { color: var(--muted); cursor: wait; text-decoration: none; }
.fld-ui input:hover,
.fld-ui textarea:hover {
  border-color: color-mix(in srgb, var(--accent) 35%, var(--border));
}
.fld-ui input:focus-visible,
.fld-ui textarea:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}
.fld-ui--sm input { padding: 8px 10px; }
.form-row { display: grid; gap: var(--sp-3); }
.form-row--2 { grid-template-columns: 1fr 1fr; }
.text-link {
  background: none;
  border: 0;
  padding: 0;
  color: var(--accent);
  font-size: var(--fs-caption);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Photo slot control — lebih besar dan intuitif */
.photo-slot {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  background: var(--surface);
  border: 1.5px dashed var(--border);
  border-radius: var(--radius-md);
  transition: border-color 180ms ease, background 180ms ease;
}
.photo-slot:hover {
  border-color: var(--accent);
  background: var(--surface);
}
.photo-slot__thumb {
  width: 56px;
  height: 56px;
  border-radius: var(--radius-md);
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  font-size: 0.7rem;
  color: var(--muted);
  flex: none;
}
.photo-slot__thumb img { width: 100%; height: 100%; object-fit: cover; }
.photo-slot__actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}
.upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: var(--fs-caption);
  font-weight: 600;
  cursor: pointer;
  transition: all 160ms ease;
  width: 100%;
}
.upload-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.upload-btn--primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.upload-btn--primary:hover { filter: brightness(1.05); color: #fff; }
.upload-btn.is-busy { opacity: 0.6; pointer-events: none; }

/* Events editor */
.bevents {
  display: grid;
  gap: var(--sp-4);
}
.bevent {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: var(--sp-4);
  display: grid;
  gap: var(--sp-3);
  background: var(--surface);
  position: relative;
}
.bevent::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 4%, transparent) 0%, transparent 50%);
  pointer-events: none;
}
.bevent > * { position: relative; }
.bevent__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--sp-2);
  border-bottom: 1px dashed var(--border);
}
.bevent__head strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
}
.icon-btn {
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--muted);
  font-size: 0.85rem;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  transition: background 160ms ease, color 160ms ease;
}
.icon-btn:hover {
  background: color-mix(in srgb, var(--error) 12%, transparent);
  color: var(--error);
}
.bevent-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: var(--sp-3);
  border: 1.5px dashed var(--border);
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-soft);
  font-weight: 600;
  cursor: pointer;
  transition: all 160ms ease;
  width: 100%;
}
.bevent-add:hover {
  border-color: var(--accent);
  border-style: solid;
  background: var(--accent-soft);
  color: var(--accent);
}

/* Gallery manager */
.bgallery {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--sp-2);
}
.bgallery__meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font-size: var(--fs-caption);
  color: var(--muted);
}
.bgallery__meta strong { color: var(--accent); letter-spacing: .03em; }
.bgallery__item {
  position: relative;
  aspect-ratio: 1;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid var(--border);
}
.bgallery__item img { width: 100%; height: 100%; object-fit: cover; }
.bgallery .icon-btn--danger {
  position: absolute;
  top: 4px;
  right: 4px;
  background: rgba(255, 255, 255, 0.95);
  color: var(--error);
  border-radius: var(--radius-pill);
  font-size: 0.7rem;
  padding: 4px 8px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}
.upload-drop {
  grid-column: 1 / -1;
  display: grid;
  place-items: center;
  gap: 6px;
  padding: var(--sp-6);
  border: 1.5px dashed var(--border);
  border-radius: var(--radius-md);
  color: var(--text-soft);
  font-size: var(--fs-body-s);
  font-weight: 600;
  cursor: pointer;
  transition: all 200ms ease;
  background: var(--surface);
}
.upload-drop:hover {
  border-color: var(--accent);
  border-style: solid;
  background: var(--accent-soft);
  color: var(--accent);
  transform: translateY(-2px);
}
.upload-drop strong {
  display: block;
  font-size: var(--fs-body-s);
}
.upload-drop small {
  font-weight: 400;
  font-size: var(--fs-caption);
  color: var(--muted);
}
.upload-drop.is-busy {
  opacity: 0.6;
  pointer-events: none;
}

/* Story items (list editor) */
.bstory { display: grid; gap: var(--sp-3); }
.bstory__item {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: var(--sp-4);
  display: grid;
  gap: var(--sp-3);
  background: var(--surface);
}
.bstory__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--sp-2);
  border-bottom: 1px dashed var(--border);
}
.bstory__head strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
}

/* Gift accounts (list editor) */
.bgift-accounts { display: grid; gap: var(--sp-3); }
.bgift-account {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: var(--sp-4);
  display: grid;
  gap: var(--sp-2);
  background: var(--surface);
}
.bgift-account__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--sp-2);
  border-bottom: 1px dashed var(--border);
}
.bgift-account__head strong {
  font-family: var(--font-display);
  font-size: 1rem;
}

/* Textarea inputs (welcome/closing/story) */
.fld-ui textarea {
  resize: vertical;
  min-height: 76px;
  line-height: 1.5;
}

/* Local-preview badge in builder (status panel / canvas) */
.bgallery__item { position: relative; }
.bgallery__item .bgallery__uploading {
  position: absolute;
  inset: auto 4px 4px auto;
  background: rgba(39, 35, 33, 0.78);
  color: #fff;
  font-size: 0.65rem;
  letter-spacing: 0.06em;
  padding: 3px 8px;
  border-radius: var(--radius-pill);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.bgallery__item .bgallery__uploading::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--warning, #f0a500);
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}

/* Toggle row for checkboxes */
.fld-ui--check {
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: border-color 160ms ease;
}
.fld-ui--check:hover { border-color: var(--accent); }
.fld-ui--check input {
  width: 36px;
  height: 20px;
  appearance: none;
  -webkit-appearance: none;
  background: var(--border);
  border-radius: var(--radius-pill);
  position: relative;
  cursor: pointer;
  transition: background 200ms ease;
}
.fld-ui--check input::before {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  transition: transform 200ms var(--ease-out);
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}
.fld-ui--check input:checked {
  background: var(--accent);
}
.fld-ui--check input:checked::before {
  transform: translateX(16px);
}
.fld-ui--check > span {
  font-weight: 600;
  color: var(--text);
}

/* Publish checklist + share modal extras */
.publish-checks {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}
.publish-checks li {
  font-size: var(--fs-body-s);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px solid var(--border);
}
.publish-checks li.ok { border-color: color-mix(in srgb, var(--success) 40%, var(--border)); color: var(--success); }
.publish-checks li.warn { border-color: color-mix(in srgb, var(--warning) 40%, var(--border)); color: var(--warning); }
.publish-checks li.bad { border-color: color-mix(in srgb, var(--error) 40%, var(--border)); color: var(--error); }
.publish-checks li.ok::before,
.publish-checks li.warn::before,
.publish-checks li.bad::before {
  content: '';
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: currentColor;
  flex: none;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  font-weight: 700;
  color: #fff;
}
.publish-checks li.ok::before { content: '✓'; }
.publish-checks li.warn::before { content: '!'; }
.publish-checks li.bad::before { content: '✕'; }

.share-actions { display: flex; flex-wrap: wrap; gap: var(--sp-2); }

/* ---------- Responsive builder ---------- */
@media (max-width: 1200px) {
  .builder {
    grid-template-columns: 180px minmax(0,1fr) 300px;
  }
}
@media (max-width: 1024px) {
  .builder {
    grid-template-columns: 150px minmax(0,1fr) 280px;
  }
  .builder__nav { padding: var(--sp-4) var(--sp-2); }
  .bnav__item { padding-inline: var(--sp-2); justify-content: center; }
  .bnav__item span:first-child { display: inline; }
  .bnav__item.is-active::before { display: none; }
  .builder__nav-head { text-align: center; font-size: 0.65rem; }
}
.builder > * { min-width:0; min-height:0; }
.builder__canvas-wrap { overscroll-behavior:contain; padding:16px; }
.builder__device { container-type:inline-size; }
.builder__device .inv { --inv-vw:1cqi; }
.builder__device :is(.inv-nav,.music-float,.inv-lightbox) { display:none; }
.builder__device :is(a,button,input,textarea,select) { pointer-events:none; }
.builder__top { flex-wrap:wrap; gap:10px; }
.builder__title { min-width:0; }
.builder__props,.builder__nav { overscroll-behavior:contain; }
.bnav__item span:first-child { overflow-wrap:anywhere; }
/* Editor chrome. Keep invitation styles untouched. */
.is-workspace .builder { grid-template-columns: 152px minmax(0,1fr) minmax(280px,350px); }
.is-workspace .builder__top { padding: 6px clamp(10px,1.5vw,20px); gap: 6px 12px; }
.is-workspace .builder__title { font-size: .875rem; max-width: 36ch; }
.builder__save { font-size: .75rem; min-width: 0; }
.builder__top-actions .btn { min-height: 38px; white-space: nowrap; font-size: .75rem; }
.builder__section-list { display: grid; gap: 3px; min-width: 0; }
.bnav__row { display: flex; align-items: center; gap: 2px; min-width: 0; border: 1px solid transparent; border-radius: 9px; }
.bnav__row.is-active { border-color: #c9dce8; background: #eaf2f7; }
.bnav__row.is-off :is(.bnav__item,.bnav__toggle) { color: #59626b; }
.is-workspace .bnav__row .bnav__item {
  flex: 1; min-width: 0; display: block; padding: 6px 8px; text-align: left; font-size: .8125rem;
  background: none; border: 0; border-radius: 7px; transform: none; min-height: 40px; line-height: 1.3;
}
.bnav__row .bnav__item.is-active::before { display: none; }
.bnav__row .bnav__item:hover { background-color: #eff4f7; }
.bnav__toggle {
  flex: none; display: inline-grid; place-items: center; min-width: 36px; min-height: 40px;
  padding: 0 6px; color: #315b70; background: transparent; border: 0; border-radius: 7px; cursor: pointer;
}
.bnav__toggle[hidden], .bnav__toggle--mobile { display: none; }
.bnav__toggle:hover { background: #e9f1f6; }
.bnav__toggle[aria-pressed='false'] { color: #5d646c; }
.builder__suggest-all {
  align-self: start; justify-self: start; min-height: 38px; background: none; color: #315b70;
  border: 0; font: inherit; font-size: .8125rem; padding: 7px 8px; text-align: left; cursor: pointer;
}
.builder__suggest-all:hover { text-decoration: underline; text-underline-offset: 3px; }
.builder__suggest-all:disabled { cursor: wait; color: var(--muted); }
.builder :is(button,select,a):focus-visible { outline: 2px solid #316585; outline-offset: 2px; }
.is-workspace .builder__props { padding: 12px; gap: 11px; }
.builder__props-head { padding: 0 0 8px; }
.is-workspace .builder__props .builder__props-heading {
  margin: 0; font: 680 clamp(.9375rem,1.3vw,1.0625rem)/1.25 var(--font-sans); color: #243a49; letter-spacing: -.02em;
}
.builder__props-head-icon { flex: none; width: 27px; height: 27px; }
.builder .bprops__group {
  background: transparent; border: 0; padding: 0; border-radius: 0; gap: 10px; min-width: 0;
}
.builder .bprops__hint {
  margin: 0; border: 0; background: transparent; padding: 0; font-size: .8125rem; line-height: 1.5; color: #52626c;
}
.builder .fld-ui { min-width: 0; gap: 4px; }
.builder .fld-ui > :is(label,span) { font-size: .8125rem; color: #303e48; font-weight: 600; }
.builder .fld-ui :is(input:not([type=checkbox], [type=file]),textarea) {
  min-width: 0; min-height: 44px; border-width: 1px; font-size: .9375rem; line-height: 1.4; padding: 7px 9px;
}
.builder .fld-ui textarea { min-height: 92px; resize: vertical; }
.builder .fld-ui textarea[rows='2'] { min-height: 67px; }
.builder .field-suggest { min-height: 34px; font-size: .8125rem; }
.builder .form-row--2 { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; }
.builder .bevent,.builder .bstory__item,.builder .bgift-account { border: 1px solid #dce5ed; border-radius: 12px; padding: 10px; min-width: 0; }
.builder :is(.bevent__head,.bstory__head,.bgift-account__head) strong { font: 680 .9375rem/1.35 var(--font-sans); overflow-wrap: anywhere; }
.builder .bevent-add { min-height: 44px; }
.builder .bevent__head button { min-width: 36px; min-height: 36px; }
.builder__canvas-wrap { overflow-anchor: none; }
.builder__device .sec.is-editor-selected { outline: 2px solid #62869e; outline-offset: -3px; }
.builder__preview-note { margin: 0 auto 8px; width: min(100%,440px); padding: 8px 10px; background: white; color: #46535e; font-size: .8125rem; border-radius: 8px; }
.builder__preview-note[hidden] { display: none; }
.builder .builder__file-input {
  position: absolute; inline-size: 1px; block-size: 1px; padding: 0;
  overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
.builder :is(.upload-btn,.upload-drop):focus-within { outline: 2px solid #316585; outline-offset: 2px; }

@media(max-width:1180px) and (min-width:901px) {
  .is-workspace .builder { grid-template-columns: 128px minmax(0,1fr) minmax(264px,300px); }
}
/* Live preview stays separate from the scrollable form. No second canvas. */
.builder__preview { grid-area: canvas; display: grid; grid-template-rows: auto minmax(0, 1fr); background: #edf2f6; }
.builder__preview-bar {
  display: flex; justify-content: space-between; align-items: center; gap: 6px;
  min-height: 32px; padding: 0 10px; border-bottom: 1px solid #dce5ed;
  background: #f7f9fb; color: #3b5566; font-size: .75rem; font-weight: 650;
}
.builder__preview-bar span { display: inline-flex; align-items: center; gap: 6px; }
.builder__preview-toggle {
  display: none; padding: 0 8px; min-height: 38px; border: 0; background: none;
  color: #28546e; font: inherit; cursor: pointer;
}
.builder__preview .builder__canvas-wrap {
  grid-area: auto; min-height: 0; min-width: 0; overscroll-behavior: contain;
  scrollbar-width: thin;
}
.builder__device *, .builder__device *::before, .builder__device *::after { animation: none !important; }
.builder__frame { border-radius: 12px; box-shadow: 0 4px 14px #233c4d14; }
@media(max-width:900px) {
  .is-workspace.is-editor .workspace-topbar { height: 44px; padding: 0 10px; gap: 8px; }
  .is-workspace.is-editor .workspace-topbar .workspace-avatar { width: 28px; height: 28px; }
  .is-workspace .builder {
    grid-template-columns: minmax(0,1fr);
    grid-template-rows: auto auto minmax(0, auto) minmax(0,1fr);
    grid-template-areas: "top" "nav" "canvas" "props";
    height: calc(max(245px, var(--editor-height, 100dvh)) - 44px);
    min-height: 0;
    overflow: hidden;
  }
  .is-workspace .builder__top { position: static; flex-wrap: nowrap; gap: 7px; padding: 3px 9px; }
  .is-workspace .builder__title { max-width: none; flex: 1; font-size: .8125rem; }
  .is-workspace .builder__save { font-size: .6875rem; gap: 5px; flex: none; }
  .builder__save::before { width: 5px; height: 5px; flex: none; box-shadow: none; }
  .is-workspace .builder__top-actions { width: auto; gap: 3px; flex: none; }
  .is-workspace .builder__top-actions .btn { min-height: 38px; min-width: 38px; font-size: .75rem; padding: 4px 7px; }
  .is-workspace .builder__top-actions .btn { flex: 0 0 auto; width: auto; }
  .is-workspace .builder__top-actions [data-act=preview] { width: 38px; }
  .builder__top-actions [data-act=preview] span { display: none; }
  .builder__top-actions [data-act=preview] svg { display: block; }
  .builder__top-actions [data-act=publish] svg { display: none; }
  .builder [data-retry-media] { white-space: normal; max-width: 72px; font-size: .6875rem; padding: 3px; }
  .is-workspace .builder__nav { display: block; min-width: 0; padding: 0; overflow: hidden; border-top: 0; }
  .builder__section-list {
    display: flex; align-items: center; gap: 4px; min-width: 0;
    overflow-x: auto; overscroll-behavior-inline: contain; scrollbar-width: thin;
    scroll-padding-inline: 8px; padding: 3px 8px;
  }
  .bnav__row { flex: 0 0 auto; border: 0; border-radius: 7px; }
  .is-workspace .bnav__row .bnav__item {
    min-height: 38px; padding: 5px 8px; white-space: nowrap;
    font-size: .75rem; color: #344c5c; font-weight: 580;
  }
  .is-workspace .bnav__row .bnav__item.is-active { color: #244d65; font-weight: 720; }
  .is-workspace .bnav__row.is-off .bnav__item { color: #606c74; text-decoration: underline dotted; text-underline-offset: 4px; }
  .builder__section-list .bnav__toggle { display: none; }
  .builder .bnav__toggle--mobile:not([hidden]) {
    display: inline-grid; margin-inline-start: auto; padding: 0 8px; border: 1px solid #d3e1e9;
    font-size: .75rem; background: #fff; min-height: 36px; white-space: nowrap;
  }
  .builder .bnav__toggle--mobile[aria-pressed='true'] { background: #eaf2f7; color: #244d65; }
  .builder__suggest-all { align-self: center; flex: 0 0 auto; min-height: 38px; padding-inline: 7px; font-size: .75rem; }
  .is-workspace .builder__props { padding: 10px 10px 22px; min-height: 0; border-top: 1px solid #dce5ed; overflow: auto; overscroll-behavior: contain; }
  /* Keep inputs at 16px to avoid accidental browser zoom while typing. */
  .builder .fld-ui :is(input:not([type=checkbox], [type=file]),textarea) { font-size: 1rem; }
  .builder__preview-bar { min-height: 36px; }
  .builder__preview-toggle { display: inline-block; }
  .is-workspace .builder__preview .builder__canvas-wrap {
    height: clamp(54px, calc(var(--editor-height, 100dvh) * .34 - 57px), 250px);
    padding: 5px 7px 9px;
  }
  .builder[data-mobile-preview='hidden'] .builder__canvas-wrap { display: none; }
  .builder__preview-note { font-size: .75rem; }
}
@media(min-width:640px) and (max-width:900px) {
  .is-workspace .builder {
    grid-template-columns: minmax(0, .95fr) minmax(0,1fr);
    grid-template-rows: auto auto minmax(0,1fr);
    grid-template-areas: "top top" "nav nav" "canvas props";
  }
  .is-workspace .builder__preview .builder__canvas-wrap { height: auto; }
  .is-workspace .builder__props { border-left: 1px solid #dce5ed; }
  .is-workspace .builder[data-mobile-preview='hidden'] {
    grid-template-columns: minmax(0,1fr);
    grid-template-rows: auto auto auto minmax(0,1fr);
    grid-template-areas: "top" "nav" "canvas" "props";
  }
}
@media(max-width:360px) {
  .builder .bevent,.builder .bstory__item,.builder .bgift-account { padding: 11px; }
  .builder .form-row--2 { grid-template-columns: minmax(0,1fr); }
}
`;
