import { useCallback, useEffect, useRef, useState } from "react";
import { PROVIDERS } from "../../shared/aiProviders";
import type { AiConflictBatchItem, AiConflictBatchPlan, AiConflictBatchResult, AiConflictResult, AiReopenResult, Operation } from "../../shared/types";
import { errorMessage } from "../util";
import type { AiController } from "./useAi";

export type BatchPhase =
  | { kind: "confirm"; plan: AiConflictBatchPlan; provider: string }
  | { kind: "running"; done: number; total: number; current: string | null }
  | { kind: "summary"; items: AiConflictBatchItem[]; cancelled: boolean; reopen: AiReopenResult | null };

export interface ConflictBatch {
  phase: BatchPhase | null;
  /** Propostas da IA ainda não gravadas ("IA: revisar"), por caminho. */
  pending: ReadonlyMap<string, AiConflictResult>;
  /** Arquivos que a IA gravou e colocou no stage nesta operação. */
  applied: ReadonlySet<string>;
  start(): void;
  confirm(): void;
  cancel(): void;
  close(): void;
  undo(): void;
  /** A proposta não serve mais (o arquivo mudou): some o selo e o editor abre sem ela. */
  discardPending(path: string): void;
}

export interface ConflictBatchDeps {
  root: string;
  ai: AiController;
  operation: Operation | null;
  /** Arquivos em conflito agora. */
  conflictPaths: readonly string[];
  /** Executa uma operação git e recarrega o status (mostra o erro, se houver). */
  run(op: () => Promise<unknown>): Promise<boolean>;
  setNotice(notice: string | null): void;
  setError(error: string | null): void;
}

/** "Resolver todos com IA": confirmação, progresso, resumo, propostas pendentes e desfazer. */
export function useConflictBatch({ root, ai, operation, conflictPaths, run, setNotice, setError }: ConflictBatchDeps): ConflictBatch {
  const [phase, setPhase] = useState<BatchPhase | null>(null);
  const [pending, setPending] = useState<ReadonlyMap<string, AiConflictResult>>(new Map());
  const [applied, setApplied] = useState<ReadonlySet<string>>(new Set());
  const batchId = useRef<string | null>(null);

  // Progresso só do lote deste repositório.
  useEffect(
    () =>
      window.gitmonster.onAiConflictBatchProgress((p) => {
        if (p.batchId !== batchId.current) return;
        setPhase((cur) => (cur?.kind === "running" ? { kind: "running", done: p.done, total: p.total, current: p.item ? cur.current : p.current } : cur));
      }),
    [],
  );

  // Fim da operação descarta tudo; arquivo que saiu do conflito perde a proposta; arquivo que voltou ao conflito perde a marca.
  const conflictKey = conflictPaths.join("\0");
  useEffect(() => {
    if (operation === null) {
      setPending((cur) => (cur.size === 0 ? cur : new Map()));
      setApplied((cur) => (cur.size === 0 ? cur : new Set()));
      return;
    }
    const inConflict = new Set(conflictPaths);
    setPending((cur) => ([...cur.keys()].every((p) => inConflict.has(p)) ? cur : new Map([...cur].filter(([p]) => inConflict.has(p)))));
    setApplied((cur) => ([...cur].some((p) => inConflict.has(p)) ? new Set([...cur].filter((p) => !inConflict.has(p))) : cur));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operation, conflictKey]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const [plan, view] = await Promise.all([window.gitmonster.aiConflictBatchPlan(root), window.gitmonster.aiGetSettings()]);
      if (plan.eligible.length === 0) {
        setNotice("Nenhum arquivo em conflito pode ser resolvido com IA (binários, removidos ou sem marcadores). Resolva-os à mão.");
        return;
      }
      setPhase({ kind: "confirm", plan, provider: PROVIDERS[view.settings.provider].label });
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [root, setError, setNotice]);

  const confirm = useCallback(async () => {
    if (phase?.kind !== "confirm") return;
    const { plan } = phase;
    setPhase({ kind: "running", done: 0, total: plan.eligible.length, current: null });
    const out: { result: AiConflictBatchResult | null } = { result: null };
    // `run` recarrega o status no fim, com ou sem sucesso: arquivos aplicados antes de um cancelamento também aparecem.
    await run(async () => {
      out.result = await ai.run((id) => {
        batchId.current = id;
        return window.gitmonster.aiConflictBatch(root, plan.eligible, id);
      });
    });
    batchId.current = null;
    const done = out.result;
    if (!done) {
      // Bloqueado, sem consentimento ou falha geral (o motivo aparece na faixa da IA).
      setPhase(null);
      return;
    }
    const skipped: AiConflictBatchItem[] = plan.skipped.map((s) => ({ path: s.path, status: "skipped", reason: s.reason }));
    const items = [...done.items, ...skipped];
    setPending((cur) => {
      const next = new Map(cur);
      for (const i of done.items) {
        if (i.status === "review") next.set(i.path, i.result);
        else next.delete(i.path);
      }
      return next;
    });
    setApplied((cur) => new Set([...cur, ...done.items.filter((i) => i.status === "applied").map((i) => i.path)]));
    setPhase({ kind: "summary", items, cancelled: done.cancelled, reopen: null });
  }, [phase, ai, root, run]);

  const undo = useCallback(async () => {
    const paths = [...applied];
    if (paths.length === 0) return;
    const out: { reopen: AiReopenResult | null } = { reopen: null };
    await run(async () => {
      out.reopen = await window.gitmonster.aiReopenConflicts(root, paths);
    });
    const result = out.reopen;
    if (!result) return;
    setApplied((cur) => new Set([...cur].filter((p) => !result.reopened.includes(p) && !result.skipped.some((s) => s.path === p))));
    const n = result.reopened.length;
    const msg = `${n === 1 ? "1 arquivo voltou" : `${n} arquivos voltaram`} ao estado de conflito.`;
    setPhase((cur) => (cur?.kind === "summary" ? { ...cur, reopen: result } : cur));
    if (result.skipped.length > 0) setNotice(`${msg} ${result.skipped.map((s) => s.reason).join(" ")}`);
    else setNotice(msg);
  }, [applied, root, run, setNotice]);

  const discardPending = useCallback((path: string) => {
    setPending((cur) => {
      if (!cur.has(path)) return cur;
      const next = new Map(cur);
      next.delete(path);
      return next;
    });
  }, []);

  return {
    phase,
    pending,
    applied,
    start: () => void start(),
    confirm: () => void confirm(),
    cancel: ai.cancel,
    close: () => setPhase(null),
    undo: () => void undo(),
    discardPending,
  };
}
