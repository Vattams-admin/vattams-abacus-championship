import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";
import { useEffect, useState } from "react";

function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const [network, setNetwork] = useState<"online" | "offline" | "slow">(
    navigator.onLine ? "online" : "offline"
  );

  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); setInstallEvent(event); };
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); };
    const updateNetwork = () => {
      if (!navigator.onLine) { setNetwork("offline"); return; }
      const connection = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
      setNetwork(connection?.saveData || connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g" ? "slow" : "online");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);
    const connection = (navigator as Navigator & { connection?: EventTarget }).connection;
    connection?.addEventListener("change", updateNetwork);

    let refreshing = false;
    let updateInterval: number | undefined;
    let checkForUpdate: (() => void) | undefined;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    let registration: ServiceWorkerRegistration | undefined;
    const registerWorker = async () => {
      if (!("serviceWorker" in navigator)) return;
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
        if (registration.waiting) registration.waiting.postMessage({ type: "SKIP_WAITING" });
        checkForUpdate = () => { if (document.visibilityState === "visible") void registration?.update(); };
        window.addEventListener("focus", checkForUpdate);
        document.addEventListener("visibilitychange", checkForUpdate);
        updateInterval = updateInterval = window.setInterval(() => { if (document.visibilityState === "visible") void registration?.update(); }, 6 * 60 * 60 * 1000);
      } catch (error) {
        console.error("PWA service worker registration failed", error);
      }
    };
    if (document.readyState === "complete") void registerWorker();
    else window.addEventListener("load", () => { void registerWorker(); }, { once: true });

    updateNetwork();
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
      connection?.removeEventListener("change", updateNetwork);
      navigator.serviceWorker?.removeEventListener("controllerchange", onControllerChange);
      if (checkForUpdate) {
        window.removeEventListener("focus", checkForUpdate);
        document.removeEventListener("visibilitychange", checkForUpdate);
      }
      if (updateInterval !== undefined) window.clearInterval(updateInterval);
    };
  }, []);

  return (
    <>
      {network !== "online" && (
        <aside role="status" aria-live="polite" className="network-status-banner">
          {network === "offline" ? "You are offline · reconnect to continue safely" : "Low data connection · loading may take longer"}
        </aside>
      )}
      {installEvent && !installed && (
        <aside className="pwa-install-prompt" aria-label="Install VATTAMS app">
          <span><strong>Install VATTAMS App</strong><small>Quick access from your home screen</small></span>
          <button onClick={async () => { await installEvent.prompt(); setInstallEvent(null); }}>Install</button>
        </aside>
      )}
    </>
  );
}

class AppErrorBoundary extends React.Component<
  React.PropsWithChildren,
  { error: string | null }
> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { error: error?.message || "Unknown application error" };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("VATTAMS Abacus application render failed", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{ minHeight: "100vh", padding: "32px 20px", color: "#f4f6fb", background: "#0b1220", fontFamily: "system-ui, sans-serif" }}>
          <h1>VATTAMS Abacus</h1>
          <p>The portal could not load correctly. The error has been captured for diagnosis.</p>
          <pre style={{ whiteSpace: "pre-wrap", color: "#f0cf7d" }}>{this.state.error}</pre>
          <button onClick={() => window.location.reload()} style={{ padding: "12px 18px", borderRadius: 8 }}>Reload portal</button>
        </main>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
      <PwaInstallPrompt />
    </AppErrorBoundary>
  </React.StrictMode>
);
