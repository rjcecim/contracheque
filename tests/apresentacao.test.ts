import { describe, expect, it } from 'vitest';

import { separarReferencia } from '@/domain/folha-pagamento';

describe('apresentação do demonstrativo', () => {
  it('extrai a referência do primeiro parêntese, como o legado', () => {
    expect(separarReferencia('IMPOSTO DE RENDA (27,5%)')).toEqual({
      descricao: 'IMPOSTO DE RENDA',
      referencia: '27,5%',
    });
    expect(separarReferencia('IRRF - 1/3 FÉRIAS (30 DIAS) (27,5%)')).toEqual({
      descricao: 'IRRF - 1/3 FÉRIAS',
      referencia: '30 DIAS',
    });
    expect(separarReferencia('VENCIMENTO')).toEqual({
      descricao: 'VENCIMENTO',
      referencia: '-',
    });
  });
});
