// Cloudflare Pages Function: catch-all for /api/* requests.
import { handleApi } from '../../worker/api.js';

export async function onRequest(context) {
  try {
    return await handleApi(context.request, context.env);
  } catch (e) {
    return new Response(JSON.stringify({ error: 'internal_error', detail: String(e.message || e).slice(0, 200) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
