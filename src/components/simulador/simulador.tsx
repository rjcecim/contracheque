'use client';

import { useWatch } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Printer, Wallet } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  calcularFolha,
  COMPETENCIA,
  type ParametrosIr,
  type TabelaVencimentos,
} from '@/domain/folha-pagamento';

import { DemonstrativoPagamento } from './demonstrativo-pagamento';
import { FormularioFolha } from './formulario-folha';
import {
  formularioPadrao,
  formularioSchema,
  paraEntrada,
  type FormularioFolha as ValoresFormulario,
} from './schema';

interface SimuladorProps {
  vencimentos: TabelaVencimentos;
  parametrosIr: ParametrosIr;
}

export function Simulador({ vencimentos, parametrosIr }: SimuladorProps) {
  const form = useForm<ValoresFormulario>({
    resolver: zodResolver(formularioSchema),
    defaultValues: formularioPadrao,
    mode: 'onChange',
  });
  const observados = useWatch({ control: form.control });
  const resultado = calcularFolha(paraEntrada(observados), vencimentos, parametrosIr);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 print:max-w-none print:p-0">
      <header className="no-print mb-8 space-y-3">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Wallet />
        </div>
        <div className="space-y-2">
          <Badge variant="secondary">Competência {COMPETENCIA.rotulo}</Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Simulador de contracheque
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Servidores do {COMPETENCIA.orgao}. A tabela de vencimentos-base tem vigência em maio de
            2026 e a gratificação de nível superior é calculada em separado.
          </p>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Os cálculos acontecem neste dispositivo. Nenhum dado informado é enviado a um servidor.
          </p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(18rem,26rem)_minmax(0,1fr)]">
        <FormularioFolha form={form} vencimentos={vencimentos} />
        <div className="space-y-4 lg:sticky lg:top-6 print:static">
          <DemonstrativoPagamento resultado={resultado} />
          <div className="no-print flex justify-end">
            <Button type="button" size="lg" onClick={() => window.print()}>
              <Printer />
              Imprimir ou salvar em PDF
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
