import Link from "next/link";

// Shared placeholder for routes linked from the homepage that are not built
// yet (Awards Information, Sun* Kudos detail, Profile). Kept intentionally
// minimal — see plans/260722-1418-homepage-saa (scope: homepage only + stubs).
export function ComingSoon({ title, home }: { title: string; home: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#00101A] px-6 text-center text-white">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-white/60">Coming soon.</p>
      <Link
        href="/"
        className="rounded-full bg-[#FAE287] px-6 py-2.5 font-medium text-[#00101A] transition-opacity hover:opacity-90"
      >
        {home}
      </Link>
    </main>
  );
}
