interface LoginFooterProps {
  /** Copyright line, e.g. "Bản quyền thuộc về Sun* © 2025". */
  text: string;
}

/** Fixed-look bottom bar with a centered copyright line, divider on top. */
export function LoginFooter({ text }: LoginFooterProps) {
  return (
    <footer className="relative z-10 flex w-full items-center justify-center border-t border-[#2E3940] px-6 py-6 sm:px-[90px] sm:py-10">
      <p className="text-center text-sm font-bold leading-6 text-white sm:text-base">{text}</p>
    </footer>
  );
}
