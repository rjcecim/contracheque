import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';

import vencimentosAtuais from '@/data/vencimentos.json';
import tabelaIrAtual from '@/data/tabela_ir.json';
import {
  calcularFolha,
  entradaVazia,
  formatarMoeda,
  validarParametrosIr,
  validarTabelaVencimentos,
  type EntradaFolha,
  type ResultadoFolha,
} from '@/domain/folha-pagamento';
import vencimentosAnteriores from './referencia/fixtures/vencimentos-anterior.json';
import { calcularLegado } from './referencia/motor-legado';

const vencimentos = validarTabelaVencimentos(vencimentosAtuais);
const parametrosIr = validarParametrosIr(tabelaIrAtual);
const tabelaAnterior = vencimentosAnteriores as typeof vencimentos;

const AUDITOR = 'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo';
const ANALISTA = 'Analista_Auxiliar_de_Controle_Externo';
const AUXILIAR = 'Auxiliar_Tecnico_de_Controle_Externo_Administrativo_Informatica';
const MOTORISTA = 'Motorista';
const GERAIS = 'Agente_Auxiliar_de_Servicos_Gerais';

function entrada(parcial: Partial<EntradaFolha> = {}): EntradaFolha {
  return { ...entradaVazia(), ...parcial };
}

function centavosDecimal(valor: Decimal): string {
  return valor.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
}

function centavosNumero(valor: number): string {
  const partes = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: 'auto',
  }).formatToParts(valor);
  const negativo = partes.some((parte) => parte.type === 'minusSign');
  const inteiro = partes
    .filter((parte) => parte.type === 'integer')
    .map((parte) => parte.value)
    .join('');
  const fracao = partes.find((parte) => parte.type === 'fraction')?.value ?? '00';
  return `${negativo ? '-' : ''}${inteiro}.${fracao}`;
}

function compararMotores(caso: EntradaFolha): string[] {
  const legado = calcularLegado(caso, vencimentos, parametrosIr);
  const novo = calcularFolha(caso, vencimentos, parametrosIr);
  const divergencias: string[] = [];
  const codigosNovos = novo.linhas.map((linha) => linha.codigo).join(',');
  const codigosLegados = legado.linhas.map((linha) => linha.rubrica).join(',');
  if (codigosNovos !== codigosLegados) {
    divergencias.push(`ordem ${codigosNovos} != ${codigosLegados}`);
  }
  for (const linha of novo.linhas) {
    const antiga = legado.linhas.find((item) => item.rubrica === linha.codigo);
    if (!antiga) {
      divergencias.push(`${linha.codigo} ausente no legado`);
      continue;
    }
    if (linha.descricao !== antiga.descricao) {
      divergencias.push(`${linha.codigo} descrição "${linha.descricao}" != "${antiga.descricao}"`);
    }
    const atual = centavosDecimal(linha.valor);
    const anterior = centavosNumero(antiga.valor);
    if (atual !== anterior) {
      divergencias.push(`${linha.codigo} ${atual} != ${anterior}`);
    }
  }
  const totais: [string, Decimal, number][] = [
    ['proventos', novo.totalProventos, legado.totalProventos],
    ['descontos', novo.totalDescontos, legado.totalDescontos],
    ['líquido', novo.liquido, legado.liquido],
    ['base IR', novo.baseIr, legado.baseIr],
    ['base previdência', novo.basePrevidencia, legado.basePrevidencia],
  ];
  for (const [nome, decimal, numero] of totais) {
    const atual = centavosDecimal(decimal);
    const anterior = centavosNumero(numero);
    if (atual !== anterior) divergencias.push(`${nome} ${atual} != ${anterior}`);
  }
  return divergencias;
}

function linha(resultado: ResultadoFolha, codigo: string) {
  return resultado.linhas.find((item) => item.codigo === codigo);
}

