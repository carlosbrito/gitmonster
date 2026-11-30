import { CONFLICT_KIND_LABEL, conflictKindOf } from "../../shared/conflict";
import type { FileChange } from "../../shared/types";
import { splitPath } from "../changesTree";
import { Icon } from "../icons";

export interface ConflictRowProps {
  file: FileChange;
  active: boolean;
  busy: boolean;
  onOpen(): void;
  onMarkResolved(): void;
  onMenu(point: { x: number; y: number }): void;
  /** A IA deixou uma proposta para este arquivo que ainda precisa de revisão. */
  aiReview?: boolean;
}

/** Linha da seção "Conflitos": caminho, tipo do conflito por extenso e as ações sempre visíveis. */
export function ConflictRow({ file, active, busy, onOpen, onMarkResolved, onMenu, aiReview = false }: ConflictRowProps) {
  const { dir, name } = splitPath(file.path);
  const kind = CONFLICT_KIND_LABEL[conflictKindOf(file)];
  return (
    <li
      className={active ? "file conflict-row active" : "file conflict-row"}
      onContextMenu={(e) => {
        e.preventDefault();
        onMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <button className="file-open" title={`${file.path}: ${kind}`} onClick={onOpen}>
        <span className="fk-icon fk-conflict" role="img" aria-label="Conflito">
          <Icon name="alert" size={14} />
        </span>
        <span className="conflict-row-text">
          <span className="file-name">
            <span className="file-dir">{dir}</span>
            {name}
          </span>
          <span className="conflict-row-kind">
            {kind}
            {aiReview && (
              <span className="ai-badge review" title="A IA preparou uma proposta com confiança baixa: abra para revisar antes de salvar">
                IA: revisar
              </span>
            )}
          </span>
        </span>
      </button>
      <button className="conflict-row-btn primary" disabled={busy} onClick={onOpen} aria-label={`Resolver ${file.path}`}>
        Resolver
      </button>
      <button
        className="conflict-row-btn"
        disabled={busy}
        title="Coloca o arquivo no stage como resolvido (avisa se ainda houver marcadores <<<<<<<)"
        onClick={onMarkResolved}
        aria-label={`Marcar ${file.path} como resolvido`}
      >
        Marcar resolvido
      </button>
    </li>
  );
}
