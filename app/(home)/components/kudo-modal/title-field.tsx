import { IconChevronDown } from "@/components/icons";

interface TitleFieldProps {
  label: string;
  placeholder: string;
  hintExample: string;
  hintUsage: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/**
 * "Danh hiệu" (Figma node 1688:10448). Absent from all 26 specs and 57 test
 * cases but present and required (red asterisk) in the design — built per
 * the locked decision in clarifications.md. Reuses the same field chrome as
 * `RecipientField`, plus two grey hint lines underneath the input.
 *
 * The trailing chevron (Figma node 1688:10437;186:2761, componentId 186:1862
 * — identical to the recipient field's dropdown indicator) is decorative
 * here: this field has no dropdown behaviour, but the design's shared
 * "Text field" component carries the icon regardless, so it is rendered
 * faithfully and marked `aria-hidden`.
 */
export function TitleField({ label, placeholder, hintExample, hintUsage, value, onChange, error }: TitleFieldProps) {
  return (
    // mm:I520:11647;1688:10448
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      {/* mm:I520:11647;1688:10436 */}
      <div className="flex shrink-0 items-center gap-0.5 pt-4 lg:w-[146px]">
        <span className="text-[22px] leading-7 font-bold text-ink">{label}</span>
        <span className="text-base leading-5 font-bold text-[#CF1322]">*</span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        {/* mm:I520:11647;1688:10437 */}
        <div
          className={`flex items-center justify-between gap-4 rounded-lg border bg-white px-6 py-4 ${
            error ? "border-[#CF1322]" : "border-bronze"
          }`}
        >
          <input
            type="text"
            value={value}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            onChange={(event) => onChange(event.target.value)}
            className="w-full bg-transparent text-base leading-6 font-bold tracking-[0.15px] text-ink placeholder:text-[#999999] focus:outline-none"
          />
          <IconChevronDown width={24} height={24} className="shrink-0 text-[#999999]" aria-hidden="true" />
        </div>

        {/* mm:I520:11647;1688:10447 */}
        <p className="text-base leading-6 font-bold tracking-[0.15px] text-[#999999]">
          {hintExample}
          <br />
          {hintUsage}
        </p>

        {error && <p className="text-sm text-[#CF1322]">{error}</p>}
      </div>
    </div>
  );
}
