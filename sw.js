/* Folder Tim: menyimpan halaman aplikasi supaya bisa dibuka tanpa internet.
   Data dan file tim tidak lewat sini. */
const SIMPANAN = "folder-tim-v4";
const HALAMAN = "./";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SIMPANAN).then((c) => c.add(new Request(HALAMAN, { cache: "reload" }))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((x) => x.startsWith("folder-tim-") && x !== SIMPANAN).map((x) => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  if (r.mode === "navigate") return e.respondWith(halaman(e));
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url)) e.respondWith(huruf(r));
});
async function halaman(e) {
  const c = await caches.open(SIMPANAN);
  const lama = await c.match(HALAMAN);
  const baru = fetch(e.request).then(async (res) => {
    if (res.ok && !res.redirected) await c.put(HALAMAN, res.clone());
    return res;
  });
  if (!lama) return baru;
  e.waitUntil(baru.catch(() => {}));
  // Utamakan versi terbaru, tetapi jangan menunggu lama kalau internetnya macet.
  const tunggu = new Promise((ok) => setTimeout(() => ok(lama), 5000));
  return Promise.race([baru.then((res) => (res.ok ? res : lama)).catch(() => lama), tunggu]);
}
async function huruf(r) {
  const c = await caches.open(SIMPANAN);
  const ada = await c.match(r);
  if (ada) return ada;
  const res = await fetch(r);
  if (res.ok || res.type === "opaque") c.put(r, res.clone());
  return res;
}
