import * as React from "react";
import { cn } from "@/lib/utils";

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  variant?: "default" | "field";
}

/**
 * Label component for form fields
 *
 * @example
 * <Label htmlFor="input-id">Field Label</Label>
 * <Label variant="field" htmlFor="input-id">Form Field Label</Label>
 */
const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, variant = "default", ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        variant === "field"
          ? "block mb-2 text-xs font-normal text-muted-foreground/80 uppercase tracking-wider"
          : "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    />
  )
);

Label.displayName = "Label";

export { Label }; 