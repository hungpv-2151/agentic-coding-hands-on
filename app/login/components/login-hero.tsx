import Image from "next/image";
import type { ReactNode } from "react";

interface LoginHeroProps {
  /** Accessible label for the "ROOT FURTHER" key-visual (rendered as a real design asset, not text). */
  title: string;
  /** First line of body copy. */
  subtitle: string;
  /** Second line of body copy ("call to action"). */
  tagline: string;
  /** The login button slot. */
  children: ReactNode;
}

/**
 * Hero content block: "ROOT FURTHER" key-visual, subtitle + tagline copy,
 * and a login-button slot. Sits over the artwork background rendered by the page.
 */
export function LoginHero({ title, subtitle, tagline, children }: LoginHeroProps) {
  return (
    <main className="relative z-10 flex flex-1 items-center px-6 py-16 sm:px-10 lg:px-[144px]">
      <div className="flex max-w-[496px] flex-col items-start gap-10 lg:gap-20">
        <Image
          src="/assets/images/root-further-logo.png"
          alt={title}
          width={451}
          height={200}
          priority
          className="h-auto w-[240px] sm:w-[320px] lg:w-[451px]"
        />
        <div className="flex flex-col items-start gap-6 lg:pl-4">
          <p className="text-lg font-bold leading-8 tracking-[0.5px] text-white lg:text-[20px] lg:leading-[40px]">
            {subtitle}
            <br />
            {tagline}
          </p>
          {children}
        </div>
      </div>
    </main>
  );
}
