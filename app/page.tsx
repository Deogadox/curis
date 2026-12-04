import Link from "next/link";
import { Botao } from "@/components/ui/botao";
import { Carimbo, Fogueira, Selo } from "@/components/ui/selos";

const PASSOS = [
  { n: "I", titulo: "Coloque o edital", texto: "Envie o PDF ou cole o texto. As disciplinas viram territórios e cada tópico vira uma parada no mapa." },
  { n: "II", titulo: "Traga seu material", texto: "Apostilas, slides, anotações e links. Tudo vira a base das suas questões, sem inventar nada fora dele." },
  { n: "III", titulo: "Estude no caderno", texto: "Questões no estilo da banca, flashcards, resumos e revisão espaçada em 1, 3, 7, 15 e 30 dias." },
  { n: "IV", titulo: "Conquiste o castelo", texto: "Simulados cronometrados na proporção do edital. Cada acerto empurra seu token pelo mapa." },
];

export default function Home() {
  return (
    <main className="overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="font-titulo text-2xl font-bold">Curis</span>
        <Botao asChild variante="contorno" tamanho="p">
          <Link href="/login">Entrar</Link>
        </Botao>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-6 md:grid-cols-[1.1fr_1fr] md:pt-12">
        <div>
          <Carimbo cor="terracota" className="mb-4 text-sm">Para concurseiros</Carimbo>
          <h1 className="text-4xl font-bold leading-[1.05] md:text-6xl">
            Seu edital vira um <span className="marca">mapa</span>. Seu estudo, uma jornada.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-tinta/80">
            A Curis lê o edital e o seu material e monta o plano de estudos, as questões no estilo da banca, os flashcards, os resumos e os
            simulados. Você só precisa manter a fogueira acesa.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Botao asChild variante="terracota" tamanho="g">
              <Link href="/login">Começar a jornada</Link>
            </Botao>
            <Botao asChild variante="contorno" tamanho="g">
              <a href="#como-funciona">Como funciona</a>
            </Botao>
          </div>
        </div>

        <div className="relative">
          <svg viewBox="0 0 420 360" className="h-auto w-full" aria-hidden>
            <path d="M20 40 C 80 10, 200 30, 260 18 S 400 30, 404 60 L 398 300 C 340 330, 220 316, 150 334 S 30 330, 16 300 Z" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="3" />
            <path d="M50 80 C 120 60, 160 90, 210 80 L 200 170 C 150 180, 90 160, 46 172 Z" fill="#4A6741" fillOpacity=".16" stroke="#1E2A3A" strokeWidth="2" />
            <path d="M230 90 C 290 70, 340 90, 380 84 L 374 190 C 330 200, 280 180, 236 192 Z" fill="#C96F3B" fillOpacity=".16" stroke="#1E2A3A" strokeWidth="2" />
            <path d="M80 210 C 160 196, 260 220, 340 206 L 336 290 C 260 300, 160 286, 76 296 Z" fill="#D9A441" fillOpacity=".18" stroke="#1E2A3A" strokeWidth="2" />
            <text x="60" y="104" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize="15" fill="#1E2A3A">Português</text>
            <text x="246" y="112" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize="15" fill="#1E2A3A">Direito Adm.</text>
            <text x="92" y="232" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize="15" fill="#1E2A3A">Raciocínio Lógico</text>
            <path d="M80 140 C 110 120, 140 160, 170 140 S 230 120, 270 150 S 330 170, 350 150 M 350 150 C 360 190, 300 220, 260 250 S 150 250, 120 262" fill="none" stroke="#C96F3B" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" />
            {[[80, 140, 1], [170, 140, 1], [270, 150, 1], [350, 150, 0], [260, 250, 0], [120, 262, 0]].map(([x, y, ok], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="11" fill={ok ? "#4A6741" : "#FBF7ED"} stroke="#1E2A3A" strokeWidth="2.4" strokeDasharray={ok ? undefined : "3 2"} />
                {ok ? <path d="M-5 0 L-1.5 4 L5 -4" fill="none" stroke="#FBF7ED" strokeWidth="2.6" strokeLinecap="round" /> : null}
              </g>
            ))}
            <g transform="translate(350 122)">
              <path d="M0 16 L-6 6 L6 6 Z" fill="#1E2A3A" />
              <circle r="11" fill="#C96F3B" stroke="#1E2A3A" strokeWidth="2.5" />
              <path d="M-4 4 C -1 -1, 2 -5, 5 -6 C 4 -2, 1 2, -2 5" fill="none" stroke="#FBF7ED" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path d="M330 300 L330 270 L326 270 L326 262 L334 262 L334 266 L340 266 L340 262 L348 262 L348 266 L354 266 L354 262 L362 262 L362 270 L358 270 L358 300 Z" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="2" />
          </svg>
          <div className="absolute -right-2 top-4 md:-right-6">
            <Selo simbolo="7" nome="7 dias seguidos" tamanho={92} />
          </div>
          <div className="absolute bottom-8 left-0 flex items-center gap-2 rounded-full border-2 border-tinta bg-creme px-3 py-1 shadow-papel">
            <Fogueira streak={12} tamanho={28} />
            <span className="font-mono text-sm font-semibold">12 dias</span>
          </div>
        </div>
      </section>

      <section id="como-funciona" className="border-y-2 border-dashed border-tinta/30 bg-creme/60 py-16" style={{ backgroundImage: "var(--grain)" }}>
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold">Como a jornada funciona</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PASSOS.map((p) => (
              <div key={p.n} className="borda-traco bg-creme p-5 shadow-papel">
                <span className="font-titulo text-3xl font-bold text-terracota">{p.n}</span>
                <h3 className="mt-2 text-lg font-semibold">{p.titulo}</h3>
                <p className="mt-1 text-sm text-tinta/75">{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-xl font-semibold">Sem inventar conteúdo</h3>
            <p className="mt-2 text-sm text-tinta/75">Cada questão traz a fonte: o material e a página do trecho que sustenta o gabarito.</p>
          </div>
          <div>
            <h3 className="text-xl font-semibold">No estilo da sua banca</h3>
            <p className="mt-2 text-sm text-tinta/75">CEBRASPE (Certo/Errado), FGV, FCC, CESGRANRIO, VUNESP ou múltipla escolha tradicional.</p>
          </div>
          <div>
            <h3 className="text-xl font-semibold">Plano que se ajusta</h3>
            <p className="mt-2 text-sm text-tinta/75">O cronograma semanal prioriza o que pesa mais no edital e onde você mais erra.</p>
          </div>
        </div>
      </section>

      <footer className="border-t-2 border-dashed border-tinta/30 py-6 text-center font-mono text-xs text-tinta/60">Curis · feito para quem estuda para concursos</footer>
    </main>
  );
}
