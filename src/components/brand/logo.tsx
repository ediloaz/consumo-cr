import { SITE_NAME } from "@/site";
import { cx } from "@/components/ui/cx";

/** Brand mark: a consumption dial, partly charged in lime. Same art as the favicon. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      focusable="false"
      className={cx("shrink-0", className)}
    >
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M9.99 23.01A8.5 8.5 0 1 1 22.01 23.01"
        fill="none"
        className="stroke-white"
        strokeOpacity={0.3}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d="M9.99 23.01A8.5 8.5 0 0 1 20.25 9.64"
        fill="none"
        className="stroke-lime"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d="M16 17l2.6-4.5"
        className="stroke-white"
        strokeWidth={2.25}
        strokeLinecap="round"
      />
      <circle cx="16" cy="17" r="2" className="fill-white" />
    </svg>
  );
}

/** Mark plus wordmark. The text is real, so the link name reads "Consumo CR". */
export function Logo({ className }: { className?: string }) {
  const [first, ...rest] = SITE_NAME.split(" ");
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-8" />
      <span className="font-display text-lg font-semibold tracking-tight text-ink">
        {first} <span className="text-primary">{rest.join(" ")}</span>
      </span>
    </span>
  );
}
