import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "やどあるきとは | 月替わりホテル・旅館特集マップ",
  description:
    "やどあるきは、月替わりのテーマに沿って厳選されたホテル・旅館をマップ上で紹介する宿泊特集アプリです。",
};

/* ─── Device Frames ─── */

function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto ${className}`} style={{ maxWidth: 280 }}>
      <div className="bg-[#1a1a1a] rounded-[2.8rem] p-[7px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.4)]">
        {/* Dynamic Island */}
        <div className="absolute top-[11px] left-1/2 -translate-x-1/2 w-[80px] h-[24px] bg-black rounded-full z-10" />
        {/* Screen */}
        <div className="relative rounded-[2.4rem] overflow-hidden aspect-[9/19.5] bg-black">
          {children}
        </div>
      </div>
      {/* Side buttons */}
      <div className="absolute right-[-2px] top-[26%] w-[3px] h-9 bg-[#2a2a2a] rounded-l" />
      <div className="absolute left-[-2px] top-[22%] w-[3px] h-5 bg-[#2a2a2a] rounded-r" />
      <div className="absolute left-[-2px] top-[30%] w-[3px] h-8 bg-[#2a2a2a] rounded-r" />
      <div className="absolute left-[-2px] top-[38%] w-[3px] h-8 bg-[#2a2a2a] rounded-r" />
    </div>
  );
}

function LaptopFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto ${className}`} style={{ maxWidth: 800 }}>
      {/* Screen */}
      <div className="bg-[#2a2a2a] rounded-t-xl pt-6 pb-2 px-2 relative">
        {/* Camera */}
        <div className="absolute top-[9px] left-1/2 -translate-x-1/2 w-[7px] h-[7px] rounded-full bg-[#444]" />
        <div className="relative rounded-lg overflow-hidden aspect-[16/10] bg-black">
          {children}
        </div>
      </div>
      {/* Base */}
      <div className="relative">
        <div className="bg-[#3a3a3a] h-[12px] rounded-b-sm" />
        <div className="bg-[#333] h-[5px] rounded-b-xl mx-auto" style={{ width: "38%" }} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════ */
/*              MAIN PAGE                 */
/* ═══════════════════════════════════════ */

