"use client";

interface GoogleLoginButtonProps {
  /** Button label. Defaults to the design copy "LOGIN With Google". */
  label?: string;
  /** Disables the button and shows a spinner while auth is in flight. */
  pending?: boolean;
  /** Error message rendered below the button (e.g. auth failure). */
  error?: string;
  /** Click handler — wired to the real Supabase sign-in flow by the caller. */
  onSignIn?: () => void;
}

/**
 * Presentational Google sign-in button matching the SAA 2025 login design:
 * pale-yellow pill, bold dark label, Google "G" icon, hover elevation.
 */
export function GoogleLoginButton({
  label = "LOGIN With Google",
  pending = false,
  error,
  onSignIn = () => {},
}: GoogleLoginButtonProps) {
  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={onSignIn}
        disabled={pending}
        aria-busy={pending}
        className="group flex items-center gap-2 rounded-lg bg-[#FFEA9E] px-6 py-4 text-[22px] font-bold leading-7 text-[#00101A] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none"
      >
        <span>{label}</span>
        {pending ? (
          <span
            aria-hidden="true"
            className="h-6 w-6 animate-spin rounded-full border-2 border-[#00101A]/30 border-t-[#00101A]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- small static vector icon
          <img src="/login/google-icon.svg" alt="" width={24} height={24} aria-hidden="true" />
        )}
      </button>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
