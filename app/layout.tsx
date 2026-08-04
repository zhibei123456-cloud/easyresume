import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

const siteMetadata: Metadata = {
  title: {
    default: "简页 · 在线简历编辑器",
    template: "%s · 简页",
  },
  description:
    "专注内容与排版的在线简历工作台。本地模式无需登录，云端模式可跨设备保存。",
  applicationName: "简页",
  keywords: ["简历", "在线简历", "简历编辑器", "PDF 简历"],
  openGraph: {
    title: "简页 · 在线简历编辑器",
    description: "从内容梳理到 PDF 导出，一处完成。",
    type: "website",
    locale: "zh_CN",
    images: [
      {
        url: "/social-preview.png",
        width: 1731,
        height: 877,
        alt: "暖色书桌上的专业简历排版",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "简页 · 在线简历编辑器",
    description: "从内容梳理到 PDF 导出，一处完成。",
    images: ["/social-preview.png"],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host?.startsWith("localhost") ? "http" : "https");
  let metadataBase = new URL("http://localhost:3000");
  if (host) {
    try {
      metadataBase = new URL(`${protocol}://${host}`);
    } catch {
      // Keep the local fallback for malformed proxy headers.
    }
  }
  return { ...siteMetadata, metadataBase };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fbf7f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
