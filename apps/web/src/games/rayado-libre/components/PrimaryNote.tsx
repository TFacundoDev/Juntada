/** El mismo lugar que el botón, cuando ya no hay nada para tocar ("Listo — esperando a los demás"). */
export function PrimaryNote({ children }: { children: string }) {
  return (
    <p className="m-0 rounded-[14px] border border-rl-ok-line bg-rl-ok-soft p-3.5 text-center font-figtree text-sm font-extrabold text-rl-ok-text">
      {children}
    </p>
  );
}