describe('paridade com o motor legado na tabela de maio de 2026', () => {
  it('reproduz os centavos do legado nos casos de referência', () => {
    const casos = [
      entrada({ cargo: AUDITOR, classe: 'A', referencia: '1' }),
      entrada({ cargo: ANALISTA, classe: 'E', referencia: '4' }),
      entrada({ cargo: MOTORISTA, classe: 'A', referencia: '1' }),
      entrada({ cargo: AUXILIAR, classe: 'A', referencia: '1' }),
      entrada({ cargo: AUDITOR, classe: 'A', referencia: '1', reajustes: [5, 3] }),
      entrada({ cargo: AUDITOR, classe: 'A', referencia: '1', reajustes: [10, 10, 2.5] }),
      entrada({
        cargo: AUDITOR,
        classe: 'C',
        referencia: '3',
        adicionalTempoServico: 60,
        titulos: 'doutorado',
        cursos: true,
        funcaoGratificada: 'coordenador',
        ferias: true,
        dependentes: 3,
        produtividade: 50,
        reajustes: [4, 2],
        unimedBelem: true,
        sindicontas: true,
        audTce: true,
        astcempMensalidade: true,
        beneficiariosUniodonto: 2,
        abonoPermanencia: true,
      }),
      entrada({
        cargo: MOTORISTA,
        classe: 'B',
        referencia: '2',
        funcaoGratificada: 'gerente',
        ferias: true,
      }),
      entrada({ cargo: GERAIS, classe: 'A', referencia: '1', produtividade: 0 }),
      entrada({ cargo: GERAIS, classe: 'A', referencia: '1', produtividade: 100, dependentes: 2 }),
    ];

    for (const grupo of Object.keys(vencimentos)) {
      casos.push(
        entrada({
          cargo: grupo,
          classe: 'E',
          referencia: '4',
          adicionalTempoServico: 15,
          titulos: 'mestrado',
          cursos: true,
          funcaoGratificada: 'gerente',
          ferias: true,
          dependentes: 1,
          produtividade: 80,
          reajustes: [3.5, 1.25],
          unimedBelem: true,
          audTce: true,
          beneficiariosUniodonto: 3,
        }),
      );
    }

    const divergencias = casos.flatMap((caso, indice) =>
      compararMotores(caso).map(
        (texto) => `#${indice} ${caso.cargo} ${caso.classe}/${caso.referencia}: ${texto}`,
      ),
    );
    expect(divergencias).toEqual([
      '#2 Motorista A/1: proventos 5921.26 != 5921.25',
      '#2 Motorista A/1: base previdência 5921.26 != 5921.25',
    ]);
  });

  it('isola o efeito da tabela nova no mesmo motor', () => {
    const caso = entrada({ cargo: AUDITOR, classe: 'A', referencia: '1' });
    const anterior = calcularLegado(caso, tabelaAnterior, parametrosIr);
    const atual = calcularLegado(caso, vencimentos, parametrosIr);
    expect(
      centavosNumero(anterior.linhas.find((item) => item.rubrica === 'P001')?.valor ?? 0),
    ).toBe('6096.72');
    expect(centavosNumero(atual.linhas.find((item) => item.rubrica === 'P001')?.valor ?? 0)).toBe(
      '6401.56',
    );
    expect(centavosNumero(atual.liquido)).not.toBe(centavosNumero(anterior.liquido));

    const analista = entrada({ cargo: ANALISTA, classe: 'E', referencia: '4' });
    expect(
      centavosNumero(
        calcularLegado(analista, tabelaAnterior, parametrosIr).linhas.find(
          (item) => item.rubrica === 'P001',
        )?.valor ?? 0,
      ),
    ).toBe('11957.71');
    expect(
      centavosNumero(
        calcularLegado(analista, vencimentos, parametrosIr).linhas.find(
          (item) => item.rubrica === 'P001',
        )?.valor ?? 0,
      ),
    ).toBe('12555.60');

    const motorista = entrada({ cargo: MOTORISTA, classe: 'A', referencia: '1' });
    expect(
      centavosNumero(
        calcularLegado(motorista, tabelaAnterior, parametrosIr).linhas.find(
          (item) => item.rubrica === 'P001',
        )?.valor ?? 0,
      ),
    ).toBe('2968.05');
    expect(
      centavosNumero(
        calcularLegado(motorista, vencimentos, parametrosIr).linhas.find(
          (item) => item.rubrica === 'P001',
        )?.valor ?? 0,
      ),
    ).toBe('3116.45');
  });
});

