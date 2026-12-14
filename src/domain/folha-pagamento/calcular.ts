import Decimal from 'decimal.js';

import { cargoRecebeGratificacaoNivelSuperior } from './cargos';
import { calcularImpostoRenda } from './ir';
import { decimalDeNumero, formatarAliquota } from './moeda';
import {
  CARGO_BASE_FUNCAO_GRATIFICADA,
  LIMITE_ATS,
  LIMITE_PRODUTIVIDADE,
  ORDEM_RUBRICAS,
  TAXAS,
} from './parametros';
import type {
  EntradaFolha,
  LinhaContracheque,
  ParametrosIr,
  ResultadoFolha,
  TabelaVencimentos,
  TituloAcademico,
} from './types';

/**
 * Ordem das operações, igual à de `calcularSalario` no simulador anterior:
 * 1. Vencimento da tabela e reajustes sucessivos compostos.
 * 2. Cursos (10%) e títulos sobre o vencimento reajustado.
 * 3. Gratificação de nível superior (80%), só para os cargos elegíveis, em rubrica própria.
 * 4. Função gratificada sobre o Auditor A/1, com os mesmos reajustes.
 * 5. Abono de produtividade (90% do vencimento × percentual), antes do ATS.
 * 6. ATS sobre vencimento + gratificação + títulos + função + abono. Cursos ficam de fora.
 * 7. Base de previdência = essa mesma soma (sem cursos). FINANPREV = 14%.
 * 8. Base de IR = proventos mensais, inclusive cursos, menos FINANPREV e dependentes.
 * 9. Férias = 1/3 da remuneração (com cursos). O IR das férias não desconta o FINANPREV.
 * Os valores permanecem em decimal exato. O arredondamento half-up para centavos
 * ocorre só na apresentação, como o `toLocaleString` do legado.
 */
