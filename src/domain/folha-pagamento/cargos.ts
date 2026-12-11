import type { TabelaVencimentos } from './types';

export const NOMES_CARGO: Record<string, string> = {
  Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo:
    'Assessor Técnico de Controle Externo / Auditor de Controle Externo',
  Analista_Auxiliar_de_Controle_Externo: 'Analista Auxiliar de Controle Externo',
  Auxiliar_Tecnico_de_Controle_Externo_Administrativo_Informatica:
    'Auxiliar Técnico de Controle Externo - Administrativo / Informática',
  Motorista: 'Motorista',
  Agente_Auxiliar_de_Servicos_Administrativos: 'Agente Auxiliar de Serviços Administrativos',
  Agente_Auxiliar_de_Servicos_Gerais: 'Agente Auxiliar de Serviços Gerais',
  Agente_de_Vigilancia_e_Zeladoria: 'Agente de Vigilância e Zeladoria',
};

export function nomeCargo(id: string): string {
  return NOMES_CARGO[id] ?? id.replace(/_/g, ' ');
}

export function listarCargos(tabela: TabelaVencimentos): { id: string; nome: string }[] {
  return Object.keys(tabela).map((id) => ({ id, nome: nomeCargo(id) }));
}

export function cargoRecebeGratificacaoNivelSuperior(cargo: string): boolean {
  return (
    cargo === 'Assessor_Tecnico_de_Controle_Externo_Auditor_de_Controle_Externo' ||
    cargo === 'Analista_Auxiliar_de_Controle_Externo'
  );
}
