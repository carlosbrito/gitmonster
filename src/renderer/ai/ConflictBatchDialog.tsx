import { useEffect, useRef } from "react";
import type { AiConflictBatchItem } from "../../shared/types";
import { batchConfirmText, batchItemDetail, groupBatchItems } from "./conflictBatch";
import type { BatchPhase } from "./useConflictBatch";

export interface ConflictBatchDialogProps {
  phase: BatchPhase;
  /** Arquivos ainda em conflito (o resumo lembra do Continuar quando não sobra nenhum). */
  remainingConflicts: number;
  /** Quantos arquivos aplicados pela IA ainda podem ser desfeitos. */
  undoable: number;
  busy: boolean;
  onConfirm(): void;
  onCancel(): void;
  onClose(): void;
  onUndo(): void;
  onOpenFile(item: AiConflictBatchItem): void;
}

/** O "Resolver todos com IA" do começo ao fim: confirmação, progresso e resumo, no mesmo diálogo modal. */
export function ConflictBatchDialog({ phase, remainingConflicts, undoable, busy, onConfirm, onCancel, onClose, onUndo, onOpenFile }: ConflictBatchDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Esc: na confirmação e no resumo fecha; durante o processamento cancela o lote.
  const onEsc = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (phase.kind === "running") onCancel();
    else onClose();
  };

  return (
    <dialog ref={ref} className="confirm conflict-batch" aria-label="Resolver todos com IA" onCancel={onEsc}>
      <h3 className="dialog-title">✨ Resolver todos com IA</h3>

      {phase.kind === "confirm" && (
        <>
          <p>{batchConfirmText(phase.plan.eligible.length, phase.provider)}</p>
          {phase.plan.skipped.length > 0 && (
            <div className="batch-skipped">
              <p className="dim">
                {phase.plan.skipped.length === 1 ? "1 arquivo fica" : `${phase.plan.skipped.length} arquivos ficam`} para resolução manual:
              </p>
              <ul>
                {phase.plan.skipped.map((s) => (
                  <li key={s.path}>
                    <code>{s.path}</code> <span className="dim">— {s.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="confirm-actions">
            <button autoFocus onClick={onClose}>
              Cancelar
            </button>
            <button className="primary" onClick={onConfirm}>
              Resolver {phase.plan.eligible.length === 1 ? "1 arquivo" : `${phase.plan.eligible.length} arquivos`}
            </button>
          </div>
        </>
      )}

      {phase.kind === "running" && (
        <>
          <p role="status">
            <span className="spinner" aria-hidden="true" /> Resolvendo {phase.done} de {phase.total}
            {phase.current && (
              <>
                {" · "}
                <code>{phase.current}</code>
              </>
            )}
          </p>
          <progress max={phase.total} value={phase.done} aria-label="Progresso da IA" />
          <div className="confirm-actions">
            <button autoFocus onClick={onCancel}>
              Cancelar
            </button>
          </div>
        </>
      )}

      {phase.kind === "summary" && (
        <>
          {phase.cancelled && <p className="notice">Cancelado: os arquivos já resolvidos continuam resolvidos.</p>}
          {groupBatchItems(phase.items).map((g) => (
            <section key={g.key} className={`batch-group batch-${g.key}`} aria-label={g.title}>
              <h4>
                {g.title} ({g.items.length})
              </h4>
              <ul>
                {g.items.map((item) => {
                  const detail = batchItemDetail(item);
                  return (
                    <li key={item.path}>
                      <button className="link" title={item.path} onClick={() => onOpenFile(item)}>
                        {item.path}
                      </button>
                      {detail && <span className="dim"> — {detail}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {phase.reopen && phase.reopen.reopened.length > 0 && (
            <p className="notice">
              {phase.reopen.reopened.length === 1 ? "1 arquivo voltou" : `${phase.reopen.reopened.length} arquivos voltaram`} ao estado de conflito.
            </p>
          )}
          {phase.reopen?.skipped.map((s) => (
            <p key={s.path} className="notice">
              {s.reason}
            </p>
          ))}
          {remainingConflicts === 0 ? (
            <p>
              <strong>Todos os conflitos resolvidos pela IA.</strong> Revise as alterações e clique em Continuar para concluir.
            </p>
          ) : (
            <p className="dim">Gerado por IA: confira os arquivos resolvidos antes de clicar em Continuar.</p>
          )}
          <div className="confirm-actions">
            {undoable > 0 && (
              <button disabled={busy} onClick={onUndo} title="Devolve ao estado de conflito os arquivos que a IA resolveu sozinha">
                Desfazer resoluções da IA
              </button>
            )}
            <button autoFocus onClick={onClose}>
              Fechar
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
