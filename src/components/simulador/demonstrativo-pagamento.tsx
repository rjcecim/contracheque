import {
  COMPETENCIA,
  formatarMoeda,
  separarReferencia,
  type ResultadoFolha,
} from '@/domain/folha-pagamento';

export function DemonstrativoPagamento({ resultado }: { resultado: ResultadoFolha }) {
  const proventos = formatarMoeda(resultado.totalProventos);
  const descontos = formatarMoeda(resultado.totalDescontos);
  const liquido = formatarMoeda(resultado.liquido);

  return (
    <article
      data-testid="demonstrativo"
      className="demonstrativo overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10 print:rounded-none print:ring-0"
    >
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4 print:border-black">
        <div>
          <h2 className="text-lg font-semibold tracking-wide uppercase">
            Demonstrativo de pagamento
          </h2>
          <p className="text-sm text-muted-foreground print:text-black">{COMPETENCIA.orgao}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase print:text-black">
            Competência
          </p>
          <p className="text-lg font-semibold">{COMPETENCIA.rotulo}</p>
        </div>
      </header>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[36rem] text-sm print:min-w-0 print:text-xs">
          <caption className="sr-only">
            Rubricas do contracheque de {COMPETENCIA.rotulo} do {COMPETENCIA.sigla}
          </caption>
          <thead className="border-b text-xs tracking-wide text-muted-foreground uppercase print:text-black">
            <tr>
              <th className="w-16 px-4 py-2 text-center font-medium">Cód.</th>
              <th className="px-3 py-2 text-left font-medium">Descrição</th>
              <th className="w-28 px-3 py-2 text-center font-medium">Ref.</th>
              <th className="w-32 px-4 py-2 text-right font-medium">Proventos</th>
              <th className="w-32 px-4 py-2 text-right font-medium">Descontos</th>
            </tr>
          </thead>
          <tbody>
            {resultado.linhas.map((linha) => {
              const apresentacao = separarReferencia(linha.descricao);
              const provento = linha.natureza === 'provento';
              const valor = formatarMoeda(linha.valor);
              return (
                <tr
                  key={linha.codigo}
                  data-codigo={linha.codigo}
                  className="border-b border-border/70"
                >
                  <td className="px-4 py-2 text-center text-muted-foreground print:text-black">
                    {linha.codigo}
                  </td>
                  <td className="px-3 py-2 font-medium">{apresentacao.descricao}</td>
                  <td className="px-3 py-2 text-center text-muted-foreground print:text-black">
                    {apresentacao.referencia}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap text-emerald-700 print:text-black">
                    {provento ? valor : '-'}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap text-rose-700 print:text-black">
                    {provento ? '-' : valor}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <footer className="grid gap-4 border-t bg-muted/40 px-5 py-4 sm:grid-cols-3 print:bg-transparent print:text-black">
        <div>
          <p className="text-xs font-medium tracking-wide uppercase">Total de proventos</p>
          <p
            data-testid="total-proventos"
            className="text-xl font-semibold text-emerald-700 print:text-black"
          >
            {proventos}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium tracking-wide uppercase">Total de descontos</p>
          <p
            data-testid="total-descontos"
            className="text-xl font-semibold text-rose-700 print:text-black"
          >
            {descontos}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium tracking-wide uppercase">Líquido a receber</p>
          <p data-testid="liquido" className="text-2xl font-semibold text-primary print:text-black">
            {liquido}
          </p>
        </div>
      </footer>
    </article>
  );
}
