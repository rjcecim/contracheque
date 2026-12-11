import { z } from 'zod';

import { entradaVazia, type EntradaFolha } from '@/domain/folha-pagamento';

export const formularioSchema = z.object({
  cargo: z.string(),
  classe: z.string(),
  referencia: z.string(),
  adicionalTempoServico: z.number().min(0).max(60),
  titulos: z.enum(['nenhum', 'especializacao', 'mestrado', 'doutorado']),
  cursos: z.boolean(),
  funcaoGratificada: z.enum(['nenhum', 'gerente', 'coordenador']),
  ferias: z.boolean(),
  abonoPermanencia: z.boolean(),
  dependentes: z.number().int().min(0),
  produtividade: z.number().min(0).max(100),
  reajustes: z.array(z.object({ valor: z.number() })),
  unimedBelem: z.boolean(),
  sindicontas: z.boolean(),
  audTce: z.boolean(),
  astcempMensalidade: z.boolean(),
  beneficiariosUniodonto: z.number().int().min(0),
});

export type FormularioFolha = z.infer<typeof formularioSchema>;

export const formularioPadrao: FormularioFolha = {
  cargo: '',
  classe: '',
  referencia: '',
  adicionalTempoServico: 0,
  titulos: 'nenhum',
  cursos: false,
  funcaoGratificada: 'nenhum',
  ferias: false,
  abonoPermanencia: false,
  dependentes: 0,
  produtividade: 100,
  reajustes: [],
  unimedBelem: false,
  sindicontas: false,
  audTce: false,
  astcempMensalidade: false,
  beneficiariosUniodonto: 0,
};

export function paraEntrada(dados?: {
  cargo?: string;
  classe?: string;
  referencia?: string;
  adicionalTempoServico?: number;
  titulos?: FormularioFolha['titulos'];
  cursos?: boolean;
  funcaoGratificada?: FormularioFolha['funcaoGratificada'];
  ferias?: boolean;
  abonoPermanencia?: boolean;
  dependentes?: number;
  produtividade?: number;
  reajustes?: { valor?: number }[];
  unimedBelem?: boolean;
  sindicontas?: boolean;
  audTce?: boolean;
  astcempMensalidade?: boolean;
  beneficiariosUniodonto?: number;
}): EntradaFolha {
  const base = entradaVazia();
  return {
    ...base,
    cargo: dados?.cargo ?? base.cargo,
    classe: dados?.classe ?? base.classe,
    referencia: dados?.referencia ?? base.referencia,
    adicionalTempoServico: numero(dados?.adicionalTempoServico, base.adicionalTempoServico),
    titulos: dados?.titulos ?? base.titulos,
    cursos: dados?.cursos ?? base.cursos,
    funcaoGratificada: dados?.funcaoGratificada ?? base.funcaoGratificada,
    ferias: dados?.ferias ?? base.ferias,
    abonoPermanencia: dados?.abonoPermanencia ?? base.abonoPermanencia,
    dependentes: numero(dados?.dependentes, base.dependentes),
    produtividade: numero(dados?.produtividade, base.produtividade),
    reajustes: (dados?.reajustes ?? [])
      .map((item) => item?.valor)
      .filter((valor): valor is number => typeof valor === 'number' && Number.isFinite(valor)),
    unimedBelem: dados?.unimedBelem ?? base.unimedBelem,
    sindicontas: dados?.sindicontas ?? base.sindicontas,
    audTce: dados?.audTce ?? base.audTce,
    astcempMensalidade: dados?.astcempMensalidade ?? base.astcempMensalidade,
    beneficiariosUniodonto: numero(dados?.beneficiariosUniodonto, base.beneficiariosUniodonto),
  };
}

function numero(valor: number | undefined, omissao: number): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : omissao;
}
