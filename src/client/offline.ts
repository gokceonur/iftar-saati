/**
 * Registers the service worker. On the first visit the page was loaded without it,
 * so the page sends the worker everything it has loaded, and the city works offline at once.
 */
export function registerOffline(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  addEventListener('load', async () => {
    try {
      const isFirstVisit = !navigator.serviceWorker.controller;
      await navigator.serviceWorker.register('/sw.js');
      if (!isFirstVisit) return;
      const { active } = await navigator.serviceWorker.ready;
      const keep = (urls: string[]) => active?.postMessage({ type: 'keep', urls });
      keep([location.href]);
      new PerformanceObserver((list) => keep(list.getEntries().map((entry) => entry.name)))
        .observe({ type: 'resource', buffered: true });
    } catch {
      // Offline use is an extra. The page works without it.
    }
  });
}
