// Uniquement hors de claude.ai : QR code, installation sur l'écran d'accueil et jeu solo hors connexion.
if (!window.claude && /^https?:$/.test(location.protocol)) {
  const lien = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.append(l); };
  lien('manifest', 'manifest.webmanifest'); lien('apple-touch-icon', 'icone-180.png'); lien('icon', 'icone-180.png');
  const s = document.createElement('script'); s.src = 'lib/qrcode.js'; document.head.append(s);
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
