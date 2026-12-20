import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const APP_HORIZONTAL_PADDING = "px-4 sm:px-6 lg:px-8";

const containerSizeClasses = {
  full: "w-full",
  wide: "mx-auto w-full max-w-[1600px]",
  narrow: "mx-auto w-full max-w-5xl",
} as const;

export type PageContainerSize = keyof typeof containerSizeClasses;

interface PageContainerProps extends ComponentProps<"section"> {
  size?: PageContainerSize;
}

export function PageContainer({
  size = "full",
  className,
  ...props
}: PageContainerProps) {
  return (
    <section
      className={cn(
        "min-w-0 space-y-5 sm:space-y-6",
        containerSizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
