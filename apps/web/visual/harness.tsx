// Página de prueba para los tests visuales (ver apps/web/visual/*.spec.ts y
// playwright.visual.config.ts): monta un componente aislado según `?c=`, sin
// backend ni login. No forma parte del build de la app (vite solo compila
// index.html) y vive fuera de src/ a propósito.
// Antes que cualquier componente: algunos deciden en el momento de importarse
// si hay hoja nativa de compartir (ver QRDialog/ShareLinkDialog).
import { name } from "./stubs";
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import "../src/theme/sharedChrome.css";
import "../src/theme/homeDesign.css";
import "../src/theme/tailwind.css";
import { ConfirmDialog } from "../src/components/dialogs/ConfirmDialog";
import { AlertDialog } from "../src/components/dialogs/AlertDialog";
import { Toast } from "../src/components/ui/Toast";
import { ErrorBanner } from "../src/components/ui/ErrorBanner";
import { DialogFrame } from "../src/components/dialogs/DialogFrame";
import { QRDialog } from "../src/components/dialogs/QRDialog";
import { QRScannerDialog } from "../src/components/dialogs/QRScannerDialog";
import { WelcomeDialog } from "../src/components/shell/WelcomeDialog";
import { AppUpdateOverlay } from "../src/components/shell/AppUpdateOverlay";
import { GameLoadErrorBoundary } from "../src/components/shell/GameLoadErrorBoundary";
import { GameRules } from "../src/components/shell/GameRules";
import { GameDetailDialog } from "../src/components/shell/GameDetailDialog";
import type { GameDef } from "../src/games/gameTypes";
import { ShareLinkDialog } from "../src/components/dialogs/ShareLinkDialog";
import { AppShellLayout } from "../src/components/shell/AppShellLayout";
import { ModePicker } from "../src/components/shell/ModePicker";
import { RoomEntryModal } from "../src/features/multiplayer/screens/RoomEntryModal";
import { GroupEntryModal } from "../src/features/multiplayer/screens/GroupEntryModal";
import { RevealCountdown } from "../src/components/game-kit/RevealCountdown";
import { TeamConfigPanel } from "../src/games/torneo-futbol/components/TeamConfigPanel";

const noop = () => {};

const RULES = [
  "Sale una letra al azar y todos escriben una palabra por categoría que empiece con ella.",
  "- Las palabras repetidas valen menos",
  "- Las únicas valen el doble",
  "Cuando alguien termina, grita ¡Basta! y se cierra la ronda.",
  "Se vota qué palabras valen y se suman los puntos.",
];

const GAME: GameDef = {
  id: "tutifruti",
  label: "Tutifrutti",
  icon: "🍓",
  description: "Una letra, mil categorías, cero tiempo.",
  category: "palabras",
  rules: RULES,
  LocalGame: () => null,
};

function Crash(): never {
  throw new Error("fallo de render de prueba");
}

function EntryModalBody({ title }: { title: string }) {
  return (
    <>
      <h2 id="entry-title" style={{ margin: 0, color: "#fff" }}>
        {title}
      </h2>
      <p style={{ color: "#b8b0d4" }}>Contenido del modal de entrada</p>
    </>
  );
}

