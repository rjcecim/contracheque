import type { EntradaFolha, TabelaVencimentos } from '@/domain/folha-pagamento';

/**
 * Transcrição do cálculo de `script.js` (calcularSalario), sem DOM.
 * Usa número IEEE-754 de propósito, para a suíte de paridade comparar o motor
 * novo com o resultado que o simulador anterior exibia.
 * O abono de produtividade foi atualizado de 80% para 90% do vencimento.
 * O handler do modal sindical, que lia moeda formatada com parseFloat, não entra:
 * calcularSalario reescrevia D351 em seguida pela fórmula numérica.
 */
export interface ParametrosLegado {
  tabela_ir: { limite?: number; aliquota: number; deducao: number }[];
  deducao_por_dependente: number;
}

export interface LinhaLegado {
  rubrica: string;
  descricao: string;
  valor: number;
}

export interface ResultadoLegado {
  linhas: LinhaLegado[];
  totalProventos: number;
  totalDescontos: number;
  liquido: number;
  baseIr: number;
  basePrevidencia: number;
  remuneracao: number;
}

const ELEGIVEIS = [
  'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo',
  'Analista_Auxiliar_de_Controle_Externo',
];

const ORDEM = [
  'P001',
  'P002',
  'P307',
  'P031',
  'P025',
  'P316',
  'P317',
  'P331',
  'D026',
  'D019',
  'D031',
  'D042',
  'D055',
  'D070',
  'D303',
  'D351',
];

