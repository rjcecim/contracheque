/**
 * Função para formatar números como moeda brasileira (R$)
 * @param {number} valor - Valor numérico a ser formatado
 * @returns {string} - Valor formatado em moeda
 */
function formatarComoMoeda(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Variáveis globais para armazenar dados e estado
let vencimentosData = {};           // Dados de vencimentos por cargo, classe e referência
let tabelaIR = [];                  // Tabela de imposto de renda
let deducaoPorDependente = 0;       // Dedução por dependente
let contribSindicalTipos = [];       // Tipos de contribuição sindical selecionados

// Mapeamento de nomes de cargos para exibição amigável
const cargoDisplayNames = {
    "Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo": "Assessor Técnico de Controle Externo / Auditor de Controle Externo",
    "Analista_Auxiliar_de_Controle_Externo": "Analista Auxiliar de Controle Externo",
    "Auxiliar_Tecnico_de_Controle_Externo_Administrativo_Informatica": "Auxiliar Técnico de Controle Externo - Administrativo / Informática",
    "Motorista": "Motorista",
    "Agente_Auxiliar_de_Servicos_Administrativos": "Agente Auxiliar de Serviços Administrativos",
    "Agente_Auxiliar_de_Servicos_Gerais": "Agente Auxiliar de Serviços Gerais",
    "Agente_de_Vigilancia_e_Zeladoria": "Agente de Vigilância e Zeladoria"
};

// Cargos elegíveis para gratificação de nível superior
const cargosElegiveisGratNivelSuperior = [
    "Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo",
    "Analista_Auxiliar_de_Controle_Externo"
];

// Estado para controle de exibição de modais
let modalShown = false;

// Funções auxiliares para Modais (Substituindo Bootstrap)
function showModal(id) {
    document.getElementById(id).classList.remove('hidden');
}

function hideModal(id) {
    document.getElementById(id).classList.add('hidden');
}

/**
 * Evento que ocorre quando o conteúdo do DOM é totalmente carregado
 */
document.addEventListener('DOMContentLoaded', function () {
    // Carregamento dos arquivos JSON necessários
    Promise.all([
        fetch('vencimentos.json').then(response => response.json()),
        fetch('tabela_ir.json').then(response => response.json())
    ]).then(([vencimentos, irData]) => {
        vencimentosData = vencimentos;
        tabelaIR = irData.tabela_ir;
        deducaoPorDependente = irData.deducao_por_dependente;
        inicializarComboboxes(); // Preenche os comboboxes de cargo, classe e referência
        calcularSalario();       // Calcula o salário inicial

        // Populate hidden logic fields if necessary or unsure
    });

    // Adiciona ouvintes de eventos para inputs e selects
    const adicTempoServicoInput = document.getElementById('adicTempoServico');
    if (adicTempoServicoInput) adicTempoServicoInput.addEventListener('input', calcularSalario);

    document.getElementById('desconto1').addEventListener('change', calcularSalario);

    // Evento específico para contribuição sindical
    document.getElementById('desconto2').addEventListener('change', function () {
        if (this.checked) {
            showModal('contribSindicalModal'); // Exibe o modal para selecionar contribuições
        } else {
            removerRubrica('D303');
            removerRubrica('D351');
            contribSindicalTipos = [];
            calcularSalario();
        }
    });

    // Outros ouvintes de eventos
    document.getElementById('desconto3').addEventListener('change', calcularSalario);
    // document.getElementById('desconto4').addEventListener('change', toggleBeneficiarios); // Removed as it's now a counter
    document.getElementById('numeroBeneficiarios').addEventListener('input', calcularSalario); // Counter listener

    document.getElementById('titulos').addEventListener('change', calcularSalario);
    document.getElementById('cursos').addEventListener('change', calcularSalario);

    const apcPercentInput = document.getElementById('apcPercent');
    if (apcPercentInput) apcPercentInput.addEventListener('input', calcularSalario);

    document.getElementById('funcaoGratificada').addEventListener('change', calcularSalario);
    document.getElementById('ferias').addEventListener('change', calcularSalario);
    document.getElementById('abonoPermanencia').addEventListener('change', calcularSalario);

    // Add listeners for number changes if the +/- buttons don't fire events directly, 
    // but the HTML onclick dispatches input events, so this should be fine.
    document.getElementById('numeroDependentes').addEventListener('input', calcularSalario);

    // Reajustes logic (preserved if hidden div exists)
    const addReajusteBtn = document.getElementById('addReajusteBtn');
    if (addReajusteBtn) addReajusteBtn.addEventListener('click', adicionarReajuste);

    const reajustesContainer = document.getElementById('reajustesContainer');
    if (reajustesContainer) {
        reajustesContainer.addEventListener('input', function (event) {
            if (event.target.classList.contains('reajuste-input')) {
                calcularSalario();
            }
        });
    }

    // Evento para imprimir a folha de pagamento
    const printButton = document.getElementById('printButton');
    if (printButton) {
        printButton.addEventListener('click', function () {
            imprimirFolhaPagamento();
        });
    }

    // Evento para confirmar as contribuições sindicais selecionadas
    const confirmBtn = document.getElementById('confirmContribSindical');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', function () {
            contribSindicalTipos = [];
            const contribs = document.querySelectorAll('input[name="contribSindical"]:checked');
            contribs.forEach(contrib => {
                contribSindicalTipos.push(contrib.value);
            });

            // Se nenhuma contribuição for selecionada, desmarca o desconto
            if (contribSindicalTipos.length === 0) {
                document.getElementById('desconto2').checked = false;
                removerRubrica('D303');
                removerRubrica('D351');
                calcularSalario();
                hideModal('contribSindicalModal');
                return;
            }

            // Adiciona as rubricas correspondentes às contribuições selecionadas
            if (contribSindicalTipos.includes('SINDICONTAS-PA')) {
                adicionarRubrica({
                    rubrica: 'D303',
                    descricao: 'SINDICONTAS-PA CONTRIBUIÇÃO',
                    valor: 40.00
                });
            }

            if (contribSindicalTipos.includes('AUD-TCE/PA')) {
                const vencimentoBaseElement = document.getElementById('vencimentoBase');
                const gratNivelSuperiorElement = document.getElementById('gratNivelSuperior');

                const vencimentoBase = vencimentoBaseElement ? parseFloat(vencimentoBaseElement.textContent.replace(',', '.').replace('R$', '').replace(/\s/g, '')) || 0 : 0;
                const gratNivelSuperior = gratNivelSuperiorElement ? parseFloat(gratNivelSuperiorElement.textContent.replace(',', '.').replace('R$', '').replace(/\s/g, '')) || 0 : 0;

                const valorD351 = 0.008 * (vencimentoBase + gratNivelSuperior);
                adicionarRubrica({
                    rubrica: 'D351',
                    descricao: 'AUD-TCE/PA',
                    valor: valorD351
                });
            }

            calcularSalario();
            hideModal('contribSindicalModal');
        });
    }
});

