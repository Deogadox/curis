import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const botao = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[transform,box-shadow,background-color] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-dourado [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        tinta: "bg-tinta text-creme border-2 border-tinta shadow-papel hover:bg-tinta-suave",
        terracota: "bg-terracota text-creme border-2 border-tinta shadow-papel hover:brightness-105",
        musgo: "bg-musgo text-creme border-2 border-tinta shadow-papel hover:brightness-110",
        contorno: "bg-creme text-tinta border-2 border-tinta shadow-papel hover:bg-pergaminho",
        fantasma: "text-tinta hover:bg-tinta/5",
        perigo: "bg-creme text-correcao border-2 border-correcao hover:bg-correcao/5",
      },
      tamanho: {
        p: "h-8 px-3 text-sm rounded-[8px_10px_8px_10px]",
        m: "h-10 px-4 text-sm rounded-[10px_13px_9px_12px]",
        g: "h-12 px-6 text-base rounded-[12px_15px_11px_14px]",
        icone: "size-10 rounded-full",
      },
    },
    defaultVariants: { variante: "tinta", tamanho: "m" },
  },
);

export interface BotaoProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof botao> {
  asChild?: boolean;
}

export const Botao = React.forwardRef<HTMLButtonElement, BotaoProps>(
  ({ className, variante, tamanho, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(botao({ variante, tamanho, className }))} ref={ref} {...props} />;
  },
);
Botao.displayName = "Botao";
