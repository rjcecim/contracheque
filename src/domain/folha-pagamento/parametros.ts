/**
 * Coeficientes observados em script.js. Não alteram a tabela de vencimentos:
 * a gratificação de nível superior continua sendo rubrica própria (P002).
 */
export const TAXAS = {
  gratificacaoNivelSuperior: '0.80',
  abonoProdutividade: '0.80',
  cursos: '0.10',
  especializacao: '0.15',
  mestrado: '0.25',
  doutorado: '0.35',
  gerente: '0.90',
  coordenador: '1',
  finanprev: '0.14',
  unimed: '0.045',
  audTce: '0.008',
  sindicontas: '40.00',
  astcempMensalidade: '81.37',
  uniodontoPorBeneficiario: '35.38',
} as const;

export const LIMITE_ATS = 60;
export const LIMITE_PRODUTIVIDADE = 100;

export const CARGO_BASE_FUNCAO_GRATIFICADA =
  'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo';

export const CARGOS_ELEGIVEIS_GRATIFICACAO = [
  'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo',
  'Analista_Auxiliar_de_Controle_Externo',
] as const;

export const CLASSES = ['A', 'B', 'C', 'D', 'E'] as const;
export const REFERENCIAS = ['1', '2', '3', '4'] as const;

export const GRUPOS_CARGO = [
  'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo',
  'Analista_Auxiliar_de_Controle_Externo',
  'Auxiliar_Tecnico_de_Controle_Externo_Administrativo_Informatica',
  'Motorista',
  'Agente_Auxiliar_de_Servicos_Administrativos',
  'Agente_Auxiliar_de_Servicos_Gerais',
  'Agente_de_Vigilancia_e_Zeladoria',
] as const;

/**
 * O legado não incluía D025 nesta lista, então o FINANPREV aparecia depois dos demais descontos.
 * A ordem abaixo reproduz o resultado desse sort.
 */
export const ORDEM_RUBRICAS = [
  'P001',
  'P002',
  'P307',
  'P031',
  'P025',
  'P316',
  'P317',
  'P331',
  'D019',
  'D031',
  'D042',
  'D055',
  'D070',
  'D303',
  'D351',
  'D025',
] as const;
