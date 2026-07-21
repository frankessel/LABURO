export interface GooglePayload {
  name?: string;
  email?: string;
  picture?: string;
  sub?: string;
}

export function decodeGoogleCredential(credential: string): GooglePayload {
  const parts = credential.split(".");
  if (parts.length < 2) {
    throw new Error("Google credential inválido");
  }

  const payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const payloadJson = decodeURIComponent(
    Array.prototype.map
      .call(atob(payloadBase64), (char: string) => `%${("00" + char.charCodeAt(0).toString(16)).slice(-2)}`)
      .join("")
  );

  return JSON.parse(payloadJson) as GooglePayload;
}

export function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("No hay ventana disponible"));
      return;
    }

    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existingScript = document.querySelector("script[src='https://accounts.google.com/gsi/client']");
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve());
      existingScript.addEventListener("error", () => reject(new Error("No se pudo cargar el SDK de Google")));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("No se pudo cargar el SDK de Google"));
    document.head.appendChild(script);
  });
}
