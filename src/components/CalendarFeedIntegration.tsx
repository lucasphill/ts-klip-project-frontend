import { useEffect, useState, type FC } from 'react';
import { AlertCircle, CalendarDays, Check, Copy, Link2, Loader2, RefreshCw, Unlink } from 'lucide-react';
import { toast } from 'sonner';
import { calendarFeedApi } from '../services/api';
import type { CalendarFeedLinkDto, CalendarFeedStatusDto } from '../types/apiTypes';
import { CollapsibleSection, type CollapsibleBadge } from './CollapsibleSection';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';
import { errorMessage } from '../services/gatewayError';

interface CalendarFeedIntegrationProps {
  isOpen: boolean;
  onToggle: () => void;
}

type ConfirmAction = 'rotate' | 'disable' | null;

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime())
    ? dateStr
    : date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const CalendarFeedIntegration: FC<CalendarFeedIntegrationProps> = ({ isOpen, onToggle }) => {
  const [status, setStatus] = useState<CalendarFeedStatusDto | null>(null);
  // O link só existe aqui logo depois de gerar ou trocar: o servidor guarda apenas o hash do token.
  const [link, setLink] = useState<CalendarFeedLinkDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [copied, setCopied] = useState(false);

  const fetchStatus = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await calendarFeedApi.getStatus();
      setStatus(res.data ?? { isEnabled: false, includeNotes: true, createdAtUtc: null, tokenRotatedAtUtc: null });
    } catch (err: unknown) {
      setFetchError(errorMessage(err, 'Erro ao verificar o link de calendário'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const handleGenerate = async () => {
    setIsBusy(true);
    try {
      const res = await calendarFeedApi.generateOrRotate();
      if (!res.data) throw new Error('Resposta vazia do servidor');
      setLink(res.data);
      setStatus(res.data);
      setCopied(false);
      setConfirmAction(null);
      toast.success(status?.isEnabled ? 'Link trocado. O link anterior deixou de funcionar.' : 'Link de calendário gerado.');
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao gerar o link de calendário.'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisable = async () => {
    setIsBusy(true);
    try {
      await calendarFeedApi.disable();
      setLink(null);
      setConfirmAction(null);
      toast.success('Link de calendário desativado.');
      await fetchStatus();
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao desativar o link de calendário.'));
    } finally {
      setIsBusy(false);
    }
  };

  const handleIncludeNotes = async (includeNotes: boolean) => {
    const previous = status;
    setStatus((s) => (s ? { ...s, includeNotes } : s));
    try {
      await calendarFeedApi.updateSettings(includeNotes);
    } catch (err: unknown) {
      setStatus(previous);
      toast.error(errorMessage(err, 'Erro ao salvar a opção.'));
    }
  };

  const handleCopy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.feedUrl);
      setCopied(true);
      toast.success('Link copiado.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Não foi possível copiar. Selecione o link e copie manualmente.');
    }
  };

  const getBadge = (): CollapsibleBadge => {
    if (isLoading) return { text: 'Carregando...', variant: 'neutral' };
    if (fetchError) return { text: 'Indisponível', variant: 'warning' };
    return status?.isEnabled ? { text: 'Ativo', variant: 'success' } : { text: 'Desativado', variant: 'neutral' };
  };

  return (
    <>
      <CollapsibleSection
        title="Agenda (feed .ics)"
        description="Veja suas tarefas com prazo no Google Agenda, no iPhone ou em qualquer app de calendário."
        icon={<CalendarDays className="w-5 h-5 text-amber-500" />}
        badge={getBadge()}
        isOpen={isOpen}
        onToggle={onToggle}
      >
        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--brand)]" />
            <span>Verificando o link de calendário...</span>
          </div>
        ) : fetchError ? (
          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/10 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="text-xs font-medium text-amber-900 dark:text-amber-200">{fetchError}</p>
              <Button variant="outline" size="sm" onClick={() => void fetchStatus()} className="h-7 text-xs">
                Tentar novamente
              </Button>
            </div>
          </div>
        ) : !status?.isEnabled ? (
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Gere um link secreto de assinatura. Seu app de calendário passa a mostrar as tarefas abertas que têm prazo e
              se atualiza sozinho. A assinatura é só de leitura: mudanças feitas no calendário não voltam para o Klip.
            </p>
            <Button size="sm" onClick={() => void handleGenerate()} disabled={isBusy} className="text-xs inline-flex items-center gap-1.5">
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
              Gerar link de calendário
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            {link ? (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/10 p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Seu link de assinatura</p>
                <div className="flex gap-2">
                  <Input readOnly value={link.feedUrl} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" aria-label="Link do calendário" />
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleCopy()} className="shrink-0 text-xs">
                    {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </Button>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Quem tem este link vê suas tarefas com prazo. Por segurança, ele só aparece agora: se perder, troque o link.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5">
                Seu link está ativo desde {formatDate(status.tokenRotatedAtUtc)}. Por segurança, o Klip não guarda o link
                original e não consegue mostrá-lo de novo. Se precisar dele, troque o link: o atual deixa de funcionar na hora.
              </p>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={status.includeNotes}
                onCheckedChange={(checked) => void handleIncludeNotes(checked === true)}
                className="mt-0.5"
              />
              <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Enviar as notas das tarefas no calendário
                <span className="block text-[11px] text-[var(--text-muted)]">
                  Desmarque se não quiser que o texto das notas apareça nos eventos.
                </span>
              </span>
            </label>

            <div className="text-xs text-[var(--text-muted)] space-y-2 bg-[var(--bg-secondary)] p-3.5 rounded-lg border border-[var(--border-subtle)]">
              <p className="font-medium text-[var(--text-secondary)]">Como assinar:</p>
              <ul className="list-disc list-inside space-y-1 ml-1">
                <li>
                  <strong>iPhone e Mac:</strong>{' '}
                  {link ? (
                    <>
                      <a href={link.webcalUrl} className="text-[var(--brand)] underline underline-offset-2">toque aqui para assinar</a>{' '}
                      (link <code>webcal://</code>) ou vá em Ajustes &gt; Calendário &gt; Contas &gt; Adicionar conta &gt; Outra &gt; Adicionar calendário assinado.
                    </>
                  ) : (
                    <>em Ajustes &gt; Calendário &gt; Contas &gt; Adicionar conta &gt; Outra &gt; Adicionar calendário assinado, cole o link (ou use o endereço com <code>webcal://</code>).</>
                  )}
                </li>
                <li>
                  <strong>Google Agenda (computador):</strong> Outras agendas (+) &gt; <em>De URL</em>, cole o link e confirme.
                  O Google atualiza assinaturas a cada algumas horas, às vezes mais.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirmAction('rotate')} className="text-xs">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Trocar link
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction('disable')}
                className="text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/40 dark:text-red-400 dark:hover:bg-red-950/20"
              >
                <Unlink className="w-3.5 h-3.5 mr-1.5" />
                Desativar
              </Button>
            </div>
          </div>
        )}
      </CollapsibleSection>

      <Dialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[var(--text-primary)]">
              {confirmAction === 'rotate' ? 'Trocar link do calendário' : 'Desativar link do calendário'}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              {confirmAction === 'rotate'
                ? 'O link atual deixa de funcionar na hora. Você precisará assinar de novo com o link novo nos apps de calendário.'
                : 'O link atual deixa de funcionar e seus calendários param de receber tarefas. Você pode gerar um link novo quando quiser.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmAction(null)} disabled={isBusy} className="text-xs">
              Cancelar
            </Button>
            <Button
              type="button"
              variant={confirmAction === 'disable' ? 'destructive' : 'default'}
              size="sm"
              onClick={() => void (confirmAction === 'rotate' ? handleGenerate() : handleDisable())}
              disabled={isBusy}
              className="text-xs inline-flex items-center gap-1.5"
            >
              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {confirmAction === 'rotate' ? 'Trocar link' : 'Desativar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CalendarFeedIntegration;
