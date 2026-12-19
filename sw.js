self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SHOW_REST_NOTIFICATION') {
        const title = event.data.title || 'Descanso finalizado!';
        const body = event.data.body || 'Hora da próxima série!';
        event.waitUntil(
            self.registration.showNotification(title, {
                body,
                icon: './icon.svg',
                badge: './icon.svg',
                tag: 'descanso-treino',
                renotify: true,
                vibrate: [300, 120, 300, 120, 300]
            })
        );
    } else if (event.data && event.data.type === 'SHOW_WATER_REMINDER') {
        const title = event.data.title || 'Hora de beber água!';
        const body = event.data.body || 'Você ainda não bateu sua meta de hidratação hoje.';
        event.waitUntil(
            self.registration.showNotification(title, {
                body,
                icon: './art/mascote-dieta.png',
                badge: './icon.svg',
                tag: 'lembrete-agua',
                renotify: true,
                vibrate: [200, 100, 200]
            })
        );
    }
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
            for (const client of clients) {
                if ('focus' in client) return client.focus();
            }
            if (self.clients.openWindow) return self.clients.openWindow('./index.html');
        })
    );
});
