import { Simulador } from '@/components/simulador/simulador';
import { validarParametrosIr, validarTabelaVencimentos } from '@/domain/folha-pagamento';
import tabelaIr from '@/data/tabela_ir.json';
import vencimentos from '@/data/vencimentos.json';

const tabelaVencimentos = validarTabelaVencimentos(vencimentos);
const parametrosIr = validarParametrosIr(tabelaIr);

export default function HomePage() {
  return <Simulador vencimentos={tabelaVencimentos} parametrosIr={parametrosIr} />;
}
