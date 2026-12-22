import clsx from "clsx";

// Numbered page picker (1, 2, 3, ...) instead of just prev/next arrows, so
// jumping straight to a page you already know is one tap instead of several.
// Shared verbatim by LocalGame and ConfigPanel — both page the same long
// DEFAULT_CATEGORIES list.
export function PageNumbers({
  pageCount,
  currentPage,
  onChange,
}: {
  pageCount: number;
  currentPage: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="mb-3.5 flex flex-wrap gap-2">
      {Array.from({ length: pageCount }, (_, i) => i).map(i => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          aria-current={i === currentPage ? "page" : undefined}
          className={clsx(
            "h-[34px] min-w-[34px] cursor-pointer rounded-lg border px-1 font-[inherit] text-[13px] font-bold",
            i === currentPage
              ? "border-[rgba(127,119,221,0.6)] bg-linear-135/srgb from-[#7F77DD] to-[#534AB7] text-white"
              : "border-white/[0.12] bg-white/[0.04] text-[#9089c0]",
          )}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}
