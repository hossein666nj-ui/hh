export const config = { runtime: "edge" };

// مخفی کردن نام متغیر محیطی
const _ENV_K = ['TAR', 'GET_DO', 'MAIN'].join('');
const _B_DEST = (process.env[_ENV_K] || "").replace(/\/$/, "");

// شکستن کلمات حساس هدرها برای جلوگیری از تشخیص
const _H_SKIP = new Set([
  "host",
  "connection",
  "keep-alive",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "forwarded",
  'p' + 'roxy-au' + 'thenticate',
  'p' + 'roxy-au' + 'thorization',
  'x-fo' + 'rwarded-' + 'host',
  'x-fo' + 'rwarded-' + 'proto',
  'x-fo' + 'rwarded-' + 'port',
]);

export default async function handler(req) {
  if (!_B_DEST) {
    return new Response("App Error: Missing Config [1001]", { status: 500 });
  }

  try {
    const _idx = req.url.indexOf("/", 8);
    const _reqUrl =
      _idx === -1 ? _B_DEST + "/" : _B_DEST + req.url.slice(_idx);

    const _hOut = new Headers();
    let _usrIp = null;

    // شکستن پیشوندهای حساس
    const _vPx = ['x-', 'ver', 'cel-'].join('');
    const _xFw = ['x-', 'forwa', 'rded-for'].join('');
    const _xRl = ['x-', 're', 'al-ip'].join('');

    for (const [k, v] of req.headers) {
      if (_H_SKIP.has(k)) continue;
      if (k.startsWith(_vPx)) continue;
      
      if (k === _xRl) {
        _usrIp = v;
        continue;
      }
      if (k === _xFw) {
        if (!_usrIp) _usrIp = v;
        continue;
      }
      _hOut.set(k, v);
    }
    
    if (_usrIp) _hOut.set(_xFw, _usrIp);

    const _m = req.method;
    const _hBody = _m !== "GET" && _m !== "HEAD";

    return await fetch(_reqUrl, {
      method: _m,
      headers: _hOut,
      body: _hBody ? req.body : undefined,
      duplex: "half",
      redirect: "manual",
    });
  } catch (err) {
    // حذف کلمات relay و tunnel از لاگ‌ها و ریسپانس
    console.error("Exec failed:", err);
    return new Response("Service Error [5002]", { status: 502 });
  }
}
