import {firestoreRoot} from '../_lib/firebase-admin.js';

export async function onRequestGet(context) {
 const {request, env, params, waitUntil} = context;
 try {
  const key = String(params.key || '');
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key) || !env.INVITATION_MEDIA) {
   return new Response('Not found', {status: 404});
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)env_media=([^;]+)/)?.[1];
  const cacheKey = new Request(request.url, {method: 'GET'});

  if (cache && !cookie) {
   const cached = await cache.match(cacheKey);
   if (cached) return cached;
  }

  const metadata = await env.INVITATION_MEDIA.head(key);
  if (!metadata) return new Response('Not found', {status: 404});

  const etag = metadata.httpEtag;
  if (etag && request.headers.get('if-none-match') === etag) {
   return new Response(null, {status: 304, headers: {'etag': etag, 'cache-control': 'public, max-age=86400'}});
  }

  const id = metadata.customMetadata?.invitationId;
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id || '')) return new Response('Not found', {status: 404});

  const endpoint = `${firestoreRoot(env)}/invitations/${id}`;
  let result = await fetch(endpoint, {signal: AbortSignal.timeout(8000)});
  let isDraft = false;

  if (!result.ok) {
   if (!cookie) return new Response('Not found', {status: 404});
   isDraft = true;
   result = await fetch(endpoint, {
    headers: {authorization: `Bearer ${decodeURIComponent(cookie)}`},
    signal: AbortSignal.timeout(8000)
   });
   if (!result.ok) return new Response('Not found', {status: 404});
  }

  const document = await result.json();
  if (document.fields?.status?.stringValue === 'deleting') return new Response('Not found', {status: 404});

  const object = await env.INVITATION_MEDIA.get(key);
  if (!object) return new Response('Not found', {status: 404});

  const isPublic = !isDraft && document.fields?.status?.stringValue === 'published';
  const headers = new Headers({
   'x-content-type-options': 'nosniff',
   'cache-control': isPublic
     ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
     : 'private, no-cache, no-store',
  });
  if (!isPublic) headers.set('vary', 'Cookie');
  object.writeHttpMetadata(headers);
  if (object.httpEtag) headers.set('etag', object.httpEtag);

  const response = new Response(object.body, {headers});
  if (cache && isPublic && request.method === 'GET') {
   const clone = response.clone();
   if (waitUntil) waitUntil(cache.put(cacheKey, clone));
   else cache.put(cacheKey, clone).catch(() => {});
  }
  return response;
 } catch {
  return new Response('Media unavailable', {status: 503});
 }
}