/**
 * Inicializa os comboboxes de cargo, classe e referência com os dados carregados
 */
function inicializarComboboxes() {
    let cargoSelect = document.getElementById('cargo');
    let classeSelect = document.getElementById('classe');
    let referenciaSelect = document.getElementById('referencia');

    // Limpa as opções existentes, mantendo apenas a opção padrão
    cargoSelect.length = 1;
    for (let cargo in vencimentosData) {
        let displayName = cargoDisplayNames[cargo] || cargo.replace(/_/g, ' ');
        let option = new Option(displayName, cargo);
        cargoSelect.add(option);
    }

    // Evento para preencher as classes quando um cargo é selecionado
    cargoSelect.addEventListener('change', function () {
        classeSelect.disabled = false;
        classeSelect.length = 1;
        referenciaSelect.disabled = true;
        referenciaSelect.length = 1;

        let classes = vencimentosData[this.value];
        if (classes) {
            for (let classe in classes) {
                classeSelect.add(new Option(classe, classe));
            }
        }
        calcularSalario();
    });

    // Evento para preencher as referências quando uma classe é selecionada
    classeSelect.addEventListener('change', function () {
        referenciaSelect.disabled = false;
        referenciaSelect.length = 1;

        // Check safety
        if (vencimentosData[cargoSelect.value] && vencimentosData[cargoSelect.value][this.value]) {
            let referencias = vencimentosData[cargoSelect.value][this.value];
            for (let referencia in referencias) {
                referenciaSelect.add(new Option(referencia, referencia));
            }
        }
        calcularSalario();
    });

    // Evento para recalcular o salário quando uma referência é selecionada
    referenciaSelect.addEventListener('change', function () {
        calcularSalario();
    });
}

