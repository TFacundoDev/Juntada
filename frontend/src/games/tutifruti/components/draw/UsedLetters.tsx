/** Fila "Ya salieron:" con las letras de las rondas anteriores (.used de la referencia). */
export function UsedLetters({ letters }: { letters: readonly string[] }) {
  return (
    <div className="mt-[18px] flex min-h-[26px] flex-wrap items-center justify-center gap-1.5 text-[13px] text-play-muted">
      {letters.length > 0 && (
        <>
          <span>Ya salieron:</span>
          {letters.map((l, i) => (
            <b
              key={`${l}-${i}`}
              className="grid size-6 place-items-center rounded-[7px] border border-play-card-border bg-play-card font-unbounded text-xs text-play-muted"
            >
              {l}
            </b>
          ))}
        </>
      )}
    </div>
  );
}
