import { cn } from "@/lib/utils";

/** Cartão de papel com traço desenhado à mão. */
export function Papel({ className, tracejado, ...props }: React.HTMLAttributes<HTMLDivElement> & { tracejado?: boolean }) {
  return (
    <div
      className={cn(
        "bg-creme p-5 shadow-papel",
        tracejado ? "borda-mao shadow-none bg-creme/60" : "borda-traco",
        className,
      )}
      style={{ backgroundImage: "var(--grain)" }}
      {...props}
    />
  );
}

export function TituloSecao({ children, sub, className }: { children: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3", className)}>
      <h2 className="text-xl font-semibold">{children}</h2>
      {sub && <p className="text-sm text-tinta/65">{sub}</p>}
      <svg className="mt-1 h-2 w-28 text-terracota" viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden>
        <path d="M2 5 C 20 1, 40 7, 60 4 S 100 2, 118 5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function Vazio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="borda-mao p-6 text-center">
      <p className="font-titulo text-lg">{titulo}</p>
      {children && <div className="mt-2 text-sm text-tinta/70">{children}</div>}
    </div>
  );
}

export function Aviso({ tipo = "info", children, className }: { tipo?: "info" | "erro" | "ok"; children: React.ReactNode; className?: string }) {
  const cores = { info: "border-terra text-terra bg-terra/5", erro: "border-correcao text-correcao bg-correcao/5", ok: "border-musgo text-musgo bg-musgo/5" };
  return <div className={cn("rounded-lg border-2 border-dashed px-4 py-3 text-sm", cores[tipo], className)}>{children}</div>;
}
