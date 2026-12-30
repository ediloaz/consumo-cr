import type { ButtonHTMLAttributes } from "react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "quiet";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary shadow-soft hover:bg-primary-hover",
  secondary:
    "bg-surface text-ink ring-1 ring-line-strong ring-inset hover:bg-sunken",
  quiet: "text-primary hover:bg-primary-soft hover:text-on-primary-soft",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-control items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold whitespace-nowrap select-none",
        "transition-[background-color,color,transform] duration-(--motion-fast) ease-out-soft active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
