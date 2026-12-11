import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { GRUPOS_CARGO, validarTabelaVencimentos } from '@/domain/folha-pagamento';
import vencimentos from '@/data/vencimentos.json';

describe('tabela de vencimentos de maio de 2026', () => {
  it('preserva o arquivo importado, os sete grupos e os 140 valores', () => {
    const arquivo = path.resolve('src/data/vencimentos.json');
    const conteudo = fs.readFileSync(arquivo);
    const hash = createHash('sha256').update(conteudo).digest('hex');
    expect(hash).toBe('f20315e9aa25d3c293036ee653cc78aa07248ca5e32834f456c14a1cf8159d11');

    const tabela = validarTabelaVencimentos(vencimentos);
    expect(Object.keys(tabela)).toEqual([...GRUPOS_CARGO]);
    expect(tabela[GRUPOS_CARGO[0]]?.A?.['1']).toBe(6401.56);
    expect(tabela.Analista_Auxiliar_de_Controle_Externo?.E?.['4']).toBe(12555.6);
    expect(tabela.Motorista?.A?.['1']).toBe(3116.45);
  });
});
