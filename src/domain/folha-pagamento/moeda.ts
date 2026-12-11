import Decimal from 'decimal.js';

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

/** Converte número vindo de JSON sem carregar o erro binário do literal JavaScript. */
export function decimalDeNumero(valor: number): Decimal {
  return new Decimal(valor.toString());
}

export function formatarMoeda(valor: Decimal): string {
  const arredondado = valor.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const negativo = arredondado.isNeg();
  const [inteiro, fracao] = arredondado.abs().toFixed(2).split('.');
  const grupos = (inteiro ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$\u00A0${grupos},${fracao ?? '00'}`;
}

/** Alíquota no formato do legado: uma casa e vírgula decimal (`7,5`). */
export function formatarAliquota(aliquota: Decimal): string {
  return aliquota.times(100).toFixed(1).replace('.', ',');
}
