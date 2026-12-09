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
