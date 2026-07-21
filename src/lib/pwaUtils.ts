/**
 * Register the PWA Service Worker
 * This enables offline functionality and app installation
 */

export async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register(
        "/sw.js",
        { scope: "/" }
      );
      console.log("Service Worker registered successfully:", registration);

      // Check for updates periodically
      setInterval(() => {
        registration.update();
      }, 60000); // Check every minute

      return registration;
    } catch (error) {
      console.error("Service Worker registration failed:", error);
    }
  }
}

/**
 * Request permission for push notifications
 */
export async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return;
  }

  if (Notification.permission === "granted") {
    return;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      console.log("Notification permission granted");
    }
  }
}

/**
 * Check if the app is running as standalone PWA
 */
export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

/**
 * Install prompt handling for app installation
 */
let deferredPrompt: any;

export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e: any) => {
    e.preventDefault();
    deferredPrompt = e;
  });
}

export async function promptToInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    deferredPrompt = null;
  }
}

/**
 * Check if installation can be prompted
 */
export function canPromptInstall() {
  return !!deferredPrompt;
}