export function calcularLegado(
  entrada: EntradaFolha,
  vencimentos: TabelaVencimentos,
  parametros: ParametrosLegado,
): ResultadoLegado {
  let atsPercentual = entrada.adicionalTempoServico / 100;
  if (atsPercentual > 0.6) atsPercentual = 0.6;

  let original = 0;
  const bruto = vencimentos[entrada.cargo]?.[entrada.classe]?.[entrada.referencia];
  if (typeof bruto === 'number') original = parseFloat(String(bruto));
  const vencimentoBase = aplicarReajustes(original, entrada.reajustes);

  const cursos = entrada.cursos ? 0.1 * vencimentoBase : 0;
  const percentualTitulo =
    entrada.titulos === 'especializacao'
      ? 0.15
      : entrada.titulos === 'mestrado'
        ? 0.25
        : entrada.titulos === 'doutorado'
          ? 0.35
          : 0;
  const titulos = percentualTitulo * vencimentoBase;
  const gratificacao = ELEGIVEIS.includes(entrada.cargo) ? 0.8 * vencimentoBase : 0;

  let funcao = 0;
  if (entrada.funcaoGratificada === 'gerente' || entrada.funcaoGratificada === 'coordenador') {
    const referenciaOriginal =
      vencimentos.Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo?.A?.['1'] ?? 0;
    const referencia = aplicarReajustes(parseFloat(String(referenciaOriginal)), entrada.reajustes);
    funcao = entrada.funcaoGratificada === 'gerente' ? 0.9 * referencia : 1 * referencia;
  }

  let produtividade = entrada.produtividade;
  if (Number.isNaN(produtividade) || produtividade < 0) produtividade = 0;
  else if (produtividade > 100) produtividade = 100;
  const abono = 0.9 * vencimentoBase * (produtividade / 100);
  const ats = atsPercentual * (vencimentoBase + gratificacao + titulos + funcao + abono);
  const basePrevidencia = vencimentoBase + gratificacao + titulos + ats + abono + funcao;
  const finanprev = 0.14 * basePrevidencia;
  const dependentes = Number.isFinite(entrada.dependentes) ? Math.trunc(entrada.dependentes) : 0;
  const dependentesNaoNegativos = dependentes > 0 ? dependentes : 0;
  const deducaoDependentes = parametros.deducao_por_dependente * dependentesNaoNegativos;
  const baseIr =
    vencimentoBase +
    gratificacao +
    ats +
    titulos +
    cursos +
    abono +
    funcao -
    finanprev -
    deducaoDependentes;
  const ir = imposto(baseIr, parametros.tabela_ir);

  let ferias = 0;
  let irFerias = 0;
  let aliquotaFerias = 0;
  if (entrada.ferias) {
    ferias = (vencimentoBase + gratificacao + ats + cursos + titulos + abono + funcao) / 3;
    const calculado = imposto(ferias - deducaoDependentes, parametros.tabela_ir);
    irFerias = calculado.impostoDeRenda;
    aliquotaFerias = calculado.aliquota;
  }

  const remuneracao =
    vencimentoBase + gratificacao + ats + titulos + cursos + abono + funcao + ferias;
  const linhas: LinhaLegado[] = [
    {
      rubrica: 'D031',
      descricao: `IMPOSTO DE RENDA (${(ir.aliquota * 100).toFixed(1).replace('.', ',')}%)`,
      valor: ir.impostoDeRenda,
    },
    { rubrica: 'D025', descricao: 'FINANPREV CONTRIBUICAO (14%)', valor: finanprev },
  ];

  if (vencimentoBase > 0)
    linhas.push({ rubrica: 'P001', descricao: 'VENCIMENTO', valor: vencimentoBase });
  if (gratificacao > 0) {
    linhas.push({ rubrica: 'P002', descricao: 'GRAT. NÍVEL SUPERIOR', valor: gratificacao });
  }
  if (ats > 0) {
    linhas.push({
      rubrica: 'P031',
      descricao: `ADIC. TEMPO SERVIÇO (${(atsPercentual * 100).toFixed(0)}%)`,
      valor: ats,
    });
  }
  if (abono > 0) {
    linhas.push({
      rubrica: 'P331',
      descricao: `ABONO PRODUTIVIDADE COLETIVA (${produtividade}%)`,
      valor: abono,
    });
  }
  if (entrada.ferias) {
    linhas.push(
      { rubrica: 'P025', descricao: '1/3 FÉRIAS (30 DIAS)', valor: ferias },
      {
        rubrica: 'D055',
        descricao: `IRRF - 1/3 FÉRIAS (30 DIAS) (${(aliquotaFerias * 100).toFixed(1).replace('.', ',')}%)`,
        valor: irFerias,
      },
    );
  }
  if (entrada.cursos) {
    linhas.push({ rubrica: 'P316', descricao: 'ADICIONAL QUALIFIC./CURSOS', valor: cursos });
  }
  if (entrada.titulos !== 'nenhum') {
    linhas.push({ rubrica: 'P317', descricao: 'ADICIONAL QUALIFIC./TÍTULOS', valor: titulos });
  }
  if (entrada.funcaoGratificada === 'gerente' || entrada.funcaoGratificada === 'coordenador') {
    linhas.push({ rubrica: 'P307', descricao: 'REPRESENTAÇÃO - FUNC. GRAT.', valor: funcao });
  }
  if (entrada.unimedBelem) {
    linhas.push({ rubrica: 'D070', descricao: 'TCE-UNIMED BELÉM', valor: 0.045 * basePrevidencia });
  }
  if (entrada.sindicontas) {
    linhas.push({ rubrica: 'D303', descricao: 'SINDICONTAS-PA CONTRIBUIÇÃO', valor: 40 });
  }
  if (entrada.audTce) {
    linhas.push({
      rubrica: 'D351',
      descricao: 'AUD-TCE/PA',
      valor: 0.008 * (vencimentoBase + gratificacao),
    });
  }
  if (entrada.astcempMensalidade) {
    linhas.push({ rubrica: 'D019', descricao: 'ASTCEMP-MENSALIDADE', valor: 81.37 });
  }
  const beneficiarios =
    Number.isFinite(entrada.beneficiariosUniodonto) && entrada.beneficiariosUniodonto > 0
      ? Math.trunc(entrada.beneficiariosUniodonto)
      : 0;
  if (beneficiarios > 0) {
    linhas.push({
      rubrica: 'D042',
      descricao: `ASTCEMP-UNIODONTO | BENEFICIÁRIOS (${beneficiarios})`,
      valor: 35.38 * beneficiarios,
    });
  }

  linhas.sort((primeira, segunda) => {
    const indicePrimeira = ORDEM.indexOf(primeira.rubrica);
    const indiceSegunda = ORDEM.indexOf(segunda.rubrica);
    return (
      (indicePrimeira === -1 ? 999 : indicePrimeira) - (indiceSegunda === -1 ? 999 : indiceSegunda)
    );
  });

  const totalProventos = remuneracao;
  const totalDescontos = linhas
    .filter((linha) => linha.rubrica.startsWith('D'))
    .reduce((soma, linha) => soma + linha.valor, 0);

  return {
    linhas,
    totalProventos,
    totalDescontos,
    liquido: remuneracao - totalDescontos,
    baseIr,
    basePrevidencia,
    remuneracao,
  };
}

function aplicarReajustes(valorOriginal: number, reajustes: readonly number[]): number {
  let valor = valorOriginal;
  for (const percentualInformado of reajustes) {
    const percentual = percentualInformado / 100;
    if (!Number.isNaN(percentual) && percentual !== 0) valor += valor * percentual;
  }
  return valor;
}

function imposto(
  baseIr: number,
  faixas: ParametrosLegado['tabela_ir'],
): { impostoDeRenda: number; aliquota: number } {
  let aliquota = 0;
  let deducao = 0;
  for (const faixa of faixas) {
    if (faixa.limite && baseIr <= faixa.limite) {
      aliquota = faixa.aliquota;
      deducao = faixa.deducao;
      break;
    } else if (!faixa.limite) {
      aliquota = faixa.aliquota;
      deducao = faixa.deducao;
    }
  }
  let impostoDeRenda = baseIr * aliquota - deducao;
  if (impostoDeRenda < 0) impostoDeRenda = 0;
  return { impostoDeRenda, aliquota };
}