/**
 * Aplica reajustes sucessivos ao valor original
 * @param {number} valorOriginal - Valor base a ser reajustado
 * @returns {number} - Valor reajustado
 */
function aplicarReajustes(valorOriginal) {
    let valorReajustado = valorOriginal;
    const reajusteInputs = document.querySelectorAll('.reajuste-input');
    reajusteInputs.forEach(input => {
        let percentual = parseFloat(input.value.replace(',', '.')) / 100;
        if (!isNaN(percentual) && percentual !== 0) {
            valorReajustado += valorReajustado * percentual;
        }
    });
    return valorReajustado;
}

/**
 * Exibe ou oculta a linha de beneficiários com base na seleção
 * REMOVED OR DEPRECATED: Since visual input is always there now
 */
function toggleBeneficiarios() {
    // Deprecated in new UI logic, kept empty if referenced or remove safely
}

// Array para armazenar os valores das rubricas
let valores = [
    { rubrica: 'P001', descricao: 'VENCIMENTO', valor: 0 },
    { rubrica: 'P002', descricao: 'GRAT. NÍVEL SUPERIOR', valor: 0 },
    { rubrica: 'P031', descricao: 'ADIC. TEMPO SERVIÇO (0%)', valor: 0 },
    { rubrica: 'P331', descricao: 'ABONO PRODUTIVIDADE COLETIVA (100%)', valor: 0 },
    { rubrica: 'D042', descricao: 'ASTCEMP-UNIODONTO | BENEFICIÁRIOS (0)', valor: 0 }
];

/**
 * Função principal para calcular o salário com base nas seleções e inputs do usuário
 */
