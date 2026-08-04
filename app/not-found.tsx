import Link from "next/link";
import { Brand } from "./components/shared/Brand";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="max-w-md text-center">
        <div className="mb-9 flex justify-center"><Brand /></div>
        <p className="text-sm font-semibold tracking-[0.18em] text-[#b43b28]">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">这一页不在简历里</h1>
        <p className="mt-4 leading-7 text-[#786b67]">链接可能已经失效，或者这份简历已被删除。</p>
        <Link href="/" className="mt-8 inline-flex rounded-full bg-[#2e2321] px-6 py-3 text-sm font-semibold text-white hover:bg-[#4a3935]">
          返回首页
        </Link>
      </div>
    </main>
  );
}
