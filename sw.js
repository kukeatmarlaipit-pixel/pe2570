// Service worker: ทำให้ติดตั้งแอปได้ และเปิดหน้าแอปได้เร็วแม้สัญญาณอ่อน
// ข้อมูลการประเมินโหลดจาก Google ทุกครั้ง (ไม่เก็บในเครื่อง)
// เมื่อแก้ไฟล์แอป ให้เปลี่ยนเลขเวอร์ชันด้านล่าง เพื่อให้ทุกเครื่องโหลดไฟล์ใหม่
const VERSION = "pe2570-v32";
const SHELL = ["./", "index.html", "config.js", "manifest.webmanifest",
  "icons/logo.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
const CDN = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("pe2570-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                       // คำขอส่งคะแนน (POST) ไปที่ Google โดยตรงเสมอ
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // ไฟล์ของแอป (ไม่ใช่ข้อมูลการประเมิน — ข้อมูลโหลดจาก Google ทุกครั้ง)
    e.respondWith((async () => {
      // ถามเว็บทุกครั้งว่าไฟล์เปลี่ยนหรือยัง (ไม่ใช้สำเนาที่เบราว์เซอร์จำไว้ 10 นาที) จึงได้เวอร์ชันใหม่ทันที
      const net = fetch(req.url, {cache: "no-cache", credentials: "same-origin"}).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      });
      const cached = await caches.match(req);
      if (!cached) return net.catch(() => caches.match("index.html"));
      if (req.mode !== "navigate") { e.waitUntil(net.catch(() => {})); return cached; }   // ไอคอน/ตั้งค่า: ใช้ที่เก็บไว้ แล้วอัปเดตเบื้องหลัง
      // หน้าแอป: โหลดใหม่จากเว็บก่อน ถ้าสัญญาณอ่อนจนรอเกิน 3 วินาที หรือไม่มีสัญญาณ ใช้ฉบับที่เก็บไว้
      const slow = new Promise(r => setTimeout(() => r(null), 3000));
      return (await Promise.race([net.catch(() => null), slow])) || cached;
    })());
  } else if (CDN.includes(url.hostname)) {
    // ฟอนต์และเครื่องมือ Excel: ใช้ฉบับที่เก็บไว้ก่อน
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