function calcularSalario() {
    // Obtenção de todos os elementos do formulário
    const cargoSelect = document.getElementById('cargo');
    const classeSelect = document.getElementById('classe');
    const referenciaSelect = document.getElementById('referencia');
    const adicTempoServicoInput = document.getElementById('adicTempoServico');
    const titulosSelect = document.getElementById('titulos');
    const cursosSelect = document.getElementById('cursos'); // Now a checkbox
    const apcPercentInput = document.getElementById('apcPercent');
    const funcaoGratificadaSelect = document.getElementById('funcaoGratificada');
    const feriasSelect = document.getElementById('ferias'); // Now a checkbox
    const abonoPermanenciaSelect = document.getElementById('abonoPermanencia'); // Now a checkbox
    const numeroDependentesInput = document.getElementById('numeroDependentes');

    // Safety checks
    if (!cargoSelect || !classeSelect || !referenciaSelect) return;

    const desconto1 = document.getElementById('desconto1').checked; // Checkbox
    const desconto2 = document.getElementById('desconto2').checked; // Checkbox
    const desconto3 = document.getElementById('desconto3').checked; // Checkbox
    // Desconto 4 (Beneficiarios) logic is now handled by checking if count > 0

    // Cálculo do adicional de tempo de serviço
    let adicTempoServicoPercentual = parseFloat(adicTempoServicoInput.value) / 100;

    // Limita o adicional a 60%
    if (adicTempoServicoPercentual > 0.60) {
        adicTempoServicoPercentual = 0.60;
        adicTempoServicoInput.value = 60;
        document.getElementById('atsDisplay').innerText = "60%"; // Update display if logic clamps it
    }

    // Exibe o modal se o limite for atingido
    if (adicTempoServicoPercentual === 0.60 && !modalShown) {
        modalShown = true;
        showModal('limitModal');
    } else if (adicTempoServicoPercentual < 0.60) {
        modalShown = false;
    }

    let vencimentoOriginal = 0;

    // Obtém o vencimento base com base nas seleções
    if (cargoSelect.value && classeSelect.value && referenciaSelect.value) {
        if (vencimentosData[cargoSelect.value] && vencimentosData[cargoSelect.value][classeSelect.value]) {
            vencimentoOriginal = parseFloat(vencimentosData[cargoSelect.value][classeSelect.value][referenciaSelect.value]);
        }
    }

    // Aplica reajustes ao vencimento original
    let vencimentoReajustado = aplicarReajustes(vencimentoOriginal);
    let vencimentoBase = vencimentoReajustado;

    // Update hidden fields for logic consistency if needed
    const vbSpan = document.getElementById('vencimentoBase');
    if (vbSpan) vbSpan.textContent = formatarComoMoeda(vencimentoBase);

    // Cálculo de adicionais por cursos
    let adicQualificacaoCursos = 0;
    if (cursosSelect.checked) {
        adicQualificacaoCursos = 0.10 * vencimentoBase;
    }

    // Cálculo de adicionais por títulos acadêmicos
    let percentualTitulo = 0;
    switch (titulosSelect.value) {
        case 'especializacao':
            percentualTitulo = 0.15;
            break;
        case 'mestrado':
            percentualTitulo = 0.25;
            break;
        case 'doutorado':
            percentualTitulo = 0.35;
            break;
        default:
            percentualTitulo = 0;
    }
    const adicQualificacaoTitulos = percentualTitulo * vencimentoBase;

    // Cálculo da gratificação de nível superior, se aplicável
    let gratNivelSuperior = 0;
    if (cargosElegiveisGratNivelSuperior.includes(cargoSelect.value)) {
        gratNivelSuperior = 0.80 * vencimentoBase;
    }

    const gnsSpan = document.getElementById('gratNivelSuperior');
    if (gnsSpan) gnsSpan.textContent = formatarComoMoeda(gratNivelSuperior);

    // Cálculo da função gratificada (gerente ou coordenador)
    let P307 = 0;
    if (funcaoGratificadaSelect.value === 'gerente' || funcaoGratificadaSelect.value === 'coordenador') {
        const referenciaP307Original = vencimentosData["Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo"] ? vencimentosData["Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo"]["A"]["1"] : 0;
        const referenciaP307 = aplicarReajustes(referenciaP307Original);
        P307 = funcaoGratificadaSelect.value === 'gerente' ? 0.90 * referenciaP307 : 1.00 * referenciaP307;
    }

    // Cálculo do abono produtividade
    // IMPORTANTE: Calculado ANTES do ATS pois compõe a base do ATS
    let apcPercent = 100;
    if (apcPercentInput) {
        apcPercent = parseFloat(apcPercentInput.value.replace(',', '.'));
        if (isNaN(apcPercent) || apcPercent < 0) {
            apcPercent = 0;
            apcPercentInput.value = 0;
        } else if (apcPercent > 100) {
            apcPercent = 100;
            apcPercentInput.value = 100;
        }
    }

    const abonoBase = 0.80 * vencimentoBase;
    const abonoProdutiva = abonoBase * (apcPercent / 100);
    const vp331 = document.getElementById('valorP331');
    if (vp331) vp331.textContent = formatarComoMoeda(abonoProdutiva);

    // Cálculo do adicional de tempo de serviço total
    // Base: Vencimento + Grat. Nível Superior + Titulos + Função Gratificada + Abono
    let adicTempoServicoTotal = adicTempoServicoPercentual * (vencimentoBase + gratNivelSuperior + adicQualificacaoTitulos + P307 + abonoProdutiva);
    const vp031 = document.getElementById('valorP031');
    if (vp031) vp031.textContent = formatarComoMoeda(adicTempoServicoTotal);

    // Cálculo da base para previdência
    // Base: Remuneração Total - Cursos (P316)
    // Coincide com: Vencimento + Grat. NS + Titulos + ATS Total + Abono + P307
    const basePrevidencia = vencimentoBase + gratNivelSuperior + adicQualificacaoTitulos + adicTempoServicoTotal + abonoProdutiva + P307;
    const finanpreve = 0.14 * basePrevidencia;

    // Cálculo da base de IR
    let baseIR = vencimentoBase + gratNivelSuperior + adicTempoServicoTotal + adicQualificacaoTitulos + adicQualificacaoCursos + abonoProdutiva + P307 - finanpreve;

    // Dedução por dependentes
    const numeroDependentes = parseInt(numeroDependentesInput.value) || 0;
    const deducaoDependentes = deducaoPorDependente * numeroDependentes;
    baseIR -= deducaoDependentes;

    // Cálculo do imposto de renda
    let { impostoDeRenda, aliquota } = calcularImpostoDeRenda(baseIR);

    let p025 = 0;
    let d055 = 0;
    let aliquotaD055Percentual = '0,0';

    // Cálculo adicional para férias, se aplicável
    if (feriasSelect.checked) {
        p025 = (vencimentoBase + gratNivelSuperior + adicTempoServicoTotal + adicQualificacaoCursos + adicQualificacaoTitulos + abonoProdutiva + P307) / 3;
        let baseD055 = p025 - (deducaoPorDependente * numeroDependentes);
        let { impostoDeRenda: irD055, aliquota: aliD055 } = calcularImpostoDeRenda(baseD055);
        d055 = irD055;
        aliquotaD055Percentual = (aliD055 * 100).toFixed(1).replace('.', ',');
    }

    let aliquotaPercentual = (aliquota * 100).toFixed(1).replace('.', ',');

    // Atualiza o array de valores
    valores = [
        { rubrica: 'D031', descricao: `IMPOSTO DE RENDA (${aliquotaPercentual}%)`, valor: impostoDeRenda },
        { rubrica: 'R101', descricao: 'BASE I.R.', valor: baseIR },
        { rubrica: 'R102', descricao: 'BASE PREVIDÊNCIA', valor: basePrevidencia },
        { rubrica: 'D025', descricao: 'FINANPREV CONTRIBUICAO (14%)', valor: finanpreve },
        // R103 Remuneracao Bruta
        { rubrica: 'R103', descricao: 'REMUNERAÇÃO', valor: vencimentoBase + gratNivelSuperior + adicTempoServicoTotal + adicQualificacaoTitulos + adicQualificacaoCursos + abonoProdutiva + P307 + p025 }
    ];

    // Rubricas de Proventos
    if (vencimentoBase > 0) valores.push({ rubrica: 'P001', descricao: 'VENCIMENTO', valor: vencimentoBase });
    if (gratNivelSuperior > 0) valores.push({ rubrica: 'P002', descricao: 'GRAT. NÍVEL SUPERIOR', valor: gratNivelSuperior });
    if (adicTempoServicoTotal > 0) valores.push({ rubrica: 'P031', descricao: `ADIC. TEMPO SERVIÇO (${(adicTempoServicoPercentual * 100).toFixed(0)}%)`, valor: adicTempoServicoTotal });
    if (abonoProdutiva > 0) valores.push({ rubrica: 'P331', descricao: `ABONO PRODUTIVIDADE COLETIVA (${apcPercent}%)`, valor: abonoProdutiva });

    // Adiciona linhas adicionais se o usuário estiver em férias
    if (feriasSelect.checked) {
        valores.push(
            { rubrica: 'P025', descricao: '1/3 FÉRIAS (30 DIAS)', valor: p025 },
            { rubrica: 'D055', descricao: `IRRF - 1/3 FÉRIAS (30 DIAS) (${aliquotaD055Percentual}%)`, valor: d055 }
        );
    }

    // Adiciona adicional por cursos, se selecionado
    if (cursosSelect.checked) {
        valores.push(
            { rubrica: 'P316', descricao: 'ADICIONAL QUALIFIC./CURSOS', valor: adicQualificacaoCursos }
        );
    }

    // Adiciona adicional por títulos, se selecionado
    if (titulosSelect.value !== 'nenhum') {
        valores.push(
            { rubrica: 'P317', descricao: 'ADICIONAL QUALIFIC./TÍTULOS', valor: adicQualificacaoTitulos }
        );
    }

    // Adiciona representação por função gratificada, se aplicável
    if (funcaoGratificadaSelect.value === 'gerente' || funcaoGratificadaSelect.value === 'coordenador') {
        valores.push(
            { rubrica: 'P307', descricao: 'REPRESENTAÇÃO - FUNC. GRAT.', valor: P307 }
        );
    }

    // Adiciona descontos específicos
    if (desconto1) {
        valores.push(
            { rubrica: 'D070', descricao: 'TCE-UNIMED BELÉM', valor: 0.045 * basePrevidencia }
        );
    }

    // Adiciona contribuições sindicais selecionadas
    if (desconto2 && contribSindicalTipos.length > 0) {
        contribSindicalTipos.forEach(tipo => {
            if (tipo === 'SINDICONTAS-PA') {
                valores.push({
                    rubrica: 'D303',
                    descricao: 'SINDICONTAS-PA CONTRIBUIÇÃO',
                    valor: 40.00
                });
            } else if (tipo === 'AUD-TCE/PA') {
                const valorD351 = 0.008 * (vencimentoBase + gratNivelSuperior);
                valores.push({
                    rubrica: 'D351',
                    descricao: 'AUD-TCE/PA',
                    valor: valorD351
                });
            }
        });
    }

    // Adiciona mensalidade ASTCEMP, se selecionado
    if (desconto3) {
        valores.push(
            { rubrica: 'D019', descricao: 'ASTCEMP-MENSALIDADE', valor: 81.37 }
        );
    }

    // Adiciona desconto por beneficiários, se aplicável logic: count > 0
    const beneficiariosInput = document.getElementById('numeroBeneficiarios');
    let numeroBeneficiarios = (beneficiariosInput) ? parseInt(beneficiariosInput.value) || 0 : 0;

    if (numeroBeneficiarios > 0) {
        const valorD042 = 35.38 * numeroBeneficiarios;
        const vd042 = document.getElementById('valorD042');
        if (vd042) vd042.textContent = formatarComoMoeda(valorD042);

        valores.push({
            rubrica: 'D042',
            descricao: `ASTCEMP-UNIODONTO | BENEFICIÁRIOS (${numeroBeneficiarios})`,
            valor: valorD042
        });
    } else {
        const vd042 = document.getElementById('valorD042');
        if (vd042) vd042.textContent = '0,00';
    }

    // Atualiza a tabela com os valores calculados
    atualizarTabela(valores);
}