export default function AboutPage() {
  return (
    <>
      {/* ──── Hero ──── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-emerald-50/50">
        {/* Background decoration */}
        <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-emerald-200/30 to-teal-100/20 blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-teal-200/20 to-emerald-100/10 blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-6 pt-16 sm:pt-24 pb-8 sm:pb-16">
          {/* Text */}
          <div className="text-center max-w-2xl mx-auto">
            <p className="inline-block text-xs font-semibold text-[#2d5a4c] bg-emerald-100 rounded-full px-4 py-1.5 tracking-wider uppercase">
              ホテル・旅館 特集マップアプリ
            </p>
            <h1 className="mt-6 text-4xl sm:text-6xl font-bold text-gray-900 leading-[1.15] tracking-tight">
              心ほどける
              <span className="bg-gradient-to-r from-[#2d5a4c] to-teal-600 bg-clip-text text-transparent">「名宿」</span>
              に<br />出会う旅へ
            </h1>
            <p className="mt-5 text-lg text-gray-500 leading-relaxed">
              月替わりの特集テーマで厳選されたホテル・旅館を<br className="hidden sm:block" />
              マップ上で直感的に探せるアプリです
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/"
                className="bg-gradient-to-r from-[#2d5a4c] to-teal-700 text-white font-bold px-8 py-3.5 rounded-full shadow-lg shadow-emerald-900/25 hover:shadow-xl hover:shadow-emerald-900/30 transition-all hover:-translate-y-0.5"
              >
                マップを開く
              </Link>
              <a
                href="#features"
                className="text-gray-500 font-medium px-6 py-3.5 hover:text-[#2d5a4c] transition-colors flex items-center gap-1"
              >
                詳しく見る
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </a>
            </div>
          </div>

          {/* Laptop mockup with desktop screenshot */}
          <div className="mt-12 sm:mt-16 relative">
            <LaptopFrame>
              <Image
                src="/lp/screenshot-desktop.png"
                alt="やどあるき デスクトップ画面"
                fill
                sizes="800px"
                className="object-cover object-center"
              />
            </LaptopFrame>

            {/* Floating phone mockup */}
            <div className="hidden lg:block absolute -right-4 bottom-6 w-[200px] rotate-[-3deg]">
              <PhoneFrame className="!mx-0">
                <Image
                  src="/lp/screenshot-mobile.png"
                  alt="やどあるき モバイル画面"
                  fill
                  sizes="200px"
                  className="object-cover object-top"
                />
              </PhoneFrame>
            </div>
          </div>
        </div>
      </section>

      {/* ──── Stats Strip ──── */}
      <section className="border-y border-emerald-100 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-3 gap-6 text-center">
          {[
            { num: "月替わり", desc: "テーマが毎月変わる" },
            { num: "厳選", desc: "こだわりのホテル・旅館のみ" },
            { num: "無料", desc: "すべての機能が使える" },
          ].map((item, i) => (
            <div key={i}>
              <p className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-[#2d5a4c] to-teal-600 bg-clip-text text-transparent">
                {item.num}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-gray-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ──── Features ──── */}
      <section id="features" className="py-20 sm:py-28 bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-center text-xs font-semibold text-[#2d5a4c] uppercase tracking-wider">Features</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-center text-gray-900">
            やどあるきの特徴
          </h2>

          {/* Feature 1: Map Discovery - Phone mockup */}
          <div className="mt-16 sm:mt-24 flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <div className="md:w-2/5 flex justify-center">
              <PhoneFrame>
                <Image
                  src="/lp/screenshot-mobile.png"
                  alt="マップでホテル・旅館を発見"
                  fill
                  sizes="280px"
                  className="object-cover object-top"
                />
              </PhoneFrame>
            </div>
            <div className="md:w-3/5 text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-100">
                <svg className="w-6 h-6 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <h3 className="mt-4 text-2xl font-bold text-gray-900">
                マップで直感的に発見
              </h3>
              <p className="mt-3 text-gray-500 leading-relaxed">
                厳選されたホテル・旅館がマップ上にプロットされているから、
                ロケーションと宿の雰囲気を一目で把握できます。
                気になるマーカーをタップするだけで、宿の情報をすぐにチェック。
              </p>
            </div>
          </div>

          {/* Feature 2: Desktop Experience - Laptop mockup */}
          <div className="mt-20 sm:mt-28 flex flex-col md:flex-row-reverse items-center gap-10 md:gap-16">
            <div className="md:w-3/5 flex justify-center">
              <LaptopFrame className="w-full">
                <Image
                  src="/lp/screenshot-desktop.png"
                  alt="デスクトップでの表示"
                  fill
                  sizes="800px"
                  className="object-cover object-center"
                />
              </LaptopFrame>
            </div>
            <div className="md:w-2/5 text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-100">
                <svg className="w-6 h-6 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="mt-4 text-2xl font-bold text-gray-900">
                月替わりの特集テーマ
              </h3>
              <p className="mt-3 text-gray-500 leading-relaxed">
                「箱根・伊豆の隠れ家温泉宿」「絶景オーシャンビューのリゾートホテル」など、
                毎月テーマが変わるから何度訪れても新鮮な出会いがあります。
                コレクションを切り替えて、いろんな特集を楽しめます。
              </p>
            </div>
          </div>

          {/* Feature 3: Favorites - Both devices */}
          <div className="mt-20 sm:mt-28 flex flex-col md:flex-row items-center gap-10 md:gap-16">
            <div className="md:w-2/5 flex justify-center">
              <div className="relative">
                <PhoneFrame>
                  <Image
                    src="/lp/screenshot-mobile.png"
                    alt="お気に入り保存"
                    fill
                    sizes="280px"
                    className="object-cover object-center"
                  />
                </PhoneFrame>
              </div>
            </div>
            <div className="md:w-3/5 text-center md:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-100">
                <svg className="w-6 h-6 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h3 className="mt-4 text-2xl font-bold text-gray-900">
                お気に入りに保存
              </h3>
              <p className="mt-3 text-gray-500 leading-relaxed">
                AIが生成した紹介文やハイライト、所在地、チェックイン時間、予約サイト評価まで
                宿の情報がひと目でわかります。
                泊まりたい宿はワンタップでお気に入り保存。いつでも次の旅の計画に役立てられます。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ──── How It Works ──── */}
      <section className="py-20 sm:py-28 bg-gradient-to-b from-emerald-50/60 to-white">
        <div className="max-w-4xl mx-auto px-6">
          <p className="text-center text-xs font-semibold text-[#2d5a4c] uppercase tracking-wider">How it works</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-center text-gray-900">
            かんたん3ステップ
          </h2>
          <div className="mt-14 grid sm:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "特集を選ぶ",
                desc: "月替わりのテーマから、気になる宿泊特集を選択",
                icon: (
                  <svg className="w-7 h-7 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                ),
              },
              {
                step: "02",
                title: "マップで探す",
                desc: "気になるエリアを散策して、マーカーをタップ",
                icon: (
                  <svg className="w-7 h-7 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                ),
              },
              {
                step: "03",
                title: "お気に入り保存",
                desc: "泊まりたい宿をお気に入りに保存して、いつでも確認",
                icon: (
                  <svg className="w-7 h-7 text-[#2d5a4c]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                ),
              },
            ].map((item, i) => (
              <div key={i} className="relative bg-white rounded-2xl p-6 shadow-sm border border-emerald-100/60 text-center hover:shadow-md transition-shadow">
                <span className="text-[40px] font-black text-emerald-100 absolute top-3 right-4 leading-none select-none">{item.step}</span>
                <div className="relative w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-gray-900">{item.title}</h3>
                <p className="mt-2 text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──── CTA ──── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#2d5a4c] to-teal-800">
        <div className="absolute top-[-50%] right-[-20%] w-[600px] h-[600px] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-30%] left-[-10%] w-[400px] h-[400px] rounded-full bg-white/5 blur-3xl" />

        <div className="relative max-w-4xl mx-auto px-6 py-20 sm:py-28 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
            さあ、特別なひとときを過ごす
            <br className="sm:hidden" />
            「名宿」を探しに
          </h2>
          <p className="mt-4 text-white/80 text-lg">
            やどあるきで、まだ知らないお気に入りの宿を見つけよう
          </p>
          <Link
            href="/"
            className="mt-8 inline-block bg-white text-[#2d5a4c] font-bold px-10 py-4 rounded-full shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 text-lg"
          >
            マップを開く
          </Link>
        </div>
      </section>
    </>
  );
}
