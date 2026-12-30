// Cloudflare Pages Function — الموقع العام على D1.
// الخطوة 1 من خطة الانتقال: الصفحات العامة بس (الرئيسية + صفحة العربية + الصور من KV).
// لوحة التحكم لسه على Render (خطوة 2).

import views from '../src/views.js';
import { makeDb } from './d1-db.js';

const PRICE_STEPS = views.PRICE_STEPS;

function filtersFromUrl(url) {
  const q = url.searchParams;
  const int = (k) => {
    const v = q.get(k);
    if (v === null || v === '') return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    q: q.get('q') || '',
    make: q.get('make') || '',
    model: q.get('model') || '',
    transmission: q.get('transmission') || '',
    condition: q.get('condition') || '',
    fuel: q.get('fuel') || '',
    minPrice: int('minPrice'),
    maxPrice: int('maxPrice'),
    minYear: int('minYear'),
    maxYear: int('maxYear'),
    sort: q.get('sort') || 'newest',
    status: q.get('status') || 'available',
  };
}

function originOf(request) {
  const url = new URL(request.url);
  return url.origin;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const db = makeDb(env.DB);
  const path = '/' + (Array.isArray(params.path) ? params.path.join('/') : params.path || '');

  try {
    // صور العربيات من KV
    const upload = /^\/uploads\/(.+)$/.exec(path);
    if (upload) {
      const key = decodeURIComponent(upload[1]);
      const object = await env.UPLOADS.get(key, 'arrayBuffer');
      if (!object) return new Response('Not found', { status: 404 });
      const type = /\.png$/i.test(key) ? 'image/png' : /\.svg$/i.test(key) ? 'image/svg+xml' : 'image/jpeg';
      return new Response(object, {
        headers: { 'content-type': type, 'cache-control': 'public, max-age=604800, immutable' },
      });
    }

    if (path === '/' || path === '') {
      const filters = filtersFromUrl(url);
      const [settings, facets, counts, list, sold] = await Promise.all([
        db.getSettings(),
        db.facets(),
        db.counts(),
        db.listCars({ status: filters.status, sort: filters.sort }),
        db.soldCars(4),
      ]);
      const html = views.homePage({
        settings,
        cars: list.cars,
        filters,
        facets,
        counts,
        sold,
        total: list.total,
        page: list.page,
        pages: list.pages,
        canonical: originOf(request) + '/',
      });
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    const carMatch = /^\/car\/(\d+)$/.exec(path);
    if (carMatch) {
      const id = Number(carMatch[1]);
      const car = await db.getCar(id);
      if (!car) {
        const settings = await db.getSettings();
        return new Response(views.notFoundPage(settings, originOf(request) + path), {
          status: 404,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      const [photos, similar] = await Promise.all([db.getPhotos(id), db.similarCars(car, 3)]);
      const settings = await db.getSettings();
      await db.bumpViews(id);
      const html = views.detailPage({
        settings,
        car,
        photos,
        similar,
        canonical: originOf(request) + `/car/${id}`,
        origin: originOf(request),
      });
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    if (path === '/api/home') {
      const [settings, facets, counts, list, sold] = await Promise.all([
        db.getSettings(),
        db.facets(),
        db.counts(),
        db.listCars({ status: 'available' }),
        db.soldCars(4),
      ]);
      return Response.json({
        settings,
        cars: list.cars,
        filters: { status: 'available', sort: 'newest' },
        facets,
        counts,
        sold,
        total: list.total,
        page: 1,
        pages: list.pages,
        canonical: originOf(request) + '/',
      });
    }

    // لوحة التحكم لسه على Render — الخطوة 2
    if (path.startsWith('/admin')) {
      return new Response('لوحة التحكم على الرابط المؤقت لحد ما تكتمل المرحلة الثانية.', {
        status: 503,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }

    // الباقي: ملفات ثابتة (CSS، خطوط، favicon)
    return env.ASSETS.fetch(request);
  } catch (err) {
    return new Response('حصلت مشكلة: ' + (err && err.message ? err.message : 'unknown'), {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }
}

export { PRICE_STEPS };
