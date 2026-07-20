import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { logout } from "./actions";

// Minimal protected page — the post-login destination. proxy.ts guards this
// route, and we re-check here as defense in depth (see Next.js auth guide).
export default async function TodoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 px-6 text-zinc-50">
      <h1 className="text-3xl font-semibold tracking-tight">Welcome to SAA 2025</h1>
      <p className="text-zinc-400">
        Signed in as <span className="font-medium text-zinc-200">{user.email}</span>
      </p>
      <form action={logout}>
        <button
          type="submit"
          className="rounded-full bg-zinc-100 px-6 py-2.5 font-medium text-zinc-900 transition-colors hover:bg-white"
        >
          Log out
        </button>
      </form>
    </main>
  );
}
