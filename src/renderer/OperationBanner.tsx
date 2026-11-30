import type { FileChange, Operation } from "../shared/types";
import { OPERATION_LABEL } from "./actions/context";
import { splitPath } from "./changesTree";

export interface OperationBannerProps {
  operation: Operation;
  /** Arquivos em conflito, na ordem da seção "Conflitos". */
  conflicts: FileChange[];
  busy: boolean;
  onOpen(file: FileChange): void;
  onContinue(): void;
  onSkip(): void;
  onAbort(): void;
  /** "Resolver todos com IA" e o desfazer do que a IA aplicou. */
  aiBatch?: {
    /** Por que a IA não pode ser usada agora, ou null. */
    reason: string | null;
    onResolveAll(): void;
    /** Arquivos que a IA resolveu sozinha e ainda podem voltar ao conflito. */
    undoable: number;
    onUndo(): void;
  };
}

/** Quantos nomes de arquivo a faixa mostra antes do "+N". */
const SHOWN = 3;

const plural = (n: number) => (n === 1 ? "1 arquivo em conflito" : `${n} arquivos em conflito`);

/**
 * Faixa de uma operação parada (merge, rebase, cherry-pick, revert). Com conflitos, diz quantos são e leva até
 * eles; sem conflitos, diz que só falta Continuar.
 */
export function OperationBanner({ operation, conflicts, busy, onOpen, onContinue, onSkip, onAbort, aiBatch }: OperationBannerProps) {
  const label = OPERATION_LABEL[operation];
  const n = conflicts.length;
  const continueBlocked = n > 0 ? `Resolva ${n === 1 ? "o conflito" : `os ${n} conflitos`} antes de continuar` : null;

  return (
    <div role="status" className={n > 0 ? "merging op-banner has-conflicts" : "merging op-banner"}>
      <span className="op-text">
        {n > 0 ? (
          <>
            {label} em andamento. <strong>{plural(n)}</strong>:
            <span className="op-files">
              {conflicts.slice(0, SHOWN).map((f) => (
                <button key={f.path} className="link op-file" title={f.path} disabled={busy} onClick={() => onOpen(f)}>
                  {splitPath(f.path).name}
                </button>
              ))}
              {n > SHOWN && <span className="dim">+{n - SHOWN}</span>}
            </span>
          </>
        ) : (
          <>
            {label} em andamento. <strong>Nenhum conflito pendente.</strong> Clique em Continuar para concluir.
          </>
        )}
      </span>
      <span className="op-actions">
        {n > 0 && (
          <button className="op-btn primary" disabled={busy} onClick={() => onOpen(conflicts[0]!)}>
            Resolver conflitos
          </button>
        )}
        {n > 0 && aiBatch && (
          <span title={aiBatch.reason ?? "Pede à IA a resolução de todos os arquivos em conflito de uma vez"}>
            <button className="op-btn" disabled={busy || aiBatch.reason !== null} onClick={aiBatch.onResolveAll}>
              ✨ Resolver todos com IA
            </button>
          </span>
        )}
        {aiBatch && aiBatch.undoable > 0 && (
          <button className="op-btn" disabled={busy} title="Devolve ao estado de conflito os arquivos que a IA resolveu sozinha" onClick={aiBatch.onUndo}>
            Desfazer resoluções da IA
          </button>
        )}
        {/* O span recebe o tooltip: botão desabilitado não dispara hover em todos os navegadores. */}
        <span title={continueBlocked ?? undefined}>
          <button className={n > 0 ? "op-btn" : "op-btn primary"} disabled={busy || n > 0} onClick={onContinue} aria-label={continueBlocked ?? "Continuar"}>
            Continuar
          </button>
        </span>
        {operation !== "merge" && (
          <button className="op-btn" disabled={busy} onClick={onSkip}>
            Pular passo
          </button>
        )}
        <button className="op-btn danger" disabled={busy} onClick={onAbort}>
          Abortar
        </button>
      </span>
    </div>
  );
}
