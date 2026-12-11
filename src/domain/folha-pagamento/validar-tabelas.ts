import Decimal from 'decimal.js';

import { decimalDeNumero } from './moeda';
import { CLASSES, GRUPOS_CARGO, REFERENCIAS } from './parametros';
import type { ParametrosIr, TabelaVencimentos } from './types';

const EXEMPLOS = {
  auditorA1: '6401.56',
  analistaAuxiliarE4: '12555.60',
  motoristaA1: '3116.45',
} as const;

export function validarTabelaVencimentos(dados: unknown): TabelaVencimentos {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('A tabela de vencimentos não é um objeto.');
  }

  const tabela = dados as TabelaVencimentos;
  const grupos = Object.keys(tabela);
  if (
    grupos.length !== GRUPOS_CARGO.length ||
    grupos.some((grupo, indice) => grupo !== GRUPOS_CARGO[indice])
  ) {
    throw new Error(
      'A tabela de vencimentos não contém os sete grupos de cargo na ordem esperada.',
    );
  }

  let quantidade = 0;
  let soma = new Decimal(0);

  for (const grupo of GRUPOS_CARGO) {
    const classes = Object.keys(tabela[grupo] ?? {});
    if (
      classes.length !== CLASSES.length ||
      classes.some((classe, indice) => classe !== CLASSES[indice])
    ) {
      throw new Error(`O cargo ${grupo} não possui as classes A a E.`);
    }
    for (const classe of CLASSES) {
      const referencias = Object.keys(tabela[grupo]?.[classe] ?? {});
      if (
        referencias.length !== REFERENCIAS.length ||
        referencias.some((referencia, indice) => referencia !== REFERENCIAS[indice])
      ) {
        throw new Error(`O cargo ${grupo}, classe ${classe}, não possui as referências 1 a 4.`);
      }
      for (const referencia of REFERENCIAS) {
        const valor = tabela[grupo]?.[classe]?.[referencia];
        if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
          throw new Error(`Vencimento inválido em ${grupo} ${classe}/${referencia}.`);
        }
        const texto = valor.toString();
        if (!/^\d+(\.\d{1,2})?$/.test(texto)) {
          throw new Error(
            `Vencimento com precisão inesperada em ${grupo} ${classe}/${referencia}.`,
          );
        }
        soma = soma.plus(decimalDeNumero(valor));
        quantidade += 1;
      }
    }
  }

  if (quantidade !== 140) {
    throw new Error(`Eram esperados 140 vencimentos e foram encontrados ${quantidade}.`);
  }
  if (!soma.equals('840963.60')) {
    throw new Error(`A soma dos vencimentos é ${soma.toFixed(2)}, diferente de 840963.60.`);
  }

  const auditor = tabela[GRUPOS_CARGO[0]]?.A?.['1'];
  const analista = tabela[GRUPOS_CARGO[1]]?.E?.['4'];
  const motorista = tabela.Motorista?.A?.['1'];
  if (!decimalDeNumero(auditor ?? 0).equals(EXEMPLOS.auditorA1)) {
    throw new Error('O vencimento-base do Auditor A/1 não é 6401.56.');
  }
  if (!decimalDeNumero(analista ?? 0).equals(EXEMPLOS.analistaAuxiliarE4)) {
    throw new Error('O vencimento-base do Analista Auxiliar E/4 não é 12555.60.');
  }
  if (!decimalDeNumero(motorista ?? 0).equals(EXEMPLOS.motoristaA1)) {
    throw new Error('O vencimento-base do Motorista A/1 não é 3116.45.');
  }

  return tabela;
}

export function validarParametrosIr(dados: unknown): ParametrosIr {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new Error('A tabela de IR não é um objeto.');
  }

  const parametros = dados as ParametrosIr;
  const faixas = parametros.tabela_ir;
  if (!Array.isArray(faixas) || faixas.length !== 5) {
    throw new Error('A tabela de IR precisa ter cinco faixas.');
  }

  const esperadas = [
    { limite: '2428.80', aliquota: '0', deducao: '0' },
    { limite: '2826.65', aliquota: '0.075', deducao: '182.16' },
    { limite: '3751.05', aliquota: '0.15', deducao: '394.16' },
    { limite: '4664.68', aliquota: '0.225', deducao: '675.49' },
    { limite: null, aliquota: '0.275', deducao: '908.73' },
  ];

  faixas.forEach((faixa, indice) => {
    const esperada = esperadas[indice];
    if (!esperada) throw new Error('Faixa de IR ausente.');
    if (esperada.limite === null) {
      if (faixa.limite !== undefined) throw new Error('A última faixa de IR não deve ter limite.');
    } else if (
      faixa.limite === undefined ||
      !decimalDeNumero(faixa.limite).equals(esperada.limite)
    ) {
      throw new Error(`Limite inesperado na faixa ${indice + 1} do IR.`);
    }
    if (!decimalDeNumero(faixa.aliquota).equals(esperada.aliquota)) {
      throw new Error(`Alíquota inesperada na faixa ${indice + 1} do IR.`);
    }
    if (!decimalDeNumero(faixa.deducao).equals(esperada.deducao)) {
      throw new Error(`Dedução inesperada na faixa ${indice + 1} do IR.`);
    }
  });

  if (!decimalDeNumero(parametros.deducao_por_dependente).equals('189.59')) {
    throw new Error('A dedução por dependente precisa permanecer 189.59.');
  }
  if (!decimalDeNumero(parametros.desconto_simplificado_mensal).equals('607.20')) {
    throw new Error('O desconto simplificado mensal precisa permanecer 607.20.');
  }

  const reducao = parametros.reducao_mensal;
  if (
    !reducao ||
    reducao.vigencia_inicio !== '2026-01-01' ||
    !decimalDeNumero(reducao.limite_rendimento_reducao_integral).equals('5000') ||
    !decimalDeNumero(reducao.reducao_maxima).equals('312.89') ||
    !decimalDeNumero(reducao.limite_rendimento_reducao_parcial).equals('7350') ||
    !decimalDeNumero(reducao.parcela_fixa).equals('978.62') ||
    !decimalDeNumero(reducao.coeficiente).equals('0.133145')
  ) {
    throw new Error('Os parâmetros da redução mensal do IR foram alterados.');
  }

  return parametros;
}
