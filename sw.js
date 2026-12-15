// v4: service worker com suporte a agendamento de notificação de descanso e limpeza de cache antigo.
let descansoTimeoutId = null;

async function exibirNotificacaoDescanso(titulo, body) {
  const tit = titulo || '⏱️ Descanso concluído!';
  const opcoes = {
    body: body || 'Seu tempo de descanso acabou. Bora para a próxima série!',
    icon: 'apple-touch-icon.png',
    badge: 'favicon-32.png',
    vibrate: [300, 150, 300, 150, 500],
    tag: 'afpro-descanso-' + Date.now(),
    renotify: true,
    requireInteraction: true,
    silent: false
  };
  try {
    await self.registration.showNotification(tit, opcoes);
  } catch (e) {}
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'AGENDAR_DESCANSO') {
    if (descansoTimeoutId) {
      clearTimeout(descansoTimeoutId);
      descansoTimeoutId = null;
    }
    const restanteMs = Math.max(0, Number(data.alvoMs || 0) - Date.now());
    const titulo = data.titulo;
    const body = data.body;

    descansoTimeoutId = setTimeout(() => {
      descansoTimeoutId = null;
      exibirNotificacaoDescanso(titulo, body);
    }, restanteMs);
  } else if (data.type === 'CANCELAR_DESCANSO') {
    if (descansoTimeoutId) {
      clearTimeout(descansoTimeoutId);
      descansoTimeoutId = null;
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (allClients.length > 0) {
      const cliente = allClients[0];
      if (typeof cliente.focus === 'function') await cliente.focus();
      return;
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow('./aluno.html');
    }
  })());
});
