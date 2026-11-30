import { describe, expect, it } from "vitest";
import { batchConfirmText, batchItemDetail, groupBatchItems } from "../src/renderer/ai/conflictBatch";
import type { AiConflictBatchItem } from "../src/shared/types";

const review = (path: string, confidence: number, reason: string | null = null): AiConflictBatchItem => ({
  path,
  status: "review",
  reason,
  result: { truncated: false, resolutions: [{ resolved: "x", explanation: "", confidence }] },
});

describe("resumo do resolver todos com IA", () => {
  it("agrupa na ordem do resumo e omite grupos vazios", () => {
    const groups = groupBatchItems([
      { path: "c", status: "notProcessed" },
      review("b", 0.4),
      { path: "a", status: "applied", minConfidence: 0.9 },
      { path: "d", status: "failed", reason: "erro" },
    ]);
    expect(groups.map((g) => [g.title, g.items.map((i) => i.path)])).toEqual([
      ["Resolvidos pela IA", ["a"]],
      ["Para revisar", ["b"]],
      ["Com falha", ["d"]],
      ["Não processados", ["c"]],
    ]);
  });

  it("detalhe: confiança, menor confiança ou motivo", () => {
    expect(batchItemDetail({ path: "a", status: "applied", minConfidence: 0.854 })).toBe("confiança 85%");
    expect(batchItemDetail(review("b", 0.5))).toBe("menor confiança 50%");
    expect(batchItemDetail(review("b", 0.9, "O arquivo mudou"))).toBe("O arquivo mudou");
    expect(batchItemDetail({ path: "c", status: "skipped", reason: "binário" })).toBe("binário");
    expect(batchItemDetail({ path: "c", status: "notProcessed" })).toBeNull();
  });

  it("texto da confirmação no singular e no plural", () => {
    expect(batchConfirmText(1, "Anthropic")).toMatch(/^1 arquivo em conflito será enviado para Anthropic\./);
    expect(batchConfirmText(8, "Anthropic")).toMatch(/^8 arquivos em conflito serão enviados para Anthropic\./);
  });
});
