import type { ComponentProps, ReactNode } from "react";

const modes = {
  primary: "bg-control-primary text-text-inverse hover:opacity-90",
  secondary: "bg-bg-secondary text-text-primary shadow-ring hover:bg-bg-tertiary",
  tertiary: "bg-control-selected text-text-primary hover:opacity-90",
  ghost: "text-text-secondary hover:bg-bg-tertiary hover:text-text-primary",
  dashed:
    "border border-dashed border-fill-tertiary text-text-secondary hover:text-text-primary",
  destructive: "bg-red-base text-text-inverse hover:opacity-90",
};

const sizes = {
  small: "h-6 min-w-6 rounded-6",
  regular: "h-7 min-w-7 rounded-8",
  large: "h-8 min-w-8 rounded-8",
};

export function Button({
  mode = "secondary",
  size = "regular",
  start,
  end,
  children,
  className = "",
  ...props
}: ComponentProps<"button"> & {
  mode?: keyof typeof modes;
  size?: keyof typeof sizes;
  start?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`flex shrink-0 items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-[background-color,color,opacity] duration-150 disabled:pointer-events-none disabled:opacity-50 ${children ? "px-2" : "px-1.5"} ${sizes[size]} ${modes[mode]} ${className}`}
      {...props}
    >
      {start}
      {children}
      {end}
    </button>
  );
}
