'use strict';
/** أدوات HTTP صغيرة: قراءة الجسم، النماذج، رفع الملفات، الملفات الساكنة. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
  res.writeHead(status, {
    'Content-Length': buf.length,
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  if (res.req.method === 'HEAD') res.end();
  else res.end(buf);
}

function html(res, status, markup, headers = {}) {
  send(res, status, markup, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers });
  res.end();
}

function readBody(req, limit = 32 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('too-large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseUrlEncoded(buf) {
  const out = {};
  const text = buf.toString('utf8');
  for (const [k, v] of new URLSearchParams(text)) out[k] = v;
  return out;
}

/**
 * تحليل multipart/form-data بدون أي مكتبة خارجية.
 * بيرجع الحقول النصية والملفات في الذاكرة (الحد الأقصى محدد من السيرفر).
 */
function parseMultipart(buf, boundary) {
  const fields = {};
  const files = [];
  const delim = Buffer.from('--' + boundary);
  let start = buf.indexOf(delim);
  if (start < 0) return { fields, files };

  while (start >= 0) {
    let pos = start + delim.length;
    if (buf[pos] === 0x2d && buf[pos + 1] === 0x2d) break; // -- النهاية
    if (buf[pos] === 0x0d && buf[pos + 1] === 0x0a) pos += 2;

    const headerEnd = buf.indexOf('\r\n\r\n', pos);
    if (headerEnd < 0) break;
    const headerText = buf.slice(pos, headerEnd).toString('utf8');
    const bodyStart = headerEnd + 4;
    let bodyEnd = buf.indexOf(Buffer.concat([Buffer.from('\r\n'), delim]), bodyStart);
    if (bodyEnd < 0) bodyEnd = buf.length;

    const disp = /name="([^"]*)"/i.exec(headerText);
    const filename = /filename="([^"]*)"/i.exec(headerText);
    const ctype = /Content-Type:\s*([^\r\n]+)/i.exec(headerText);
    const name = disp ? disp[1] : '';
    const data = buf.slice(bodyStart, bodyEnd);

    if (filename) {
      files.push({
        field: name,
        filename: path.basename(filename[1]).slice(0, 180),
        contentType: ctype ? ctype[1].trim().toLowerCase() : '',
        data,
      });
    } else if (name) {
      fields[name] = data.toString('utf8');
    }
    start = buf.indexOf(delim, bodyEnd);
  }
  return { fields, files };
}

const IMAGE_SIGNATURES = [
  { ext: '.jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: '.png',
    mime: 'image/png',
    test: (b) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a,
  },
  {
    ext: '.webp',
    mime: 'image/webp',
    test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  },
];

/** بيتأكد إن الملف صورة حقيقية من أول بايتاتها، ويرجع الامتداد الصح. */
function sniffImage(buf) {
  for (const sig of IMAGE_SIGNATURES) if (sig.test(buf)) return sig;
  return null;
}

function serveFile(req, res, filePath, { cacheSeconds = 0, extraHeaders = {} } = {}) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) throw new Error('not a file');
  } catch {
    return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
  const ext = path.extname(filePath).toLowerCase();
  const etag = '"' + stat.size.toString(16) + '-' + stat.mtimeMs.toString(16) + '"';
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    ETag: etag,
    'Cache-Control': cacheSeconds > 0 ? `public, max-age=${cacheSeconds}` : 'no-cache',
    ...extraHeaders,
  };
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(filePath).pipe(res);
}

/** اسم ملف آمن ومتفرّد للصور المرفوعة. */
function safeUploadName(ext) {
  return Date.now().toString(36) + '-' + crypto.randomBytes(6).toString('hex') + ext;
}

module.exports = {
  MIME,
  send,
  html,
  redirect,
  readBody,
  parseUrlEncoded,
  parseMultipart,
  sniffImage,
  serveFile,
  safeUploadName,
};
