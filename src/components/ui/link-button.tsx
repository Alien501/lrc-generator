import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { buttonVariants } from "./button";

type LinkButtonProps = React.ComponentProps<"a"> & VariantProps<typeof buttonVariants>;

/** A link that looks like a `Button`. Links off the site open in a new tab. */
export function LinkButton({ className, variant = "default", size = "default", href = "", ...props }: LinkButtonProps) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
