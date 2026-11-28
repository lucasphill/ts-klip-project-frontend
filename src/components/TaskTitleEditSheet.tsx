import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useKeyboardViewport } from "../hooks/useKeyboardViewport";

type TaskTitleEditSheetProps = {
  /** Tarefa em edição; null mantém o box fechado. */
  task: { id: string; title: string } | null;
  onSave: (taskId: string, title: string) => void;
  onClose: () => void;
};

/**
 * Box de edição do título: sobe da parte de baixo da tela com um campo grande,
 * então o texto aparece inteiro, não importa quantas linhas a lista mostre.
 */
const TaskTitleEditSheet = ({ task, onSave, onClose }: TaskTitleEditSheetProps) => {
  const isOpen = task !== null;
  // Guarda a última tarefa para o conteúdo não esvaziar durante a animação de saída.
  const [shownTask, setShownTask] = useState(task);
  const [draft, setDraft] = useState(task?.title ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const keyboard = useKeyboardViewport(isOpen);

  useEffect(() => {
    if (!task) return;
    setShownTask(task);
    setDraft(task.title);
    // Só reinicia o rascunho ao abrir outra tarefa, não a cada digitação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id]);

  const save = () => {
    if (!shownTask) return;
    if (draft !== shownTask.title) onSave(shownTask.id, draft);
    onClose();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      save();
    }
  };

  // O teclado cobre a página no iOS: sobe o box para ficar logo acima dele.
  const keyboardStyle = keyboard
    ? {
        bottom: Math.max(0, window.innerHeight - keyboard.top - keyboard.height),
        maxHeight: keyboard.height - 16,
      }
    : undefined;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        style={keyboardStyle}
        className="gap-3 rounded-t-2xl border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const el = textareaRef.current;
          if (!el) return;
          el.focus();
          el.setSelectionRange(el.value.length, el.value.length);
        }}
      >
        <SheetHeader className="p-0">
          <SheetTitle className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            Título da tarefa
          </SheetTitle>
          <SheetDescription className="sr-only">Edite o título completo da tarefa e toque em Salvar.</SheetDescription>
        </SheetHeader>

        <Textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escreva uma tarefa..."
          aria-label="Título da tarefa"
          className="max-h-[40vh] min-h-24 resize-none overflow-y-auto border-[var(--border-subtle)] bg-[var(--bg-soft)] text-base leading-snug text-[var(--text-primary)]"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] px-4 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-soft)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[var(--brand)] px-5 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-strong)]"
          >
            Salvar
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default TaskTitleEditSheet;
