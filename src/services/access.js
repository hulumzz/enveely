import { getCurrentUser, getAuthToken } from './auth.js';
import { navigate } from '../router.js';
import { renderPage, setShellUser } from '../ui/app-shell.js';

let cachedAdminUid = '';
let cachedIsAdmin = false;

export async function checkAdminStatus(force = false) {
  const user = await getCurrentUser();
  if (!user) {
    cachedAdminUid = '';
    cachedIsAdmin = false;
    return false;
  }
  if (!force && cachedAdminUid === user.uid) return cachedIsAdmin;
  try {
    const token = await getAuthToken();
    if (!token) return false;
    const response = await fetch('/api/account', { headers: { authorization: `Bearer ${token}` } });
    if (!response.ok) return false;
    const data = await response.json();
    cachedAdminUid = user.uid;
    cachedIsAdmin = data.admin === true;
    return cachedIsAdmin;
  } catch {
    return false;
  }
}

export function clearAdminCache() {
  cachedAdminUid = '';
  cachedIsAdmin = false;
}

function safeReturnPath(path) {
  const value = String(path || '');
  return value.startsWith('/') && !value.startsWith('//') ? value : '/dashboard';
}

export async function requireAuthenticated(render, returnTo = `${location.pathname}${location.search}`) {
  const expectedPath = safeReturnPath(returnTo);
  renderPage(`
    <section class="auth-gate" aria-live="polite">
      <span class="auth-gate__mark">E</span>
      <p>Memuat akunmu&hellip;</p>
    </section>
  `);
  const user = await getCurrentUser();
  if (`${location.pathname}${location.search}` !== expectedPath) return null;
  if (!user) {
    const next = encodeURIComponent(expectedPath);
    navigate(`/login?next=${next}`, { replace: true });
    return null;
  }
  setShellUser(user);
  await render(user);
  return user;
}

export async function requireAdmin(render, returnTo = `${location.pathname}${location.search}`) {
  const expectedPath = safeReturnPath(returnTo);
  renderPage(`
    <section class="auth-gate" aria-live="polite">
      <span class="auth-gate__mark">🛡️</span>
      <p>Memeriksa izin pengelola&hellip;</p>
    </section>
  `);
  const user = await getCurrentUser();
  if (`${location.pathname}${location.search}` !== expectedPath) return null;
  if (!user) {
    const next = encodeURIComponent(expectedPath);
    navigate(`/login?next=${next}`, { replace: true });
    return null;
  }
  const isAdmin = await checkAdminStatus();
  if (!isAdmin) {
    renderPage(`
      <section class="admin-workspace" style="min-height: calc(100vh - var(--navbar-h)); display: grid; place-items: center; padding: 40px 16px;">
        <div class="admin-denied" style="max-width: 480px; width: 100%; padding: 32px; background: #fff; border: 1px solid var(--border); border-radius: var(--radius-xl); text-align: center; display: grid; gap: 16px; justify-items: center;">
          <span style="font-size: 2.4rem;">🛡️</span>
          <h2 style="font-size: 1.6rem; margin: 0;">Akses Khusus Pengelola</h2>
          <p style="color: var(--text-soft); font-size: 0.88rem; margin: 0; line-height: 1.5;">Akun Anda (${user.email || 'pengguna'}) tidak memiliki hak akses administrator Enveely.</p>
          <a href="/dashboard" data-link class="btn btn--primary btn--sm" style="margin-top: 8px;">Kembali ke Dashboard</a>
        </div>
      </section>
    `);
    return null;
  }
  setShellUser(user);
  await render(user);
  return user;
}

export function resolveSafeNext(query, fallback = '/dashboard') {
  const next = query?.get('next') || '';
  return next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}