describe('regras de cálculo preservadas', () => {
  const auditor = entrada({ cargo: AUDITOR, classe: 'A', referencia: '1' });

  it('mantém a gratificação fora do vencimento e só nos cargos elegíveis', () => {
    const resultado = calcularFolha(auditor, vencimentos, parametrosIr);
    expect(formatarMoeda(linha(resultado, 'P001')!.valor)).toBe('R$\u00A06.401,56');
    expect(formatarMoeda(linha(resultado, 'P002')!.valor)).toBe('R$\u00A05.121,25');
    expect(formatarMoeda(linha(resultado, 'P331')!.valor)).toBe('R$\u00A05.761,40');
    expect(formatarMoeda(linha(resultado, 'D025')!.valor)).toBe('R$\u00A02.419,79');
    expect(formatarMoeda(linha(resultado, 'D031')!.valor)).toBe('R$\u00A03.178,99');
    expect(formatarMoeda(resultado.totalProventos)).toBe('R$\u00A017.284,21');
    expect(formatarMoeda(resultado.totalDescontos)).toBe('R$\u00A05.598,78');
    expect(formatarMoeda(resultado.liquido)).toBe('R$\u00A011.685,44');

    const analista = calcularFolha(
      entrada({ cargo: ANALISTA, classe: 'A', referencia: '1' }),
      vencimentos,
      parametrosIr,
    );
    const auxiliar = calcularFolha(
      entrada({ cargo: AUXILIAR, classe: 'A', referencia: '1' }),
      vencimentos,
      parametrosIr,
    );
    expect(linha(analista, 'P001')!.valor.equals(linha(auxiliar, 'P001')!.valor)).toBe(true);
    expect(linha(analista, 'P002')).toBeDefined();
    expect(linha(auxiliar, 'P002')).toBeUndefined();
    expect(auxiliar.gratificacaoAplicada).toBe(false);

    const motorista = calcularFolha(
      entrada({ cargo: MOTORISTA, classe: 'A', referencia: '1' }),
      vencimentos,
      parametrosIr,
    );
    expect(formatarMoeda(linha(motorista, 'P001')!.valor)).toBe('R$\u00A03.116,45');
    expect(linha(motorista, 'P002')).toBeUndefined();
    expect(formatarMoeda(linha(motorista, 'P331')!.valor)).toBe('R$\u00A02.804,81');
    expect(
      linha(motorista, 'P331')!.valor.equals(linha(motorista, 'P001')!.valor.times('0.9')),
    ).toBe(true);
  });

  it('compõe reajustes sucessivos e os aplica também à referência da função', () => {
    const reajustado = calcularFolha(
      entrada({ cargo: AUDITOR, classe: 'A', referencia: '1', reajustes: [5, 3] }),
      vencimentos,
      parametrosIr,
    );
    expect(formatarMoeda(linha(reajustado, 'P001')!.valor)).toBe('R$\u00A06.923,29');
    const aditivo = new Decimal('6401.56').times('1.08');
    expect(centavosDecimal(linha(reajustado, 'P001')!.valor)).not.toBe(centavosDecimal(aditivo));

    const gerente = calcularFolha(
      entrada({
        cargo: MOTORISTA,
        classe: 'A',
        referencia: '1',
        funcaoGratificada: 'gerente',
        reajustes: [10],
      }),
      vencimentos,
      parametrosIr,
    );
    expect(
      linha(gerente, 'P307')!.valor.equals(new Decimal('6401.56').times('1.10').times('0.90')),
    ).toBe(true);
    const coordenador = calcularFolha(
      entrada({ cargo: MOTORISTA, classe: 'A', referencia: '1', funcaoGratificada: 'coordenador' }),
      vencimentos,
      parametrosIr,
    );
    expect(linha(coordenador, 'P307')!.valor.equals('6401.56')).toBe(true);
  });

  it('deixa cursos fora do ATS e da previdência, e dentro do IR, da remuneração e das férias', () => {
    const comum = {
      cargo: AUDITOR,
      classe: 'A' as const,
      referencia: '1',
      adicionalTempoServico: 10,
      titulos: 'mestrado' as const,
      ferias: true,
    };
    const semCursos = calcularFolha(entrada(comum), vencimentos, parametrosIr);
    const comCursos = calcularFolha(entrada({ ...comum, cursos: true }), vencimentos, parametrosIr);
    expect(linha(comCursos, 'P031')!.valor.equals(linha(semCursos, 'P031')!.valor)).toBe(true);
    expect(comCursos.basePrevidencia.equals(semCursos.basePrevidencia)).toBe(true);
    expect(linha(comCursos, 'D025')!.valor.equals(linha(semCursos, 'D025')!.valor)).toBe(true);
    const cursos = linha(comCursos, 'P316')!.valor;
    expect(comCursos.baseIr.minus(semCursos.baseIr).equals(cursos)).toBe(true);
    const baseFeriasCom = comCursos.remuneracao.minus(linha(comCursos, 'P025')!.valor);
    const baseFeriasSem = semCursos.remuneracao.minus(linha(semCursos, 'P025')!.valor);
    expect(baseFeriasCom.minus(baseFeriasSem).equals(cursos)).toBe(true);
    expect(linha(comCursos, 'P025')!.valor.equals(baseFeriasCom.div(3))).toBe(true);
    expect(linha(comCursos, 'P025')?.codigo).toBe('P025');
    expect(linha(comCursos, 'D055')?.descricao).toContain('IRRF - 1/3 FÉRIAS (30 DIAS)');
  });

  it('limita o ATS a 60%, a produtividade a 100% e ignora o abono de permanência', () => {
    const noTeto = calcularFolha(
      entrada({
        cargo: AUDITOR,
        classe: 'A',
        referencia: '1',
        adicionalTempoServico: 80,
        produtividade: 150,
      }),
      vencimentos,
      parametrosIr,
    );
    expect(noTeto.adicionalTempoServico).toBe(60);
    expect(noTeto.produtividade).toBe(100);
    expect(linha(noTeto, 'P031')?.descricao).toBe('ADIC. TEMPO SERVIÇO (60%)');

    const semAbono = calcularFolha(auditor, vencimentos, parametrosIr);
    const comAbono = calcularFolha(
      entrada({ ...auditor, abonoPermanencia: true }),
      vencimentos,
      parametrosIr,
    );
    expect(comAbono.linhas.map((item) => item.codigo)).toEqual(
      semAbono.linhas.map((item) => item.codigo),
    );
    expect(comAbono.liquido.equals(semAbono.liquido)).toBe(true);
  });

  it('calcula os descontos optativos sobre as bases do legado', () => {
    const resultado = calcularFolha(
      entrada({
        cargo: AUDITOR,
        classe: 'A',
        referencia: '1',
        unimedBelem: true,
        sindicontas: true,
        audTce: true,
        astcempMensalidade: true,
        beneficiariosUniodonto: 2,
        dependentes: 1,
      }),
      vencimentos,
      parametrosIr,
    );
    expect(linha(resultado, 'D070')!.valor.equals(resultado.basePrevidencia.times('0.045'))).toBe(
      true,
    );
    expect(linha(resultado, 'D303')!.valor.equals('40.00')).toBe(true);
    expect(linha(resultado, 'D019')!.valor.equals('81.37')).toBe(true);
    expect(linha(resultado, 'D042')!.valor.equals(new Decimal('35.38').times(2))).toBe(true);
    const baseAud = linha(resultado, 'P001')!.valor.plus(linha(resultado, 'P002')!.valor);
    expect(linha(resultado, 'D351')!.valor.equals(baseAud.times('0.008'))).toBe(true);
    const semDependente = calcularFolha(auditor, vencimentos, parametrosIr);
    expect(resultado.basePrevidencia.equals(semDependente.basePrevidencia)).toBe(true);
    expect(semDependente.baseIr.minus(resultado.baseIr).equals('189.59')).toBe(true);
  });

  it('lista o FINANPREV por último, na ordem observada', () => {
    const resultado = calcularFolha(
      entrada({
        cargo: AUDITOR,
        classe: 'A',
        referencia: '1',
        ferias: true,
        cursos: true,
        titulos: 'especializacao',
        funcaoGratificada: 'gerente',
        unimedBelem: true,
        sindicontas: true,
        audTce: true,
        astcempMensalidade: true,
        beneficiariosUniodonto: 1,
        adicionalTempoServico: 5,
      }),
      vencimentos,
      parametrosIr,
    );
    expect(resultado.linhas.map((item) => item.codigo)).toEqual([
      'P001',
      'P002',
      'P307',
      'P031',
      'P025',
      'P316',
      'P317',
      'P331',
      'D019',
      'D031',
      'D042',
      'D055',
      'D070',
      'D303',
      'D351',
      'D025',
    ]);
    expect(resultado.totalProventos.equals(resultado.remuneracao)).toBe(true);
  });

  it('mostra isenção e a faixa de 15% no agente de serviços gerais', () => {
    const isento = calcularFolha(
      entrada({ cargo: GERAIS, classe: 'A', referencia: '1', produtividade: 0 }),
      vencimentos,
      parametrosIr,
    );
    expect(isento.aliquotaIrrf.isZero()).toBe(true);
    const faixa15 = calcularFolha(
      entrada({ cargo: GERAIS, classe: 'A', referencia: '1', produtividade: 50 }),
      vencimentos,
      parametrosIr,
    );
    expect(faixa15.aliquotaIrrf.equals('0.15')).toBe(true);
    const faixa225 = calcularFolha(
      entrada({ cargo: GERAIS, classe: 'A', referencia: '1', produtividade: 100 }),
      vencimentos,
      parametrosIr,
    );
    expect(faixa225.aliquotaIrrf.equals('0.225')).toBe(true);
  });
});
