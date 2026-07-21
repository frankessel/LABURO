import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { registerServiceWorker, captureInstallPrompt } from "./lib/pwaUtils";

createRoot(document.getElementById("root")!).render(<App />);

// Register PWA service worker
registerServiceWorker();

// Capture install prompt
captureInstallPrompt();

