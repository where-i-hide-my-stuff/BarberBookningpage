import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

/** Class string for anything that should look like a card (including selectable buttons). */
export const cardStyles = "rounded-lg border border-border bg-card text-card-foreground";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn(cardStyles, "p-5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("font-display text-xl font-semibold", className)} {...props} />;
}
