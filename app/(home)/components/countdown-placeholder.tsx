/**
 * Static fallback for hero-section's `countdownSlot`. Reproduces the frosted
 * glass digit tiles from Figma (node 2167:9037 "mms_B1.3_Countdown") with the
 * literal mock values shown in the design ("20" / "20" / "20"). The live
 * ticking countdown is a separate component (out of this track's scope) that
 * the orchestrator passes in as `countdownSlot` at integration time.
 */

const UNITS = [
  { value: "20", label: "DAYS" },
  { value: "20", label: "HOURS" },
  { value: "20", label: "MINUTES" },
] as const;

function DigitBox({ digit }: { digit: string }) {
  return (
    <div className="relative flex h-[82px] w-[51px] shrink-0 items-center justify-center overflow-hidden rounded-lg">
      <div
        className="absolute inset-0 rounded-lg border-[0.5px] border-[#FFEA9E] opacity-50 backdrop-blur-[17px]"
        style={{ background: "linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.10) 100%)" }}
      />
      <span className="relative font-mono text-[49px] leading-none text-white tabular-nums">{digit}</span>
    </div>
  );
}

export function CountdownPlaceholder() {
  return (
    // mm:2167:9037
    <div className="flex items-center gap-10">
      {UNITS.map((unit) => (
        <div key={unit.label} className="flex flex-col items-start gap-3.5">
          <div className="flex items-center gap-3.5">
            {unit.value.split("").map((digit, index) => (
              <DigitBox key={index} digit={digit} />
            ))}
          </div>
          <span className="text-2xl font-bold leading-8 text-white">{unit.label}</span>
        </div>
      ))}
    </div>
  );
}