export function calcularFolha(
  entrada: EntradaFolha,
  vencimentos: TabelaVencimentos,
  parametrosIr: ParametrosIr,
): ResultadoFolha {
  const adicionalTempoServico = limitar(entrada.adicionalTempoServico, 0, LIMITE_ATS, 0);
  const produtividade = limitar(entrada.produtividade, 0, LIMITE_PRODUTIVIDADE, 100);
  const dependentes = inteiroNaoNegativo(entrada.dependentes);
  const beneficiarios = inteiroNaoNegativo(entrada.beneficiariosUniodonto);
  const reajustes = entrada.reajustes.filter((percentual) => Number.isFinite(percentual));

  const vencimento = aplicarReajustes(
    buscarVencimento(vencimentos, entrada.cargo, entrada.classe, entrada.referencia),
    reajustes,
  );
  const cursos = entrada.cursos ? vencimento.times(TAXAS.cursos) : new Decimal(0);
  const titulos = vencimento.times(percentualTitulo(entrada.titulos));
  const gratificacaoAplicada = cargoRecebeGratificacaoNivelSuperior(entrada.cargo);
  const gratificacao = gratificacaoAplicada
    ? vencimento.times(TAXAS.gratificacaoNivelSuperior)
    : new Decimal(0);
  const funcao = calcularFuncaoGratificada(entrada.funcaoGratificada, vencimentos, reajustes);
  const abono = vencimento
    .times(TAXAS.abonoProdutividade)
    .times(new Decimal(produtividade).div(100));
  const baseAts = vencimento.plus(gratificacao).plus(titulos).plus(funcao).plus(abono);
  const ats = baseAts.times(new Decimal(adicionalTempoServico).div(100));
  const basePrevidencia = vencimento
    .plus(gratificacao)
    .plus(titulos)
    .plus(ats)
    .plus(abono)
    .plus(funcao);
  const finanprev = basePrevidencia.times(TAXAS.finanprev);
  const deducaoDependentes = decimalDeNumero(parametrosIr.deducao_por_dependente).times(
    dependentes,
  );
  const baseIr = vencimento
    .plus(gratificacao)
    .plus(ats)
    .plus(titulos)
    .plus(cursos)
    .plus(abono)
    .plus(funcao)
    .minus(finanprev)
    .minus(deducaoDependentes);
  const ir = calcularImpostoRenda(baseIr, parametrosIr.tabela_ir);

  let ferias = new Decimal(0);
  let irFerias = new Decimal(0);
  let aliquotaIrrfFerias: Decimal | null = null;
  if (entrada.ferias) {
    ferias = vencimento
      .plus(gratificacao)
      .plus(ats)
      .plus(cursos)
      .plus(titulos)
      .plus(abono)
      .plus(funcao)
      .div(3);
    const impostoFerias = calcularImpostoRenda(
      ferias.minus(deducaoDependentes),
      parametrosIr.tabela_ir,
    );
    irFerias = impostoFerias.imposto;
    aliquotaIrrfFerias = impostoFerias.aliquota;
  }

  const remuneracao = vencimento
    .plus(gratificacao)
    .plus(ats)
    .plus(titulos)
    .plus(cursos)
    .plus(abono)
    .plus(funcao)
    .plus(ferias);

  const linhas: LinhaContracheque[] = [
    {
      codigo: 'D031',
      descricao: `IMPOSTO DE RENDA (${formatarAliquota(ir.aliquota)}%)`,
      natureza: 'desconto',
      valor: ir.imposto,
    },
    {
      codigo: 'D025',
      descricao: 'FINANPREV CONTRIBUICAO (14%)',
      natureza: 'desconto',
      valor: finanprev,
    },
  ];

  if (vencimento.gt(0)) {
    linhas.push({
      codigo: 'P001',
      descricao: 'VENCIMENTO',
      natureza: 'provento',
      valor: vencimento,
    });
  }
  if (gratificacao.gt(0)) {
    linhas.push({
      codigo: 'P002',
      descricao: 'GRAT. NÍVEL SUPERIOR',
      natureza: 'provento',
      valor: gratificacao,
    });
  }
  if (ats.gt(0)) {
    linhas.push({
      codigo: 'P031',
      descricao: `ADIC. TEMPO SERVIÇO (${new Decimal(adicionalTempoServico).toFixed(0)}%)`,
      natureza: 'provento',
      valor: ats,
    });
  }
  if (abono.gt(0)) {
    linhas.push({
      codigo: 'P331',
      descricao: `ABONO PRODUTIVIDADE COLETIVA (${rotuloPercentual(produtividade)}%)`,
      natureza: 'provento',
      valor: abono,
    });
  }
  if (entrada.ferias) {
    linhas.push(
      {
        codigo: 'P025',
        descricao: '1/3 FÉRIAS (30 DIAS)',
        natureza: 'provento',
        valor: ferias,
      },
      {
        codigo: 'D055',
        descricao: `IRRF - 1/3 FÉRIAS (30 DIAS) (${formatarAliquota(aliquotaIrrfFerias ?? new Decimal(0))}%)`,
        natureza: 'desconto',
        valor: irFerias,
      },
    );
  }
  if (entrada.cursos) {
    linhas.push({
      codigo: 'P316',
      descricao: 'ADICIONAL QUALIFIC./CURSOS',
      natureza: 'provento',
      valor: cursos,
    });
  }
  if (entrada.titulos !== 'nenhum') {
    linhas.push({
      codigo: 'P317',
      descricao: 'ADICIONAL QUALIFIC./TÍTULOS',
      natureza: 'provento',
      valor: titulos,
    });
  }
  if (entrada.funcaoGratificada === 'gerente' || entrada.funcaoGratificada === 'coordenador') {
    linhas.push({
      codigo: 'P307',
      descricao: 'REPRESENTAÇÃO - FUNC. GRAT.',
      natureza: 'provento',
      valor: funcao,
    });
  }
  if (entrada.unimedBelem) {
    linhas.push({
      codigo: 'D070',
      descricao: 'TCE-UNIMED BELÉM',
      natureza: 'desconto',
      valor: basePrevidencia.times(TAXAS.unimed),
    });
  }
  if (entrada.sindicontas) {
    linhas.push({
      codigo: 'D303',
      descricao: 'SINDICONTAS-PA CONTRIBUIÇÃO',
      natureza: 'desconto',
      valor: new Decimal(TAXAS.sindicontas),
    });
  }
  if (entrada.audTce) {
    linhas.push({
      codigo: 'D351',
      descricao: 'AUD-TCE/PA',
      natureza: 'desconto',
      valor: vencimento.plus(gratificacao).times(TAXAS.audTce),
    });
  }
  if (entrada.astcempMensalidade) {
    linhas.push({
      codigo: 'D019',
      descricao: 'ASTCEMP-MENSALIDADE',
      natureza: 'desconto',
      valor: new Decimal(TAXAS.astcempMensalidade),
    });
  }
  if (beneficiarios > 0) {
    linhas.push({
      codigo: 'D042',
      descricao: `ASTCEMP-UNIODONTO | BENEFICIÁRIOS (${beneficiarios})`,
      natureza: 'desconto',
      valor: new Decimal(TAXAS.uniodontoPorBeneficiario).times(beneficiarios),
    });
  }

  const ordenadas = ordenarLinhas(linhas);
  const totalProventos = ordenadas
    .filter((linha) => linha.natureza === 'provento')
    .reduce((soma, linha) => soma.plus(linha.valor), new Decimal(0));
  const totalDescontos = ordenadas
    .filter((linha) => linha.natureza === 'desconto')
    .reduce((soma, linha) => soma.plus(linha.valor), new Decimal(0));

  return {
    linhas: ordenadas,
    totalProventos,
    totalDescontos,
    liquido: totalProventos.minus(totalDescontos),
    baseIr,
    basePrevidencia,
    remuneracao,
    aliquotaIrrf: ir.aliquota,
    aliquotaIrrfFerias,
    gratificacaoAplicada,
    adicionalTempoServico,
    produtividade,
  };
}

