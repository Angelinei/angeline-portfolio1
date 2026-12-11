import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin · Angéline Poitout",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div lang="fr" className="min-h-svh bg-[#F8F7F2] text-[#20201E] selection:bg-[#7660D8] selection:text-white">
      <header className="border-b border-black/10">
        <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-5 sm:px-10">
          <Link href="/admin" className="text-sm font-medium tracking-[-0.02em]">
            Angéline Poitout · <span className="text-[#7660D8]">Admin</span>
          </Link>
          <Link href="/writing" className="text-xs text-black/50 transition-colors hover:text-[#7660D8]">
            Voir /writing ↗
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] px-5 pb-20 sm:px-10">{children}</main>
    </div>
  );
}
