import { RivalChip } from "./RivalChip";

export interface RivalProgress {
  id: string;
  name: string;
  progress: number;
  done: boolean;
}

/** Los demás jugadores mientras escriben: fila con scroll horizontal en celular, lista desde 1000px. */
export function RivalsList({ rivals, total }: { rivals: readonly RivalProgress[]; total: number }) {
  if (rivals.length === 0) return null;
  return (
    <div className="flex gap-2 overflow-x-auto @min-tf-compu:flex-col @min-tf-compu:overflow-visible">
      {rivals.map(r => (
        <RivalChip key={r.id} name={r.name} progress={r.progress} total={total} done={r.done} />
      ))}
    </div>
  );
}
