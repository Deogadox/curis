import * as React from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full bg-creme border-2 border-tinta/70 rounded-[9px_12px_8px_11px] px-3 py-2 text-tinta placeholder:text-tinta/40 focus:outline-none focus:border-tinta focus:ring-3 focus:ring-dourado/40";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(base, "h-10", className)} {...props} />,
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => <textarea ref={ref} className={cn(base, "min-h-28", className)} {...props} />,
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => <select ref={ref} className={cn(base, "h-10 pr-8", className)} {...props} />,
);
Select.displayName = "Select";

export function Rotulo({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1 block text-sm font-semibold text-tinta", className)} {...props} />;
}

export function Campo({ rotulo, dica, children, className }: { rotulo: string; dica?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Rotulo>{rotulo}</Rotulo>
      {children}
      {dica && <p className="mt-1 text-xs text-tinta/60">{dica}</p>}
    </div>
  );
}
