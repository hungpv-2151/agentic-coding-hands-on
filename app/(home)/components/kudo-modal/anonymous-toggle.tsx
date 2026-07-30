interface AnonymousToggleProps {
  label: string;
  nameLabel: string;
  namePlaceholder: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  name: string;
  onNameChange: (value: string) => void;
  nameError?: string;
}

/**
 * "Gửi ẩn danh" (Figma node 520:14099): checkbox + label. The design shows
 * only the unchecked state (component set 520:14091's other variants weren't
 * captured on this static frame), so the checked fill/checkmark below is a
 * standard interactive affordance in this modal's own palette, not a lifted
 * Figma value.
 *
 * The reveal-on-check name input has no spec item (clarifications.md flags
 * it as under-specified) — built optional per the locked decision, with its
 * copy left fully overridable via props for the design owner's eventual
 * answer.
 */
export function AnonymousToggle({
  label,
  nameLabel,
  namePlaceholder,
  checked,
  onCheckedChange,
  name,
  onNameChange,
  nameError,
}: AnonymousToggleProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* mm:I520:11647;520:14099 */}
      <label className="flex cursor-pointer items-center gap-4">
        <span className="relative inline-flex">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onCheckedChange(event.target.checked)}
            className="peer sr-only"
          />
          {/* mm:I520:11647;520:14099;520:14097 */}
          <span className="flex h-6 w-6 items-center justify-center rounded border border-[#999999] bg-white peer-checked:border-ink peer-checked:bg-ink">
            {checked && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 13L9 17L19 7"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </span>
        {/* mm:I520:11647;520:14099;520:14095 */}
        <span className="text-[22px] leading-7 font-bold text-ink">{label}</span>
      </label>

      {checked && (
        <div className="flex flex-col gap-1.5 pl-10">
          <label className="text-base leading-6 font-bold text-ink">{nameLabel}</label>
          <input
            type="text"
            value={name}
            placeholder={namePlaceholder}
            maxLength={50}
            aria-invalid={Boolean(nameError)}
            onChange={(event) => onNameChange(event.target.value)}
            className={`rounded-lg border bg-white px-6 py-4 text-base leading-6 font-bold tracking-[0.15px] text-ink placeholder:text-[#999999] focus:outline-none ${
              nameError ? "border-[#CF1322]" : "border-bronze"
            }`}
          />
          {nameError && <p className="text-sm text-[#CF1322]">{nameError}</p>}
        </div>
      )}
    </div>
  );
}