/**
 * Atualiza a tabela de contracheque com os valores fornecidos
 * @param {Array} valores - Array de objetos contendo rubrica, descrição e valor
 */
function atualizarTabela(valores) {
    const tableBody = document.querySelector('#salaryTable tbody');
    if (!tableBody) return;

    // Clear existing rows
    tableBody.innerHTML = '';

    // Define a ordem das rubricas para exibição
    const ordemRubricas = [
        'P001', 'P002', 'P307', 'P031', 'P025', 'P316', 'P317', 'P331',
        'D026', 'D019', 'D031', 'D042', 'D055', 'D070', 'D303', 'D351',
        'R101', 'R102', 'R103', 'R104', 'R105'
    ];

    // Ordena os valores de acordo com a ordem definida
    // Filter out Info rows (Rx) except if we want to show them? Usually R rows are Bases/Totals, not line items in simple view.
    // The previous app showed them.
    // However, the NEW design usually just lists Earnings and Deductions line items, then Totals at bottom.
    // Let's filter Rubricas for P (Proventos) and D (Descontos) for the table rows.

    // Sort
    valores.sort((a, b) => {
        let idxA = ordemRubricas.indexOf(a.rubrica);
        let idxB = ordemRubricas.indexOf(b.rubrica);
        if (idxA === -1) idxA = 999;
        if (idxB === -1) idxB = 999;
        return idxA - idxB;
    });

    let totalProventos = 0;
    let totalDescontos = 0;

    // Insere cada valor na tabela
    valores.forEach(item => {
        // Skip Totals/Base rows for the main list if desired, but old app showed them.
        // Usually R rows are hidden except maybe R103/R104/R105 logic.
        // Let's only show P and D rubrics in the list.
        if (item.rubrica.startsWith('P') || item.rubrica.startsWith('D')) {
            const row = document.createElement('tr');
            row.className = "hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors";

            // Extract Ref from description if present (e.g. "(14%)")
            let desc = item.descricao;
            let ref = "-";
            const match = desc.match(/\((.*?)\)/);
            if (match) {
                ref = match[1];
                desc = desc.replace(/\(.*\)/, '').trim();
            }

            // Determine columns
            const isProvento = item.rubrica.startsWith('P');
            const isDesconto = item.rubrica.startsWith('D');

            const valorFmt = formatarComoMoeda(item.valor);

            if (isProvento) totalProventos += item.valor;
            if (isDesconto) totalDescontos += item.valor;

            row.innerHTML = `
                <td class="px-8 py-3 text-center text-slate-400">${item.rubrica}</td>
                <td class="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">${desc}</td>
                <td class="px-4 py-3 text-center text-slate-500">${ref}</td>
                <td class="px-8 py-3 text-right font-medium ${isProvento ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400'}">${isProvento ? valorFmt : '-'}</td>
                <td class="px-8 py-3 text-right font-medium ${isDesconto ? 'text-rose-600/90 dark:text-rose-400' : 'text-slate-400'}">${isDesconto ? valorFmt : '-'}</td>
            `;

            tableBody.appendChild(row);
        }
    });

    // Calculate Net
    const remuneracao = valores.find(item => item.rubrica === 'R103')?.valor || totalProventos;
    const liquidoReceber = remuneracao - totalDescontos;

    // Update Totals Footer
    const elTotalProventos = document.querySelector('.total-proventos');
    const elTotalDescontos = document.querySelector('.total-descontos');
    const elLiquido = document.querySelector('.liquido-receber');

    if (elTotalProventos) elTotalProventos.textContent = formatarComoMoeda(remuneracao); // Using Remuneracao R103 logic which matches sum of P usually
    if (elTotalDescontos) elTotalDescontos.textContent = formatarComoMoeda(totalDescontos);
    if (elLiquido) elLiquido.textContent = formatarComoMoeda(liquidoReceber);
}

