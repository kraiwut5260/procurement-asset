import type { Metadata } from "next";
import { Suspense } from "react";
import { IBM_Plex_Sans_Thai, Sarabun } from "next/font/google";
import { Sidebar } from "@/components/sidebar";
import "./globals.css";

const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const ibm = IBM_Plex_Sans_Thai({
  variable: "--font-ibm",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AssetProcure | ระบบจัดซื้อครุภัณฑ์",
  description: "Purchase Request → Purchase Order → Goods Receiving",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${sarabun.variable} ${ibm.variable} h-full`}>
      <body className="min-h-full antialiased">
        <div className="flex min-h-screen">
          <Suspense
            fallback={
              <aside className="flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-text" />
            }
          >
            <Sidebar />
          </Suspense>
          <main className="flex-1 overflow-auto p-6 md:p-8">
            <Suspense fallback={<div className="text-sm text-muted">กำลังโหลด...</div>}>
              {children}
            </Suspense>
          </main>
        </div>
      </body>
    </html>
  );
}