export function entradaVazia(): EntradaFolha {
  return {
    cargo: '',
    classe: '',
    referencia: '',
    adicionalTempoServico: 0,
    titulos: 'nenhum',
    cursos: false,
    funcaoGratificada: 'nenhum',
    ferias: false,
    abonoPermanencia: false,
    dependentes: 0,
    produtividade: 100,
    reajustes: [],
    unimedBelem: false,
    sindicontas: false,
    audTce: false,
    astcempMensalidade: false,
    beneficiariosUniodonto: 0,
  };
}

function buscarVencimento(
  vencimentos: TabelaVencimentos,
  cargo: string,
  classe: string,
  referencia: string,
): Decimal {
  const valor = vencimentos[cargo]?.[classe]?.[referencia];
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return new Decimal(0);
  return decimalDeNumero(valor);
}

function aplicarReajustes(valor: Decimal, reajustes: readonly number[]): Decimal {
  return reajustes.reduce((acumulado, percentual) => {
    if (!Number.isFinite(percentual) || percentual === 0) return acumulado;
    const fator = new Decimal(percentual.toString()).div(100);
    return acumulado.plus(acumulado.times(fator));
  }, valor);
}

function percentualTitulo(titulo: TituloAcademico): string {
  if (titulo === 'especializacao') return TAXAS.especializacao;
  if (titulo === 'mestrado') return TAXAS.mestrado;
  if (titulo === 'doutorado') return TAXAS.doutorado;
  return '0';
}

function calcularFuncaoGratificada(
  funcao: EntradaFolha['funcaoGratificada'],
  vencimentos: TabelaVencimentos,
  reajustes: readonly number[],
): Decimal {
  if (funcao !== 'gerente' && funcao !== 'coordenador') return new Decimal(0);
  const referencia = aplicarReajustes(
    buscarVencimento(vencimentos, CARGO_BASE_FUNCAO_GRATIFICADA, 'A', '1'),
    reajustes,
  );
  return referencia.times(funcao === 'gerente' ? TAXAS.gerente : TAXAS.coordenador);
}

function ordenarLinhas(linhas: LinhaContracheque[]): LinhaContracheque[] {
  const ordem = ORDEM_RUBRICAS as readonly string[];
  return [...linhas].sort((primeira, segunda) => {
    const indicePrimeira = ordem.indexOf(primeira.codigo);
    const indiceSegunda = ordem.indexOf(segunda.codigo);
    return (
      (indicePrimeira === -1 ? 999 : indicePrimeira) - (indiceSegunda === -1 ? 999 : indiceSegunda)
    );
  });
}

function limitar(valor: number, minimo: number, maximo: number, omissao: number): number {
  if (!Number.isFinite(valor)) return omissao;
  if (valor < minimo) return minimo;
  if (valor > maximo) return maximo;
  return valor;
}

function inteiroNaoNegativo(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.max(0, Math.trunc(valor));
}

function rotuloPercentual(valor: number): string {
  return String(valor);
}
