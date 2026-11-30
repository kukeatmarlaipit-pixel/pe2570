// Service worker: ทำให้ติดตั้งแอปได้ และเปิดหน้าแอปได้เร็วแม้สัญญาณอ่อน
// ข้อมูลการประเมินโหลดจาก Google ทุกครั้ง (ไม่เก็บในเครื่อง)
// เมื่อแก้ไฟล์แอป ให้เปลี่ยนเลขเวอร์ชันด้านล่าง เพื่อให้ทุกเครื่องโหลดไฟล์ใหม่
const VERSION = "pe2570-v1";
const SHELL = ["./", "index.html", "config.js", "manifest.webmanifest",
  "icons/logo.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
const CDN = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                       // คำขอส่งคะแนน (POST) ไปที่ Google โดยตรงเสมอ
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // ไฟล์ของแอป: โหลดใหม่จากเว็บก่อน ถ้าไม่มีสัญญาณใช้ฉบับที่เก็บไว้
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("index.html"))));
  } else if (CDN.includes(url.hostname)) {
    // ฟอนต์และเครื่องมือ Excel: ใช้ฉบับที่เก็บไว้ก่อน
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok || res.type === "opaque") { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});
