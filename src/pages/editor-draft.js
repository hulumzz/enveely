import { DEFAULT_SECTIONS } from '../engine/renderer.js';

// Shared by both editor preview surfaces; no example guest name is saved.
const VISIBILITY_FIELDS = {
  rsvp: 'rsvpSettings.enabled', gift: 'giftSettings.enabled',
  wishes: 'wishesEnabled', music: 'musicSettings.enabled',
};


const EDITABLE_SECTIONS = [
  'cover', 'welcome', 'couple', 'parents', 'quote', 'event', 'countdown',
  'story', 'gallery', 'map', 'info', 'rsvp', 'gift', 'wishes', 'music', 'closing',
];

// Old drafts sometimes contain only the originally enabled parts. Keep their
// order and visibility, but expose missing forms so those parts can be added.
export function ensureEditorSections(draft) {
  if (!draft.sections?.length) draft.sections = DEFAULT_SECTIONS.map(id => ({ id, enabled: true }));
  for (const id of EDITABLE_SECTIONS) {
    if (!draft.sections.some(section => section.id === id)) {
      draft.sections.push({ id, enabled: id === 'music' && Boolean(draft.content.musicSettings?.enabled) });
    }
  }
}

export function editorPreviewDraft(draft, { inline = false } = {}) {
  const content = draft.content.guestGreeting && !draft.content.guestName
    ? { ...draft.content, guestName: 'Nama Tamu' } : draft.content;
  return { ...draft, content, status: 'draft', _draft: true, _editor: inline };
}

export function sectionForVisibilityField(path) {
  return Object.keys(VISIBILITY_FIELDS).find(id => VISIBILITY_FIELDS[id] === path);
}

export function sectionIsVisible(draft, section) {
  if (!section) return false;
  const { content } = draft;
  // The public music player depends on its own setting, not section order.
  if (section.id === 'music') return Boolean(content.musicSettings?.enabled);
  if (section.enabled === false) return false;
  if (section.id === 'rsvp') return content.rsvpSettings?.enabled !== false;
  if (section.id === 'wishes') return content.wishesEnabled !== false;
  if (section.id === 'gift') return Boolean(content.giftSettings?.enabled);
  return true;
}

export function updateSectionVisibility(draft, section, enabled) {
  section.enabled = enabled;
  const path = VISIBILITY_FIELDS[section.id];
  if (!path) return;
  const [key, property] = path.split('.');
  if (property) draft.content[key] = { ...draft.content[key], [property]: enabled };
  else draft.content[key] = enabled;
}
