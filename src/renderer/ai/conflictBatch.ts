import type { AiConflictBatchItem } from "../../shared/types";

export type BatchGroupKey = "applied" | "review" | "failed" | "skipped" | "notProcessed";

export interface BatchGroup {
  key: BatchGroupKey;
  title: string;
  items: AiConflictBatchItem[];
}

const TITLES: Record<BatchGroupKey, string> = {
  applied: "Resolvidos pela IA",
  review: "Para revisar",
  failed: "Com falha",
  skipped: "Ignorados",
  notProcessed: "Não processados",
};

const ORDER: BatchGroupKey[] = ["applied", "review", "failed", "skipped", "notProcessed"];

/** Agrupa o resultado do lote na ordem do resumo, sem grupos vazios. */
export function groupBatchItems(items: readonly AiConflictBatchItem[]): BatchGroup[] {
  return ORDER.map((key) => ({ key, title: TITLES[key], items: items.filter((i) => i.status === key) })).filter((g) => g.items.length > 0);
}

/** O que mostrar ao lado do arquivo no resumo: o motivo, ou a confiança da IA. */
export function batchItemDetail(item: AiConflictBatchItem): string | null {
  switch (item.status) {
    case "applied":
      return `confiança ${Math.round(item.minConfidence * 100)}%`;
    case "review": {
      const min = Math.min(...item.result.resolutions.map((r) => r.confidence));
      return item.reason ?? `menor confiança ${Math.round(min * 100)}%`;
    }
    case "failed":
    case "skipped":
      return item.reason;
    case "notProcessed":
      return null;
  }
}

const files = (n: number) => (n === 1 ? "1 arquivo" : `${n} arquivos`);

/** Texto da confirmação antes de enviar. */
export function batchConfirmText(eligible: number, provider: string): string {
  return `${files(eligible)} em conflito ${eligible === 1 ? "será enviado" : "serão enviados"} para ${provider}. Os arquivos com confiança suficiente são gravados e marcados como resolvidos; os outros ficam com a proposta da IA para você revisar.`;
}
