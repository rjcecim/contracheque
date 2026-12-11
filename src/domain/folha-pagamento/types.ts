import type Decimal from 'decimal.js';

export interface FaixaIr {
  faixa: number;
  limite?: number;
  aliquota: number;
  deducao: number;
}

/**
 * Parâmetros da tabela de IR do projeto.
 * `desconto_simplificado_mensal` e `reducao_mensal` são preservados no arquivo,
 * mas o motor não os aplica: o script legado também só lia faixas e a dedução por dependente.
 */
export interface ReducaoMensalIr {
  vigencia_inicio: string;
  limite_rendimento_reducao_integral: number;
  reducao_maxima: number;
  limite_rendimento_reducao_parcial: number;
  parcela_fixa: number;
  coeficiente: number;
}

export interface ParametrosIr {
  tabela_ir: FaixaIr[];
  deducao_por_dependente: number;
  desconto_simplificado_mensal: number;
  reducao_mensal: ReducaoMensalIr;
}

export type TabelaVencimentos = Record<string, Record<string, Record<string, number>>>;

export type TituloAcademico = 'nenhum' | 'especializacao' | 'mestrado' | 'doutorado';
export type FuncaoGratificada = 'nenhum' | 'gerente' | 'coordenador';

export interface EntradaFolha {
  cargo: string;
  classe: string;
  referencia: string;
  /** Percentual de 0 a 60. */
  adicionalTempoServico: number;
  titulos: TituloAcademico;
  cursos: boolean;
  funcaoGratificada: FuncaoGratificada;
  ferias: boolean;
  /**
   * Seleção preservada. O simulador legado não gera rubrica para o abono de permanência.
   */
  abonoPermanencia: boolean;
  dependentes: number;
  /** Percentual de 0 a 100 sobre a base de 80% do vencimento. */
  produtividade: number;
  /** Percentuais sucessivos, compostos sobre o valor já reajustado. */
  reajustes: number[];
  unimedBelem: boolean;
  sindicontas: boolean;
  audTce: boolean;
  astcempMensalidade: boolean;
  beneficiariosUniodonto: number;
}

export interface LinhaContracheque {
  codigo: string;
  descricao: string;
  natureza: 'provento' | 'desconto';
  valor: Decimal;
}

export interface ResultadoFolha {
  linhas: LinhaContracheque[];
  totalProventos: Decimal;
  totalDescontos: Decimal;
  liquido: Decimal;
  baseIr: Decimal;
  basePrevidencia: Decimal;
  remuneracao: Decimal;
  aliquotaIrrf: Decimal;
  aliquotaIrrfFerias: Decimal | null;
  gratificacaoAplicada: boolean;
  adicionalTempoServico: number;
  produtividade: number;
}

export const COMPETENCIA = {
  rotulo: 'Maio/2026',
  vigencia: '2026-05',
  orgao: 'Tribunal de Contas do Estado do Pará',
  sigla: 'TCE/PA',
} as const;
