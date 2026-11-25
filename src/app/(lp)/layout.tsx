import { LpFooter } from "@/components/lp/footer";

export default function LpLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">{children}</main>
      <LpFooter />
    </div>
  );
}
