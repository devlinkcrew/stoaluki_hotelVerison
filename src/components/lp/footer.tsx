import Link from "next/link";
import Image from "next/image";

export function LpFooter() {
  return (
    <footer className="bg-gray-50 border-t border-emerald-100">
      <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="やどあるき" width={24} height={24} className="w-6 h-6 rounded" />
          <span className="text-sm font-bold text-gray-800">やどあるき</span>
        </Link>
        <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} LiNKCREW</p>
      </div>
    </footer>
  );
}
