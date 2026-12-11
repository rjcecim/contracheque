import Decimal from 'decimal.js';

import { decimalDeNumero } from './moeda';
import type { FaixaIr } from './types';

export interface ImpostoRenda {
  imposto: Decimal;
  aliquota: Decimal;
}

/**
 * Fórmula do legado: percorre as faixas em ordem, usa a primeira com `base <= limite`
 * e, na ausência de limite, a última faixa. Não aplica desconto simplificado nem a
 * redução mensal de 2026 armazenada em `tabela_ir.json`.
 */
export function calcularImpostoRenda(base: Decimal, faixas: readonly FaixaIr[]): ImpostoRenda {
  let aliquota = new Decimal(0);
  let deducao = new Decimal(0);

  for (const faixa of faixas) {
    if (faixa.limite !== undefined && base.lte(decimalDeNumero(faixa.limite))) {
      aliquota = decimalDeNumero(faixa.aliquota);
      deducao = decimalDeNumero(faixa.deducao);
      break;
    }
    if (faixa.limite === undefined) {
      aliquota = decimalDeNumero(faixa.aliquota);
      deducao = decimalDeNumero(faixa.deducao);
    }
  }

  let imposto = base.times(aliquota).minus(deducao);
  if (imposto.isNeg()) imposto = new Decimal(0);
  return { imposto, aliquota };
}
