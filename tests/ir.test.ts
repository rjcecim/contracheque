import Decimal from 'decimal.js';
import { describe, expect, it } from 'vitest';

import { calcularImpostoRenda, validarParametrosIr } from '@/domain/folha-pagamento';
import tabelaIr from '@/data/tabela_ir.json';

const parametros = validarParametrosIr(tabelaIr);

describe('imposto de renda', () => {
  it('preserva faixas, dedução, desconto simplificado e redução mensal do arquivo', () => {
    expect(parametros.deducao_por_dependente).toBe(189.59);
    expect(parametros.desconto_simplificado_mensal).toBe(607.2);
    expect(parametros.reducao_mensal.vigencia_inicio).toBe('2026-01-01');
  });

  it('escolhe a faixa pelo limite inclusive e zera imposto negativo', () => {
    const casos = [
      { base: '0', aliquota: '0' },
      { base: '-10', aliquota: '0' },
      { base: '2428.80', aliquota: '0' },
      { base: '2428.81', aliquota: '0.075' },
      { base: '2826.65', aliquota: '0.075' },
      { base: '2826.66', aliquota: '0.15' },
      { base: '3751.05', aliquota: '0.15' },
      { base: '3751.06', aliquota: '0.225' },
      { base: '4664.68', aliquota: '0.225' },
      { base: '4664.69', aliquota: '0.275' },
      { base: '20000', aliquota: '0.275' },
    ];

    for (const caso of casos) {
      const base = new Decimal(caso.base);
      const resultado = calcularImpostoRenda(base, parametros.tabela_ir);
      expect(resultado.aliquota.equals(caso.aliquota), caso.base).toBe(true);
      const faixa = parametros.tabela_ir.find((item) =>
        item.limite === undefined ? true : base.lte(item.limite),
      );
      const deducao = new Decimal((faixa?.deducao ?? 0).toString());
      const aliquota = new Decimal((faixa?.aliquota ?? 0).toString());
      const esperado = Decimal.max(base.times(aliquota).minus(deducao), 0);
      expect(resultado.imposto.equals(esperado), caso.base).toBe(true);
    }
  });

  it('não aplica a redução mensal nem o desconto simplificado guardados na tabela', () => {
    const base = new Decimal('4000');
    const resultado = calcularImpostoRenda(base, parametros.tabela_ir);
    expect(resultado.aliquota.equals('0.225')).toBe(true);
    expect(resultado.imposto.equals('224.51')).toBe(true);
    expect(parametros.reducao_mensal.reducao_maxima).toBe(312.89);
  });
});
