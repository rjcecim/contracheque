'use client';

import { useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  cargoRecebeGratificacaoNivelSuperior,
  listarCargos,
  type TabelaVencimentos,
} from '@/domain/folha-pagamento';

import type { FormularioFolha } from './schema';

interface FormularioFolhaProps {
  form: UseFormReturn<FormularioFolha>;
  vencimentos: TabelaVencimentos;
}

export function FormularioFolha({ form, vencimentos }: FormularioFolhaProps) {
  const cargos = listarCargos(vencimentos);
  const cargo = form.watch('cargo');
  const classe = form.watch('classe');
  const ats = form.watch('adicionalTempoServico');
  const dependentes = form.watch('dependentes');
  const beneficiarios = form.watch('beneficiariosUniodonto');
  const sindicontas = form.watch('sindicontas');
  const audTce = form.watch('audTce');
  const classes = cargo ? Object.keys(vencimentos[cargo] ?? {}) : [];
  const referencias = cargo && classe ? Object.keys(vencimentos[cargo]?.[classe] ?? {}) : [];
  const reajustes = useFieldArray({ control: form.control, name: 'reajustes' });
  const [limiteAberto, setLimiteAberto] = useState(false);
  const [sindicalAberto, setSindicalAberto] = useState(false);
  const [rascunhoSindical, setRascunhoSindical] = useState({ sindicontas: false, audTce: false });
  const avisoAts = useRef(false);

  useEffect(() => {
    if (ats >= 60 && !avisoAts.current) {
      avisoAts.current = true;
      setLimiteAberto(true);
    } else if (ats < 60) {
      avisoAts.current = false;
    }
  }, [ats]);

  function confirmarSindical() {
    if (!rascunhoSindical.sindicontas && !rascunhoSindical.audTce) {
      form.setValue('sindicontas', false);
      form.setValue('audTce', false);
    } else {
      form.setValue('sindicontas', rascunhoSindical.sindicontas);
      form.setValue('audTce', rascunhoSindical.audTce);
    }
    setSindicalAberto(false);
  }

  const itensCargo = Object.fromEntries(cargos.map((item) => [item.id, item.nome]));
  const itensClasse = Object.fromEntries(classes.map((item) => [item, item]));
  const itensReferencia = Object.fromEntries(referencias.map((item) => [item, item]));

  return (
    <form
      data-testid="formulario"
      className="no-print space-y-4"
      onSubmit={(evento) => evento.preventDefault()}
    >
      <Card>
        <CardHeader>
          <CardTitle>Dados funcionais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label id="rotulo-cargo">Carreira / cargo</Label>
            <Select
              items={itensCargo}
              value={cargo || null}
              onValueChange={(valor) => {
                form.setValue('cargo', valor ?? '');
                form.setValue('classe', '');
                form.setValue('referencia', '');
              }}
            >
              <SelectTrigger className="w-full" aria-labelledby="rotulo-cargo" data-testid="cargo">
                <SelectValue placeholder="Selecione um cargo" />
              </SelectTrigger>
              <SelectContent align="start">
                {cargos.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {cargo ? (
              <p className="text-xs text-muted-foreground">
                {cargoRecebeGratificacaoNivelSuperior(cargo)
                  ? 'Este cargo recebe gratificação de nível superior, calculada à parte (80% do vencimento-base).'
                  : 'Este cargo não recebe gratificação de nível superior.'}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label id="rotulo-classe">Classe</Label>
              <Select
                items={itensClasse}
                value={classe || null}
                disabled={!cargo}
                onValueChange={(valor) => {
                  form.setValue('classe', valor ?? '');
                  form.setValue('referencia', '');
                }}
              >
                <SelectTrigger
                  className="w-full"
                  aria-labelledby="rotulo-classe"
                  data-testid="classe"
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label id="rotulo-referencia">Referência</Label>
              <Select
                items={itensReferencia}
                value={form.watch('referencia') || null}
                disabled={!classe}
                onValueChange={(valor) => form.setValue('referencia', valor ?? '')}
              >
                <SelectTrigger
                  className="w-full"
                  aria-labelledby="rotulo-referencia"
                  data-testid="referencia"
                >
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {referencias.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="ats">Adicional de tempo de serviço (%)</Label>
              <span className="text-sm font-semibold text-primary">{ats}%</span>
            </div>
            <Slider
              id="ats"
              min={0}
              max={60}
              step={5}
              value={ats}
              getAriaLabel={() => 'Adicional de tempo de serviço (%)'}
              onValueChange={(valor) => {
                const proximo = Array.isArray(valor) ? valor[0] : valor;
                if (typeof proximo === 'number') form.setValue('adicionalTempoServico', proximo);
              }}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>0%</span>
              <span>De 5 em 5, até 60%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vantagens</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <CampoSelecao
            id="funcao"
            rotulo="Função gratificada"
            valor={form.watch('funcaoGratificada')}
            opcoes={[
              ['nenhum', 'Nenhuma'],
              ['gerente', 'Gerente'],
              ['coordenador', 'Coordenador'],
            ]}
            onChange={(valor) =>
              form.setValue('funcaoGratificada', valor as FormularioFolha['funcaoGratificada'])
            }
          />
          <CampoSelecao
            id="titulos"
            rotulo="Títulos acadêmicos"
            valor={form.watch('titulos')}
            opcoes={[
              ['nenhum', 'Nenhum'],
              ['especializacao', 'Especialização'],
              ['mestrado', 'Mestrado'],
              ['doutorado', 'Doutorado'],
            ]}
            onChange={(valor) => form.setValue('titulos', valor as FormularioFolha['titulos'])}
          />
          <Interruptor nome="cursos" rotulo="Cursos adicionais" form={form} />
          <Interruptor nome="ferias" rotulo="Férias" form={form} />
          <div className="flex items-center justify-between gap-4 opacity-60">
            <div>
              <p className="text-sm font-medium">Abono de permanência</p>
              <p className="text-xs text-muted-foreground">
                Opção preservada. O simulador anterior não calcula rubrica para ela.
              </p>
            </div>
            <Switch checked={false} disabled aria-label="Abono de permanência" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="produtividade">Abono de produtividade (%)</Label>
            <Input
              id="produtividade"
              type="number"
              min={0}
              max={100}
              step={1}
              {...form.register('produtividade', { valueAsNumber: true })}
            />
            <p className="text-xs text-muted-foreground">
              90% do vencimento × este percentual, de 0 a 100.
            </p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Reajustes sucessivos</p>
                <p className="text-xs text-muted-foreground">
                  Cada percentual incide sobre o valor já reajustado, acima da tabela de maio/2026.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => reajustes.append({ valor: 0 })}
              >
                Adicionar reajuste
              </Button>
            </div>
            {reajustes.fields.map((campo, indice) => (
              <div key={campo.id} className="flex items-center gap-2">
                <Label className="sr-only" htmlFor={`reajuste-${indice}`}>
                  Percentual do {indice + 1}º reajuste
                </Label>
                <Input
                  id={`reajuste-${indice}`}
                  type="number"
                  min={0}
                  step="0.01"
                  aria-label={`Percentual do ${indice + 1}º reajuste`}
                  {...form.register(`reajustes.${indice}.valor`, { valueAsNumber: true })}
                />
                <span className="text-sm text-muted-foreground">%</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Remover reajuste ${indice + 1}`}
                  onClick={() => reajustes.remove(indice)}
                >
                  <Minus />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Descontos e deduções</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <Interruptor nome="unimedBelem" rotulo="TCE-UNIMED Belém" form={form} />
          <div className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="text-sm font-medium">Contribuição sindical</p>
              <p className="text-xs text-muted-foreground">
                {sindicontas || audTce
                  ? [sindicontas ? 'SINDICONTAS-PA' : null, audTce ? 'AUD-TCE/PA' : null]
                      .filter(Boolean)
                      .join(' e ')
                  : 'SINDICONTAS-PA e/ou AUD-TCE/PA'}
              </p>
            </div>
            <Switch
              checked={sindicontas || audTce}
              aria-label="Contribuição sindical"
              onCheckedChange={(marcado) => {
                if (marcado) {
                  setRascunhoSindical({ sindicontas, audTce });
                  setSindicalAberto(true);
                } else {
                  form.setValue('sindicontas', false);
                  form.setValue('audTce', false);
                }
              }}
            />
          </div>
          <Interruptor nome="astcempMensalidade" rotulo="ASTCEMP-Mensalidade" form={form} />
          <Contador
            rotulo="ASTCEMP-UNIODONTO"
            valor={beneficiarios}
            onChange={(valor) => form.setValue('beneficiariosUniodonto', valor)}
          />
          <Contador
            rotulo="Dependentes (IRRF)"
            valor={dependentes}
            onChange={(valor) => form.setValue('dependentes', valor)}
          />
        </CardContent>
      </Card>

      <Dialog open={limiteAberto} onOpenChange={setLimiteAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Limite de tempo de serviço</DialogTitle>
            <DialogDescription>
              O adicional de tempo de serviço atingiu o limite máximo de 60%.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setLimiteAberto(false)}>
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={sindicalAberto} onOpenChange={setSindicalAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contribuição sindical</DialogTitle>
            <DialogDescription>Escolha uma ou as duas contribuições.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={rascunhoSindical.sindicontas}
                onCheckedChange={(marcado) =>
                  setRascunhoSindical((atual) => ({ ...atual, sindicontas: marcado === true }))
                }
              />
              SINDICONTAS-PA
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={rascunhoSindical.audTce}
                onCheckedChange={(marcado) =>
                  setRascunhoSindical((atual) => ({ ...atual, audTce: marcado === true }))
                }
              />
              AUD-TCE/PA
            </label>
          </div>
          <DialogFooter>
            <Button type="button" onClick={confirmarSindical}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

function Interruptor({
  nome,
  rotulo,
  form,
}: {
  nome: 'cursos' | 'ferias' | 'unimedBelem' | 'astcempMensalidade';
  rotulo: string;
  form: UseFormReturn<FormularioFolha>;
}) {
  return (
    <Controller
      name={nome}
      control={form.control}
      render={({ field }) => (
        <div className="flex items-center justify-between gap-4 py-2">
          <Label htmlFor={nome}>{rotulo}</Label>
          <Switch
            id={nome}
            checked={field.value}
            onCheckedChange={field.onChange}
            aria-label={rotulo}
          />
        </div>
      )}
    />
  );
}

function Contador({
  rotulo,
  valor,
  onChange,
}: {
  rotulo: string;
  valor: number;
  onChange: (valor: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <p className="text-sm font-medium">{rotulo}</p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Diminuir ${rotulo}`}
          onClick={() => onChange(Math.max(0, valor - 1))}
        >
          <Minus />
        </Button>
        <span className="w-8 text-center text-sm tabular-nums">{valor}</span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Aumentar ${rotulo}`}
          onClick={() => onChange(valor + 1)}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function CampoSelecao({
  id,
  rotulo,
  valor,
  opcoes,
  onChange,
}: {
  id: string;
  rotulo: string;
  valor: string;
  opcoes: [string, string][];
  onChange: (valor: string) => void;
}) {
  const itens = Object.fromEntries(opcoes);
  return (
    <div className="space-y-2">
      <Label id={`${id}-rotulo`}>{rotulo}</Label>
      <Select
        items={itens}
        value={valor}
        onValueChange={(proximo) => onChange(proximo ?? opcoes[0][0])}
      >
        <SelectTrigger className="w-full" aria-labelledby={`${id}-rotulo`} data-testid={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {opcoes.map(([chave, nome]) => (
            <SelectItem key={chave} value={chave}>
              {nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
