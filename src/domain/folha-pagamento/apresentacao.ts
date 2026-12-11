/**
 * Separa a referência exibida como o legado fazia: o primeiro parêntese vira a coluna Ref.
 * Em D055, isso mostra "30 DIAS" e remove a alíquota da descrição.
 */
export function separarReferencia(descricao: string): { descricao: string; referencia: string } {
  const encontrado = descricao.match(/\((.*?)\)/);
  if (!encontrado) return { descricao, referencia: '-' };
  return {
    referencia: encontrado[1] ?? '-',
    descricao: descricao.replace(/\(.*\)/, '').trim(),
  };
}
