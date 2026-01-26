<div align="center">
  <h1>📋 Simulador de Contracheque - TCE/PA</h1>
  <p>Ferramenta de simulação de contracheque para servidores do Tribunal de Contas do Estado do Pará</p>
  
  ![Status](https://img.shields.io/badge/Status-Em%20Produção-brightgreen)
  ![Versão](https://img.shields.io/badge/Versão-1.1.0-blue)
</div>

## 🌟 Visão Geral

O Simulador de Contracheque é uma aplicação web que permite aos servidores do TCE/PA simular seus contracheques de forma interativa, considerando diversos parâmetros como cargo, classe, referência, benefícios e descontos.

## ✨ Funcionalidades

### 🎯 Cálculos Automáticos
- 💰 **Vencimento Base**: Cálculo automático baseado em cargo, classe e referência.
- � **Reajustes Sucessivos**: Possibilidade de adicionar múltiplos reajustes percentuais cumulativos.
- 📊 **Benefícios e Adicionais**:
  - Gratificação de Nível Superior e Função Gratificada.
  - Adicional de Qualificação (Títulos e Cursos).
  - Adicional de Tempo de Serviço (ATS) com validação de limite máximo (60%).
  - Abono Produtividade Coletiva ajustável (0% a 100%).
- 🧮 **Descontos de INSS e IRRF**: Cálculo automático com base nas tabelas vigentes e número de dependentes.

### 🛠️ Opções de Configuração
- 🏛️ **Cargos**: Seleção completa de cargos (Auditor, Analista, Técnico, Motorista, etc.).
- 🎓 **Qualificação**: Inclusão de títulos (Especialização, Mestrado, Doutorado).
- 👨‍👩‍👧‍👦 **Dependentes**: Cálculo automático da dedução de IRRF.
- 🏖️ **Férias**: Simulação de 1/3 de férias com tributação específica.
- 💼 **Funções**: Opções para Gerente e Coordenador.

### 💸 Descontos Disponíveis
- 🏥 **TCE-UNIMED BELÉM**: 4.5% sobre a base previdenciária.
- 🤝 **Contribuição Sindical**:
  - **SINDICONTAS-PA**: Valor fixo (R$ 40,00).
  - **AUD-TCE/PA**: 0.8% sobre Vencimento + Grat. Nível Superior.
- 🦷 **ASTCEMP-UNIODONTO**: Cálculo baseado no número de beneficiários (Titular + Dependentes).
- 🏢 **ASTCEMP-MENSALIDADE**: Valor fixo associativo.

### �️ Recursos Extras
- **Impressão Otimizada**: Layout limpo para impressão, convertendo campos de entrada em texto estático para uma apresentação profissional.
- **Rubricas Simuladas**: Utilização dos códigos reais do sistema (ex: P001, P316, D031).

## 📊 Rubricas do Sistema

O simulador utiliza as seguintes referências para maior fidelidade:

| Tipo | Rubrica | Descrição |
|------|---------|-----------|
| **Proventos** | P001 | VENCIMENTO |
| | P002 | GRAT. NÍVEL SUPERIOR |
| | P031 | ADIC. TEMPO SERVIÇO |
| | P331 | ABONO PRODUTIVIDADE COLETIVA |
| | P316 | ADICIONAL QUALIFIC./CURSOS |
| | P317 | ADICIONAL QUALIFIC./TÍTULOS |
| | P307 | REPRESENTAÇÃO - FUNC. GRAT. |
| | P025 | 1/3 FÉRIAS |
| **Descontos** | D025 | FINANPREV CONTRIBUICAO (14%) |
| | D031 | IMPOSTO DE RENDA |
| | D070 | TCE-UNIMED BELÉM |
| | D303 | SINDICONTAS-PA CONTRIBUIÇÃO |
| | D351 | AUD-TCE/PA |
| | D019 | ASTCEMP-MENSALIDADE |
| | D042 | ASTCEMP-UNIODONTO |

## 🚀 Como Usar

1. **Selecione os Dados Funcionais**: Escolha Cargo, Classe e Referência.
2. **Configure Adicionais**: Informe Tempo de Serviço, Títulos e Cursos.
3. **Ajuste Descontos**: Ative planos de saúde, sindicatos e associações conforme necessidade.
4. **Aplique Reajustes**: Se houver aumento salarial, adicione a porcentagem no campo de reajustes.
5. **Imprima**: Utilize o botão "Imprimir Folha de Pagamento" para gerar o demonstrativo em PDF ou papel.

## 🛠️ Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla).
- **UI Framework**: Bootstrap 5 + Bootstrap Icons.
- **Dados**: JSON para tabelas de vencimentos e IRRF.

## � Histórico de Atualizações

### [1.1.0] - 26/01/2026
#### Adicionado
- Cálculo detalhado de contribuições sindicais (SINDICONTAS e AUD-TCE).
- Sistema de reajustes sucessivos dinâmicos.
- Otimização de layout para impressão (substituição de inputs por texto).
- Validação visual de limite para ATS (60%).
- Detalhamento de descontos por beneficiário na Uniodonto.

### [1.0.0] - 05/12/2024
- Lançamento inicial.

---
<div align="center">
  Desenvolvido por Ruy Cecim.
</div>
