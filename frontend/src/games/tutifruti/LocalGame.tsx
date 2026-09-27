import { useState } from "react";
import "./css/index.css";
import { Btn } from "../../components/ui/Btn";
import { StickyActionBar } from "../../components/setup/StickyActionBar";
import { MuteButton } from "../../components/game-kit/MuteButton";
import { PrimaryButton } from "../../components/game-kit/PrimaryButton";
import { DEFAULT_CATEGORIES, LETTERS, COMMON_LETTERS } from "@juntada/tutifruti-data";
import { LetterBackdrop } from "./components/LetterBackdrop";
import { LetterDraw } from "./components/draw/LetterDraw";
import { CategoryCards } from "./components/draw/CategoryCards";
import { LetterToggleGrid } from "./components/local/LetterToggleGrid";
import { SuggestedCategoriesCard } from "./components/local/SuggestedCategoriesCard";
import { useTutifrutiSfx } from "./hooks/useTutifrutiSfx";
import { TutifrutiSfxContext, useTutifrutiSfxContext } from "./hooks/tutifrutiSfxContext";
import { STICKY_BAR_CLEARANCE_CLASS } from "./utils/stickyBarClearance";

// ═══════════════════════════════════════════════════════════════════════════════
// LOCAL GAME MODE — un solo dispositivo. Acá el juego no lleva puntaje ni
// respuestas: sólo sortea la letra y sugiere qué categorías completar en voz
// alta o en un papel, cada uno a su ritmo.
// ═══════════════════════════════════════════════════════════════════════════════

export function LocalGame() {
  const sfx = useTutifrutiSfx();
  // Fondo y sonido montados una vez, fuera de lo que cambia entre la vista
  // normal y el modo visualización.
  return (
    <TutifrutiSfxContext.Provider value={sfx}>
      <LetterBackdrop />
      <div className="relative z-[1] font-figtree @container">
        <LocalGameScreen />
      </div>
    </TutifrutiSfxContext.Provider>
  );
}

function LocalGameScreen() {
  const sfx = useTutifrutiSfxContext();
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    DEFAULT_CATEGORIES.reduce((a, c, i) => ({ ...a, [c.id]: i < 3 }), {} as Record<string, boolean>),
  );
  // Same idea as the online ConfigPanel: preselect the letters that usually
  // have live words in most categories, leave the rest (Ñ, K, Q, W, X, Y, Z,
  // plus a few borderline ones) off by default but still toggleable.
  const [enabledLetters, setEnabledLetters] = useState<Record<string, boolean>>(() =>
    LETTERS.reduce((a, l) => ({ ...a, [l]: COMMON_LETTERS.includes(l) }), {} as Record<string, boolean>),
  );
  const [letter, setLetter] = useState<string | null>(null);
  const [usedLetters, setUsedLetters] = useState<string[]>([]);
  // Cada sorteo es una revelación nueva aunque salga la misma letra (tras reiniciar el mazo).
  const [drawCount, setDrawCount] = useState(0);
  // Pantalla "solo letra y categorías" — para cuando ya se terminó de armar
  // la configuración y el grupo solo quiere ver grande lo que hay que
  // completar, sin la lista de toggles de letras/categorías ocupando lugar.
  const [focusMode, setFocusMode] = useState(false);

  const activeCats = DEFAULT_CATEGORIES.filter(c => enabled[c.id]);
  const activeLetters = LETTERS.filter(l => enabledLetters[l]);

  const drawLetter = () => {
    if (activeLetters.length === 0) return;
    let available = activeLetters.filter(l => !usedLetters.includes(l));
    let history = usedLetters;
    if (available.length === 0) {
      available = activeLetters;
      history = [];
    }
    const picked = available[Math.floor(Math.random() * available.length)];
    setLetter(picked);
    setUsedLetters([...history, picked]);
    setDrawCount(n => n + 1);
  };

  const letterBlock = (
    <>
      <div className="flex w-full justify-end">
        <MuteButton muted={sfx.muted} onToggle={sfx.toggleMuted} size="md" />
      </div>
      <LetterDraw
        letter={letter}
        drawId={drawCount}
        looping={false}
        spinOnMount={false}
        idleCaption="Tocá para sortear una letra"
        // "Ya salieron" muestra las anteriores, no la que está en pantalla.
        usedLetters={letter ? usedLetters.slice(0, -1) : usedLetters}
        footer={<CategoryCards categories={activeCats} />}
        actions={
          <>
            <PrimaryButton weight="bold" onClick={drawLetter} disabled={activeLetters.length === 0}>
              {letter ? "🔀 Nueva letra" : "🎲 Sortear letra"}
            </PrimaryButton>
            {activeLetters.length === 0 && (
              <p className="text-center text-xs text-jt-warn-text">Activá al menos una letra abajo para poder sortear.</p>
            )}
          </>
        }
      />
    </>
  );

  if (focusMode) {
    return (
      <div className={STICKY_BAR_CLEARANCE_CLASS}>
        {/* La letra queda en el medio del alto disponible (descontando la navbar
            fija), no pegada arriba; dvh evita que la barra del navegador
            mobile corra el cálculo. */}
        <div className="flex min-h-[calc(100vh-140px)] flex-col supports-[height:100dvh]:min-h-[calc(100dvh-140px)]">
          <div className="flex flex-[1_1_auto] flex-col items-center justify-center">{letterBlock}</div>
        </div>
        <StickyActionBar>
          <Btn variant="ghost" onClick={() => setFocusMode(false)}>
            ⚙️ Editar configuración
          </Btn>
        </StickyActionBar>
      </div>
    );
  }

  return (
    <div>
      {letterBlock}
      <Btn variant="ghost" onClick={() => setFocusMode(true)} className="mt-2.5">
        👁️ Solo letra y categorías
      </Btn>
      <LetterToggleGrid enabled={enabledLetters} onToggle={l => setEnabledLetters(prev => ({ ...prev, [l]: !prev[l] }))} />
      <SuggestedCategoriesCard enabled={enabled} onToggle={id => setEnabled(prev => ({ ...prev, [id]: !prev[id] }))} />
    </div>
  );
}
