import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import { cx } from "../utils";

export type ButtonVariant = "default" | "accent" | "ink" | "ghost" | "danger";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width. */
  block?: boolean;
  /** Shows a blinking block cursor and sets aria-busy. */
  busy?: boolean;
  /** Trailing glyph that nudges forward on hover. `true` renders →, flipped in right-to-left text. */
  arrow?: boolean | ReactNode;
  disabled?: boolean;
}

type AsButton = ButtonOwnProps & ComponentPropsWithRef<"button"> & { href?: undefined };
type AsAnchor = ButtonOwnProps & Omit<ComponentPropsWithRef<"a">, "type"> & { href: string };
export type ButtonProps = AsButton | AsAnchor;

function classes({ variant = "default", size = "md", block }: ButtonOwnProps, extra?: string) {
  return cx(
    "amo-btn",
    variant !== "default" && `amo-btn--${variant}`,
    size !== "md" && `amo-btn--${size}`,
    block && "amo-btn--block",
    extra,
  );
}

function content(children: ReactNode, arrow: ButtonOwnProps["arrow"]) {
  if (!arrow) return children;
  return (
    <>
      {children}
      <span className={cx("amo-btn__arrow", arrow === true && "amo-mirror")} aria-hidden="true">{arrow === true ? "→" : arrow}</span>
    </>
  );
}

/**
 * Mono, uppercase, square. Hover lifts onto a hard shadow.
 * Pass `href` to render an `<a>`.
 * ```tsx
 * <Button variant="accent" arrow>Add to server</Button>
 * <Button href="/docs" variant="ink">Docs</Button>
 * ```
 */
export function Button(props: ButtonProps) {
  const { variant, size, block, busy, arrow, disabled, className, children, ...rest } = props;
  const cls = classes({ variant, size, block }, className);

  if (rest.href !== undefined) {
    const { onClick, ...anchor } = rest as Omit<AsAnchor, keyof ButtonOwnProps>;
    return (
      <a
        {...anchor}
        className={cls}
        aria-disabled={disabled || undefined}
        aria-busy={busy || undefined}
        tabIndex={disabled ? -1 : anchor.tabIndex}
        href={disabled ? undefined : anchor.href}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => (disabled ? e.preventDefault() : onClick?.(e))}
      >
        {content(children, arrow)}
      </a>
    );
  }

  const { type = "button", ...button } = rest as Omit<AsButton, keyof ButtonOwnProps>;
  return (
    <button {...button} type={type} className={cls} disabled={disabled} aria-busy={busy || undefined}>
      {content(children, arrow)}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** Accessible name. Required: the button has no visible text. */
  label: string;
  /** The glyph or <svg>. Hidden from assistive tech. */
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Circle instead of square, for circled-glyph buttons. */
  round?: boolean;
}

/** Square (or round) icon-only button. */
export function IconButton({ label, icon, variant, size, round, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={classes({ variant, size }, cx("amo-icon-btn", round && "amo-icon-btn--round", className))}
      {...rest}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}

/** Buttons sharing borders with no gaps. Give it an aria-label. */
export function ButtonGroup({ className, role = "group", ...rest }: ComponentPropsWithRef<"div">) {
  return <div role={role} className={cx("amo-btn-group", className)} {...rest} />;
}
