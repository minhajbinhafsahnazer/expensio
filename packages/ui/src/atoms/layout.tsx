import React from "react";
import { cn } from "../utils";

export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {}

export const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "min-h-screen w-full bg-[#f8f8fa] text-slate-900 flex flex-col justify-between overflow-x-hidden selection:bg-emerald-500 selection:text-white",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
AppShell.displayName = "AppShell";

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

export const Container = React.forwardRef<HTMLDivElement, ContainerProps>(
  ({ className, size = "md", children, ...props }, ref) => {
    const sizeClasses = {
      sm: "max-w-md",
      md: "max-w-lg",
      lg: "max-w-2xl",
      xl: "max-w-5xl",
      "2xl": "max-w-7xl",
      full: "max-w-full",
    };

    return (
      <div
        ref={ref}
        className={cn("w-full mx-auto px-4 sm:px-6", sizeClasses[size], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Container.displayName = "Container";

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: "row" | "column";
  gap?: 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between";
}

export const Stack = React.forwardRef<HTMLDivElement, StackProps>(
  ({ className, direction = "column", gap = 4, align = "stretch", justify = "start", children, ...props }, ref) => {
    const gapClasses = {
      1: "gap-1",
      2: "gap-2",
      3: "gap-3",
      4: "gap-4",
      5: "gap-5",
      6: "gap-6",
      8: "gap-8",
      10: "gap-10",
      12: "gap-12",
    };

    const alignClasses = {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
    };

    const justifyClasses = {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "flex",
          direction === "column" ? "flex-col" : "flex-row",
          gapClasses[gap],
          alignClasses[align],
          justifyClasses[justify],
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Stack.displayName = "Stack";

export interface SpacerProps {
  size?: 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;
  axis?: "horizontal" | "vertical";
}

export const Spacer: React.FC<SpacerProps> = ({ size = 4, axis = "vertical" }) => {
  const sizeMap = {
    1: axis === "vertical" ? "h-1" : "w-1",
    2: axis === "vertical" ? "h-2" : "w-2",
    3: axis === "vertical" ? "h-3" : "w-3",
    4: axis === "vertical" ? "h-4" : "w-4",
    5: axis === "vertical" ? "h-5" : "w-5",
    6: axis === "vertical" ? "h-6" : "w-6",
    8: axis === "vertical" ? "h-8" : "w-8",
    10: axis === "vertical" ? "h-10" : "w-10",
    12: axis === "vertical" ? "h-12" : "w-12",
  };

  return <div className={cn("flex-shrink-0", sizeMap[size])} aria-hidden="true" />;
};

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {}

export const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("w-full h-[1px] bg-slate-200/80 my-2", className)}
        {...props}
      />
    );
  }
);
Divider.displayName = "Divider";

export interface PageContainerProps extends ContainerProps {
  padded?: boolean;
}

export const PageContainer = React.forwardRef<HTMLDivElement, PageContainerProps>(
  ({ className, size = "2xl", padded = true, children, ...props }, ref) => {
    return (
      <Container
        ref={ref}
        size={size}
        className={cn(
          padded && "pt-safe md:pt-5 pb-28",
          className
        )}
        {...props}
      >
        {children}
      </Container>
    );
  }
);
PageContainer.displayName = "PageContainer";

export interface PageSectionProps extends React.HTMLAttributes<HTMLElement> {
  gap?: 3 | 4 | 6;
}

export const PageSection = React.forwardRef<HTMLElement, PageSectionProps>(
  ({ className, gap = 4, children, ...props }, ref) => {
    const gapClasses = {
      3: "space-y-3",
      4: "space-y-4",
      6: "space-y-6",
    };

    return (
      <section ref={ref} className={cn(gapClasses[gap], className)} {...props}>
        {children}
      </section>
    );
  }
);
PageSection.displayName = "PageSection";

export interface ContentGridProps extends React.HTMLAttributes<HTMLDivElement> {
  preset?: "8-4" | "7-5" | "6-6" | "3-col" | "2-col";
  align?: "start" | "stretch";
}

export const ContentGrid = React.forwardRef<HTMLDivElement, ContentGridProps>(
  ({ className, preset = "8-4", align = "start", children, ...props }, ref) => {
    const presetClasses = {
      "8-4": "grid-cols-1 lg:grid-cols-12",
      "7-5": "grid-cols-1 lg:grid-cols-12",
      "6-6": "grid-cols-1 lg:grid-cols-2",
      "2-col": "grid-cols-1 md:grid-cols-2",
      "3-col": "grid-cols-1 md:grid-cols-3",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "grid gap-6 lg:gap-8 w-full",
          presetClasses[preset],
          align === "stretch" ? "items-stretch" : "items-start",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
ContentGrid.displayName = "ContentGrid";
