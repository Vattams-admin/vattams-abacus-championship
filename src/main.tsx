import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";
import { useEffect, useState } from "react";

function PwaInstallPrompt() {
  const [installEvent, setInstallEvent] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); setInstallEvent(event); };
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if ("serviceWorker" in navigator) window.addEventListener("load", () => { void navigator.serviceWorker.register("/sw.js").catch(error => console.error("PWA service worker registration failed", error)); }, { once: true });
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (!installEvent || installed) return null;
  return <aside className="pwa-install-prompt" aria-label="Install VATTAMS app"><span><strong>Install VATTAMS App</strong><small>Quick access from your home screen</small></span><button onClick={async () => { await installEvent.prompt(); setInstallEvent(null); }}>Install</button></aside>;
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
