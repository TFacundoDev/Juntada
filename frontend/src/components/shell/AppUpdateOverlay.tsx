import { Spinner } from "../ui/Spinner";

// Full-screen gate shown for the brief window between a new service worker
// taking control (see useServiceWorkerUpdate) and the reload that surfaces
// it — without this the reload just happens in the player's face with no
// explanation, mid-tap, looking like a crash instead of a deploy. Same
// "block the whole screen instead of a floating banner" call as
// SessionRecoveryOverlay, but its own component: this fires from outside
// the multiplayer socket entirely, on every screen (menu, local game,
// mid-round), not just while connected to a room.
export function AppUpdateOverlay() {
  return (
    <div
      className="fixed inset-0 z-[var(--jt-z-app-update,3000)] flex animate-jt-app-update-in flex-col items-center justify-center gap-4 bg-[#0f0c1d] motion-reduce:animate-none"
      role="status"
      aria-live="polite"
    >
      <Spinner size={40} />
      <p className="text-[15px] font-bold text-white">Actualizando la app...</p>
    </div>
  );
}
