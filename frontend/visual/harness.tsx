// Página de prueba para los tests visuales (ver visual/*.spec.ts y
// playwright.visual.config.ts): monta un componente aislado según `?c=`, sin
// backend ni login. No forma parte del build de la app (vite solo compila
// index.html) y vive fuera de src/ a propósito.
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import "../src/theme/sharedChrome.css";
import "../src/theme/homeDesign.css";
import "../src/theme/tailwind.css";
import { ConfirmDialog } from "../src/components/dialogs/ConfirmDialog";
import { AlertDialog } from "../src/components/dialogs/AlertDialog";
import { Toast } from "../src/components/ui/Toast";
import { ErrorBanner } from "../src/components/ui/ErrorBanner";

const noop = () => {};

const CASES: Record<string, ReactNode> = {
  "confirm-exit": (
    <ConfirmDialog title="¿Volver al menú principal?" message="Vas a salir de la partida." onConfirm={noop} onCancel={noop} />
  ),
  "confirm-back": <ConfirmDialog tone="back" title="¿Volver atrás?" message="Podés volver a entrar." onConfirm={noop} onCancel={noop} />,
  alert: <AlertDialog title="Fuiste expulsado" message="El anfitrión te sacó del grupo." onClose={noop} />,
  toast: <Toast message="Ana se desconectó" duration={600000} onExpire={noop} />,
  "error-banner": (
    <div style={{ padding: 20, width: 420 }}>
      <ErrorBanner message="Código inválido" flashKey={1} />
      <ErrorBanner message="No se pudo conectar" flashKey={1} variant="inline" />
    </div>
  ),
};

const name = new URLSearchParams(location.search).get("c") ?? "";
createRoot(document.getElementById("root")!).render(CASES[name] ?? <p style={{ color: "#fff" }}>Caso desconocido: {name}</p>);
