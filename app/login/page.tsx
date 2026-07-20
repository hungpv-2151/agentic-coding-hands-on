import Image from "next/image";
import { LoginHeader } from "./components/login-header";
import { LoginHero } from "./components/login-hero";
import { LoginFooter } from "./components/login-footer";
import { GoogleSignIn } from "./google-signin";
import { DevEmailSignIn } from "./dev-email-signin";
import { getLoginMessages } from "@/lib/i18n/login-dictionary";

/**
 * SAA 2025 Login screen. Strings resolve from the NEXT_LOCALE cookie (VN/EN),
 * the Google button is wired to Supabase OAuth, and a dev-only email fallback
 * is shown outside production.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale, t } = await getLoginMessages();
  const { error } = await searchParams;
  const authError = error === "oauth" ? t.authError : undefined;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#00101A]">
      <div className="pointer-events-none absolute inset-0 z-0">
        <Image
          src="/login/hero-artwork.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #00101A 0%, #00101A 25.41%, rgba(0,16,26,0) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(0deg, #00101A 22.48%, rgba(0,16,26,0) 51.74%)",
          }}
        />
      </div>

      <LoginHeader locale={locale} />
      <LoginHero title={t.title} subtitle={t.subtitle} tagline={t.tagline}>
        <GoogleSignIn label={t.loginWithGoogle} error={authError} />
        {process.env.NODE_ENV !== "production" && <DevEmailSignIn />}
      </LoginHero>
      <LoginFooter text={t.copyright} />
    </div>
  );
}
