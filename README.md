# Simulador de Contracheque — TCE/PA

Simulador de remuneração dos servidores do Tribunal de Contas do Estado do Pará. Cargo, classe, referência, vantagens e descontos são calculados no navegador, sobre a tabela de vencimentos-base com vigência em maio de 2026. A gratificação de nível superior não está embutida nessa tabela: ela sai na rubrica P002.

## Desenvolvimento

```bash
npm install
npm run dev
```

A aplicação de desenvolvimento fica em <http://localhost:3000/contracheque/>.

## Testes e verificação

```bash
npm test
npm run test:e2e
npm run lint
npm run typecheck
npm run format:check
npm run build
```

`npm test` executa o Vitest (motor, faixas do IR, tabela de vencimentos e paridade com o cálculo anterior). `npm run test:e2e` executa o Playwright sobre a exportação estática e exige `npm run build` antes. `npm run verificar` encadeia formatação, lint, tipos, testes, build e o fluxo de ponta a ponta.

## Build estático e publicação

```bash
npm run build
npm run preview
```

O build gera a pasta `out`. A pré-visualização serve essa pasta em <http://127.0.0.1:4173/contracheque/>, o mesmo subcaminho usado no GitHub Pages.

O workflow `.github/workflows/ci.yml` roda a verificação em pull requests e, depois do push na branch `main`, publica `out` com GitHub Actions. Em **Settings → Pages** do repositório, a origem precisa ser **GitHub Actions**. No plano gratuito o repositório precisa ser público. O endereço publicado fica `https://rjcecim.github.io/contracheque/`.

## Rubricas

| Tipo     | Código | Descrição                           |
| -------- | ------ | ----------------------------------- |
| Provento | P001   | Vencimento                          |
| Provento | P002   | Gratificação de nível superior      |
| Provento | P307   | Representação — função gratificada  |
| Provento | P031   | Adicional de tempo de serviço       |
| Provento | P316   | Adicional de qualificação / cursos  |
| Provento | P317   | Adicional de qualificação / títulos |
| Provento | P331   | Abono de produtividade coletiva     |
| Provento | P025   | 1/3 de férias                       |
| Desconto | D025   | FINANPREV (14%)                     |
| Desconto | D031   | Imposto de renda                    |
| Desconto | D055   | IRRF sobre o 1/3 de férias          |
| Desconto | D070   | TCE-UNIMED Belém                    |
| Desconto | D303   | SINDICONTAS-PA                      |
| Desconto | D351   | AUD-TCE/PA                          |
| Desconto | D019   | ASTCEMP-Mensalidade                 |
| Desconto | D042   | ASTCEMP-UNIODONTO                   |

A impressão e o PDF usam a caixa de diálogo do navegador (`window.print`).

## Regras preservadas e pontos para validação

O motor novo está em `src/domain/folha-pagamento` e usa Decimal.js. A comparação com o simulador anterior usa a **mesma** tabela de maio de 2026 nos dois motores, para não misturar mudança de cálculo com atualização salarial. Nos casos de referência, os valores exibidos em centavos coincidem, com uma exceção: no Motorista A/1, 90% do vencimento cai em meio centavo (R$ 2.804,805). O motor decimal arredonda o total para R$ 5.921,26 e o ponto flutuante do simulador anterior arredondaria para R$ 5.921,25.

A atualização salarial, isolada no motor antigo, muda o vencimento-base de:

- Auditor A/1: R$ 6.096,72 para R$ 6.401,56
- Analista Auxiliar E/4: R$ 11.957,71 para R$ 12.555,60
- Motorista A/1: R$ 2.968,05 para R$ 3.116,45

Esses valores já estão na tabela. Um reajuste digitado no formulário incide **por cima** dela.

O que o cálculo continua fazendo, porque era assim no simulador anterior:

- Gratificação de nível superior de 80% só para Auditor/Assessor Técnico e Analista Auxiliar. O Auxiliar Técnico, o Motorista e os Agentes não recebem, ainda quando o vencimento da tabela é igual.
- Reajustes sucessivos são compostos (`valor × (1 + p1) × (1 + p2)`), e também incidem sobre a referência da função gratificada (vencimento do Auditor A/1).
- Produtividade: 90% do vencimento, vezes o percentual informado (0 a 100), calculada antes do adicional de tempo de serviço. O simulador anterior usava 80%.
- Adicional de tempo de serviço, limitado a 60%, incide sobre vencimento, gratificação de nível superior, títulos, função gratificada e produtividade. Cursos ficam de fora.
- FINANPREV é 14% dessa base, também sem os cursos.
- A base do IR mensal inclui os cursos e desconta FINANPREV e R$ 189,59 por dependente.
- Férias são 1/3 dessa remuneração, com cursos. O IR das férias desconta os dependentes e não desconta o FINANPREV.
- TCE-UNIMED Belém é 4,5% da base previdenciária. AUD-TCE/PA é 0,8% de vencimento mais gratificação de nível superior. SINDICONTAS-PA é R$ 40,00. ASTCEMP-Mensalidade é R$ 88,13. UNIODONTO é R$ 36,07 por beneficiário. O simulador anterior usava R$ 81,37 e R$ 35,38.
- O arredondamento half-up para duas casas acontece na apresentação. As rubricas não são arredondadas antes de compor totais, como no `toLocaleString` anterior. Por isso a soma visual das linhas pode diferir um centavo do total em algum caso de fronteira; isso não apareceu nos casos de referência.

Ainda sem mudar a regra, porque o simulador anterior não aplicava:

- **Desconto simplificado mensal** de R$ 607,20 e **redução mensal** vigente desde 01/01/2026 (redução integral até R$ 5.000,00 e parcial até R$ 7.350,00). Os parâmetros estão em `src/data/tabela_ir.json` e o motor não os usa. A fórmula segue só as cinco faixas e a dedução por dependente. Vale confirmar se a folha oficial de 2026 já aplica essa redução antes de ligá-la.
- **Abono de permanência** continua na tela, desativado, sem rubrica. O controle antigo também não calculava valor.

Diferenças só de apresentação, sem efeito no valor:

- O FINANPREV (D025) continua por último na lista, porque o código não estava na ordem de rubricas anterior.
- Na linha de IR das férias, a coluna de referência mostra “30 DIAS” e a alíquota sai da descrição, pelo mesmo recorte do primeiro parêntese.
- O demonstrativo antigo dizia “Tribunal de Contas dos Municípios”. A identificação passou a ser o Tribunal de Contas do Estado do Pará.
- O botão Compartilhar não tinha ação e não foi recriado.

Desenvolvido por Ruy Cecim.
