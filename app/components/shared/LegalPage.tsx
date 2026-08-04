import Link from "next/link";
import { Brand } from "./Brand";

export function LegalPage({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#fbf7f2]">
      <header className="border-b border-[#e8ddd7]/80 bg-[#fffdfa]/90">
        <div className="app-shell flex h-16 items-center justify-between">
          <Brand />
          <Link
            href="/"
            className="rounded-full border border-[#ded1ca] bg-white px-4 py-2 text-sm font-medium hover:border-[#cbb7ae]"
          >
            返回首页
          </Link>
        </div>
      </header>
      <article className="mx-auto max-w-[760px] px-5 py-16 sm:py-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#b43b28]">
          使用说明
        </p>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-sm text-[#8c7e79]">最后更新：{updatedAt}</p>
        <div className="legal-copy mt-12 space-y-10 text-[15px] leading-8 text-[#544845]">
          {children}
        </div>
      </article>
    </main>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold tracking-[-0.02em] text-[#302421]">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
