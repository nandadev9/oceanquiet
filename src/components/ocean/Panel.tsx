import { cn } from "@/lib/utils";

/**
 * The one surface of the app screens: a single sheet of tinted glass over the
 * scene. Screens are built from a few of these, never from a grid of small
 * cards of equal weight.
 */
export default function Panel({
  children,
  className,
  as: Tag = "section",
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "aside";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("oq-panel rounded-[28px] p-6 sm:p-8", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Small uppercase label that opens a block inside a panel. */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground", className)}>
      {children}
    </p>
  );
}

/**
 * The opening of every screen: a calm title in the moment voice and one line
 * that says what the screen is for. Actions sit to the right on wide screens.
 */
export function PageIntro({
  eyebrow,
  title,
  hint,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  hint?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-1">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="font-moment mt-1.5 text-3xl font-semibold tracking-tight text-foreground sm:text-[34px]">{title}</h1>
        {hint && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