/**
 * Calcula o imposto de renda com base na tabela fornecida
 * @param {number} baseIR - Base de cálculo do imposto de renda
 * @returns {Object} - Objeto contendo o valor do imposto e a alíquota aplicada
 */
function calcularImpostoDeRenda(baseIR) {
    let aliquota = 0;
    let deducao = 0;

    // Itera sobre as faixas da tabela de IR para encontrar a correta
    for (let faixa of tabelaIR) {
        if (faixa.limite && baseIR <= faixa.limite) {
            aliquota = faixa.aliquota;
            deducao = faixa.deducao;
            break;
        } else if (!faixa.limite) { // Última faixa sem limite
            aliquota = faixa.aliquota;
            deducao = faixa.deducao;
        }
    }

    let impostoDeRenda = (baseIR * aliquota) - deducao;
    if (impostoDeRenda < 0) impostoDeRenda = 0;

    return { impostoDeRenda, aliquota };
}

/**
 * Adiciona um novo reajuste ao contêiner de reajustes
 */
function adicionarReajuste() {
    const reajustesContainer = document.getElementById('reajustesContainer');
    const numeroReajustes = reajustesContainer.querySelectorAll('.input-group').length + 1;

    // Cria os elementos do novo grupo de reajuste
    const div = document.createElement('div');
    div.classList.add('input-group', 'mb-2');

    const span = document.createElement('span');
    span.classList.add('input-group-text');
    span.textContent = `Qual o valor do ${numeroReajustes}º reajuste?`;

    const input = document.createElement('input');
    input.type = 'number';
    input.classList.add('form-control', 'reajuste-input');
    input.placeholder = '0,00';
    input.step = '0.01';
    input.min = '0';
    input.setAttribute('aria-label', `Valor do ${numeroReajustes}º reajuste`);

    const spanPercent = document.createElement('span');
    spanPercent.classList.add('input-group-text');
    spanPercent.textContent = '%';

    const removeBtn = document.createElement('button');
    removeBtn.classList.add('btn', 'btn-outline-secondary', 'remove-reajuste-btn');
    removeBtn.type = 'button';
    removeBtn.innerHTML = '<i class="bi bi-dash"></i>';

    // Evento para remover o reajuste
    removeBtn.addEventListener('click', function () {
        reajustesContainer.removeChild(div);
        recalcularNumeroReajustes();
        calcularSalario();
    });

    // Monta a estrutura do grupo de reajuste
    div.appendChild(span);
    div.appendChild(input);
    div.appendChild(spanPercent);
    div.appendChild(removeBtn);

    // Adiciona o novo grupo ao contêiner
    reajustesContainer.appendChild(div);
    calcularSalario();
}

