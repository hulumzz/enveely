import {json, requireFirebaseUser, isPaymentAdmin} from '../_lib/firebase-admin.js';
import {boundedJson} from '../_lib/body.js';
import {templatePlans} from '../../src/data/plans.js';

export async function onRequestGet({env}) {
  if (!env.PAYMENTS_DB) return json({prices: {}});
  try {
    const result = await env.PAYMENTS_DB.prepare('SELECT variant_id, price FROM template_pricing').all();
    const prices = {};
    for (const row of result.results || []) {
      prices[row.variant_id] = Number(row.price);
    }
    return json({prices});
  } catch {
    return json({prices: {}});
  }
}

export async function onRequestPost({request, env}) {
  try {
    const admin = await requireFirebaseUser(request, env);
    if (!isPaymentAdmin(admin, env)) return json({message: 'Akses admin diperlukan.'}, 403);
    if (!env.PAYMENTS_DB) return json({message: 'Database belum tersedia.'}, 503);

    const body = await boundedJson(request, 16384);
    const updates = body?.prices || (body?.variantId ? {[body.variantId]: body.price} : null);
    if (!updates || typeof updates !== 'object') {
      return json({message: 'Data harga tidak valid.'}, 400);
    }

    const now = new Date().toISOString();
    const statements = [];

    for (const [variantId, priceVal] of Object.entries(updates)) {
      if (!templatePlans[variantId]) continue;
      // Do not allow setting negative price or free plan variant
      const price = Math.round(Number(priceVal));
      if (isNaN(price) || price < 0 || price > 5_000_000) {
        return json({message: `Harga untuk ${variantId} tidak valid.`}, 400);
      }
      statements.push(
        env.PAYMENTS_DB.prepare(
          'INSERT INTO template_pricing(variant_id, price, updated_at, updated_by) VALUES(?, ?, ?, ?) ON CONFLICT(variant_id) DO UPDATE SET price=excluded.price, updated_at=excluded.updated_at, updated_by=excluded.updated_by'
        ).bind(variantId, price, now, admin.email || admin.localId)
      );
    }

    if (!statements.length) {
      return json({message: 'Tidak ada varian yang diperbarui.'}, 400);
    }

    await env.PAYMENTS_DB.batch(statements);
    return json({ok: true, count: statements.length});
  } catch (error) {
    return json({message: error.message || 'Harga belum dapat disimpan.'}, 500);
  }
}

