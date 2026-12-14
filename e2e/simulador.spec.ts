import { expect, test, type Page } from '@playwright/test';

async function escolher(page: Page, testeId: string, nome: string | RegExp) {
  await page.getByTestId(testeId).click();
  await page.getByRole('option', { name: nome, exact: typeof nome === 'string' }).click();
}

async function cargoClasseReferencia(
  page: Page,
  cargo: string | RegExp,
  classe: string,
  referencia: string,
) {
  await escolher(page, 'cargo', cargo);
  await expect(page.getByTestId('classe')).toBeEnabled();
  await escolher(page, 'classe', classe);
  await expect(page.getByTestId('referencia')).toBeEnabled();
  await escolher(page, 'referencia', referencia);
}

test('carrega a competência, os recursos estáticos e os vencimentos no subcaminho', async ({
  page,
}) => {
  const recursos: string[] = [];
  page.on('response', (resposta) => {
    if (resposta.ok()) recursos.push(resposta.url());
  });

  await page.goto('/contracheque/');

  await expect(page).toHaveURL(/\/contracheque\/?$/);
  await expect(page.getByRole('heading', { name: 'Simulador de contracheque' })).toBeVisible();
  await expect(page.getByText('Maio/2026').first()).toBeVisible();
  await expect(page.getByText('neste dispositivo')).toBeVisible();
  expect(
    recursos.some((url) => url.includes('/contracheque/_next/static/') && url.endsWith('.css')),
  ).toBe(true);
  expect(
    recursos.some((url) => url.includes('/contracheque/_next/static/') && url.includes('.js')),
  ).toBe(true);

  await cargoClasseReferencia(page, /Auditor de Controle Externo/, 'A', '1');
  await expect(page.locator('[data-codigo="P001"]')).toContainText('6.401,56');
  await expect(page.locator('[data-codigo="P002"]')).toContainText('5.121,25');
  await expect(page.getByText('recebe gratificação de nível superior')).toBeVisible();
});

test('não concede gratificação ao cargo inelegível', async ({ page }) => {
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, 'Motorista', 'A', '1');
  await expect(page.locator('[data-codigo="P001"]')).toContainText('3.116,45');
  await expect(page.locator('[data-codigo="P002"]')).toHaveCount(0);
  await expect(page.getByText('não recebe gratificação de nível superior')).toBeVisible();
});

test('aplica reajustes sucessivos compostos', async ({ page }) => {
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, /Auditor de Controle Externo/, 'A', '1');
  await page.getByRole('button', { name: 'Adicionar reajuste' }).click();
  await page.getByLabel('Percentual do 1º reajuste').fill('5');
  await page.getByRole('button', { name: 'Adicionar reajuste' }).click();
  await page.getByLabel('Percentual do 2º reajuste').fill('3');
  await expect(page.locator('[data-codigo="P001"]')).toContainText('6.923,29');
});

test('aplica o percentual do adicional de tempo de serviço', async ({ page }) => {
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, /Auditor de Controle Externo/, 'A', '1');
  const adicional = page.getByRole('slider', { name: 'Adicional de tempo de serviço (%)' });
  await adicional.focus();
  await adicional.press('ArrowRight');
  await adicional.press('ArrowRight');
  await expect(page.locator('[data-codigo="P031"]')).toContainText('10%');
  await expect(page.locator('[data-codigo="P031"]')).toContainText('1.728,42');
});

test('mostra o demonstrativo de férias', async ({ page }) => {
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, /Auditor de Controle Externo/, 'A', '1');
  await page.getByRole('switch', { name: 'Férias' }).click();
  await expect(page.locator('[data-codigo="P025"]')).toContainText('1/3 FÉRIAS');
  await expect(page.locator('[data-codigo="D055"]')).toContainText('IRRF - 1/3 FÉRIAS');
  await expect(page.locator('[data-codigo="P025"]')).toContainText('30 DIAS');
});

test('percorre a isenção e a faixa de 15% do imposto de renda', async ({ page }) => {
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, 'Agente Auxiliar de Serviços Gerais', 'A', '1');
  await page.getByLabel('Abono de produtividade (%)').fill('50');
  await expect(page.locator('[data-codigo="D031"]')).toContainText('15,0%');
  await page.getByLabel('Abono de produtividade (%)').fill('0');
  await expect(page.locator('[data-codigo="D031"]')).toContainText('0,0%');
});

test('imprime pelo navegador e gera PDF com o formulário oculto', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printed = 'true';
    };
  });
  await page.goto('/contracheque/');
  await cargoClasseReferencia(page, /Auditor de Controle Externo/, 'A', '1');
  await page.getByRole('button', { name: 'Imprimir ou salvar em PDF' }).click();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.printed))
    .toBe('true');

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('formulario')).toBeHidden();
  await expect(page.getByTestId('demonstrativo')).toBeVisible();
  await expect(
    page.getByTestId('demonstrativo').getByText('Maio/2026', { exact: true }),
  ).toBeVisible();
  const pdf = await page.pdf({ format: 'A4' });
  expect(pdf.byteLength).toBeGreaterThan(1000);
});