/**
 * Recalcula os números dos reajustes após remoção
 */
function recalcularNumeroReajustes() {
    const reajusteGroups = document.querySelectorAll('#reajustesContainer .input-group');
    reajusteGroups.forEach((group, index) => {
        const labelSpan = group.querySelector('.input-group-text');
        labelSpan.textContent = `Qual o valor do ${index + 1}º reajuste?`;

        const removeBtn = group.querySelector('.remove-reajuste-btn');
        if (removeBtn) {
            if (index === 0) {
                removeBtn.style.display = 'none'; // Oculta o botão de remoção do primeiro reajuste
            } else {
                removeBtn.style.display = 'inline-block';
            }
        }
    });
}

/**
 * Função para imprimir a folha de pagamento
 */
function imprimirFolhaPagamento() {
    window.print();
}

/**
 * Adiciona uma nova rubrica ao array de valores
 * @param {Object} novaRubrica - Objeto contendo rubrica, descrição e valor
 */
function adicionarRubrica(novaRubrica) {
    removerRubrica(novaRubrica.rubrica); // Remove rubrica duplicada, se existir
    valores.push(novaRubrica);
}

/**
 * Remove uma rubrica específica do array de valores
 * @param {string} rubrica - Código da rubrica a ser removida
 */
function removerRubrica(rubrica) {
    valores = valores.filter(item => item.rubrica !== rubrica);
}
