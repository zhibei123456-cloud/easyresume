import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="简页首页"
      className="inline-flex items-center gap-2.5 font-semibold tracking-[-0.02em] text-[#2e2321]"
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-xl bg-[#b43b28] text-[15px] font-bold text-white shadow-[0_6px_18px_rgba(180,59,40,.22)]"
      >
        简
      </span>
      {!compact && <span className="text-[18px]">简页</span>}
    </Link>
  );
}