const CASES: Record<string, ReactNode> = {
  // Color de texto del contenedor de la app (T.app): los títulos de las cards lo heredan.
  "mode-picker": (
    <div style={{ color: "#e8e4f0" }}>
      <AppShellLayout
        stepKey="modepicker-impostor"
        game={null}
        inGameView={false}
        header={null}
        rest={<ModePicker onSelectMulti={noop} onSelectLocal={noop} />}
      />
    </div>
  ),
  "room-entry-modal": (
    <RoomEntryModal onClose={noop} titleId="entry-title">
      <EntryModalBody title="Jugar online" />
    </RoomEntryModal>
  ),
  "group-entry-modal": (
    <GroupEntryModal onClose={noop} titleId="entry-title">
      <EntryModalBody title="Juntá a tu grupo" />
    </GroupEntryModal>
  ),
  "reveal-countdown": (
    <div style={{ padding: 20, width: 420 }}>
      <RevealCountdown count={3} />
    </div>
  ),
  "team-config": (
    <div style={{ padding: 20, maxWidth: 480 }}>
      <TeamConfigPanel
        players={[
          { id: "a", name: "Ana" },
          { id: "b", name: "Beto" },
        ]}
        teams={["Argentina", "Brasil", "Un equipo con un nombre larguísimo"]}
        onAddTeam={noop}
        onRemoveTeam={noop}
        assignments={{ a: "Argentina", b: "" }}
        setAssignments={noop}
        seedOrder={[]}
        setSeedOrder={noop}
        trackGoals={false}
        onToggleTrackGoals={noop}
      />
    </div>
  ),
  "confirm-exit": (
    <ConfirmDialog title="¿Volver al menú principal?" message="Vas a salir de la partida." onConfirm={noop} onCancel={noop} />
  ),
  "confirm-back": <ConfirmDialog tone="back" title="¿Volver atrás?" message="Podés volver a entrar." onConfirm={noop} onCancel={noop} />,
  alert: <AlertDialog title="Fuiste expulsado" message="El anfitrión te sacó del grupo." onClose={noop} />,
  "frame-blur": (
    <>
      <p style={{ color: "#fff", padding: 24 }}>Contenido de fondo que queda borroso detrás del diálogo</p>
      <DialogFrame
        onClose={noop}
        titleId="t"
        maxWidth={420}
        padding={0}
        overlayBlur={10}
        overlayOpacity={0.5}
        cardStyle={{ overflow: "hidden", borderRadius: 24 }}
      >
        <p id="t" style={{ padding: 24, margin: 0 }}>
          Diálogo sin padding y con fondo borroso
        </p>
      </DialogFrame>
    </>
  ),
  "qr-dialog": <QRDialog title="Código de la sala" subtitle="Escanealo para entrar" value="https://juntada.app/sala/ABCD" onClose={noop} />,
  "qr-dialog-readonly": <QRDialog title="Código del grupo" value="https://juntada.app/grupo/WXYZ" showShare={false} onClose={noop} />,
  "qr-dialog-native": (
    <QRDialog title="Código de la sala" subtitle="Escanealo para entrar" value="https://juntada.app/sala/ABCD" onClose={noop} />
  ),
  "share-link": (
    <ShareLinkDialog title="Invitar a la sala" subtitle="Mandá este enlace" value="https://juntada.app/sala/ABCD" onClose={noop} />
  ),
  "share-link-native": (
    <ShareLinkDialog title="Invitar a la sala" subtitle="Mandá este enlace" value="https://juntada.app/sala/ABCD" onClose={noop} />
  ),
  "qr-scan": <QRScannerDialog title="Escaneá el código" onScan={noop} onClose={noop} />,
  "qr-scan-error": <QRScannerDialog title="Escaneá el código" onScan={noop} onClose={noop} />,
  "game-rules": <GameRules rules={RULES} onClose={noop} />,
  "game-detail": <GameDetailDialog game={GAME} onStart={noop} onClose={noop} />,
  "game-detail-maintenance": <GameDetailDialog game={{ ...GAME, maintenance: true }} onStart={noop} onClose={noop} />,
  "game-detail-soon": <GameDetailDialog game={{ ...GAME, comingSoon: true, rules: undefined }} onStart={noop} onClose={noop} />,
  welcome: <WelcomeDialog playerName="Ana" onClose={noop} />,
  "app-update": <AppUpdateOverlay />,
  "game-load-error": (
    <GameLoadErrorBoundary>
      <Crash />
    </GameLoadErrorBoundary>
  ),
  toast: <Toast message="Ana se desconectó" duration={600000} onExpire={noop} />,
  "error-banner": (
    <div style={{ padding: 20, width: 420 }}>
      <ErrorBanner message="Código inválido" flashKey={1} />
      <ErrorBanner message="No se pudo conectar" flashKey={1} variant="inline" />
    </div>
  ),
};

createRoot(document.getElementById("root")!).render(CASES[name] ?? <p style={{ color: "#fff" }}>Caso desconocido: {name}</p>);
