// Corrida na Trilha - service worker
// Network-first para o jogo (nunca fica preso em versao velha quando ha rede);
// cache como reserva para abrir rapido e jogar o solo offline.
const CACHE = "corrida-na-trilha-v2-bloqueio";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      // Bloqueio pre-lancamento: quem ficou com o jogo aberto na versao antiga
      // e recarregado para a tela "EM BREVE" assim que o aparelho pega esta atualizacao.
      .then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true }))
      .then((clients) => Promise.all(clients.map((client) => {
        try { return client.navigate(client.url).catch(() => {}); } catch (e) { return Promise.resolve(); }
      })))
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Sala, telao e ranking usam rede (WebSocket/servidores externos): nao interceptar.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
  );
});
