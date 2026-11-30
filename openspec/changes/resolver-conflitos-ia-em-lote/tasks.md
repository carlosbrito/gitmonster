## 1. Tipos, configuração e IPC

- [x] 1.1 Em `src/shared/types.ts`, adicionar `AiConflictBatchPlan` (`eligible`, `skipped` com motivo), `AiConflictBatchItem` (`applied` | `review` | `failed` | `skipped` | `notProcessed`, com proposta ou motivo), `AiConflictBatchProgress` e `AiConflictBatchResult`; incluir os métodos novos na API do preload
- [x] 1.2 Adicionar `conflictAutoApplyThreshold` (0,5–1,0, padrão 0,7) em `AiSettings`, com default no schema zod de `AiSettings.ts`; teste em `tests/AiSettings.test.ts` para configuração antiga sem o campo
- [x] 1.3 Criar schemas e canais `aiConflictBatchPlan`, `aiConflictBatch`, `aiConflictBatchProgress` (evento) e `aiReopenConflicts` em `ipc-schemas.ts`, `main/index.ts` e `preload/index.ts` (cancelamento reaproveita `aiCancel` com o id do lote)

## 2. Git: aplicar e desfazer

- [x] 2.1 Em `src/main/git/Conflicts.ts`, função que captura o snapshot de um arquivo em conflito (conteúdo com marcadores + entradas `git ls-files -u -z`)
- [x] 2.2 Função `reopenConflicts(root, snapshots)` que restaura os estágios 1/2/3 com `git update-index --index-info` e regrava o arquivo com marcadores, pulando (e reportando) arquivos cujo conteúdo atual difere do aplicado
- [x] 2.3 Testes de integração em `tests/Conflicts.test.ts`: merge com conflito → aplicar → reabrir → `git ls-files -u` e conteúdo iguais ao original; arquivo editado depois não é revertido

## 3. Serviço de IA em lote

- [x] 3.1 Extrair de `AiService.conflict` a parte reutilizável (montar prompt com encolhimento, rodar, parsear) para usar por arquivo no lote com um `AbortSignal` compartilhado
- [x] 3.2 Implementar `conflictBatchPlan(root)` usando o status e `getConflict` (`editable`/`reason`) para separar elegíveis e ignorados
- [x] 3.3 Implementar `conflictBatch(root, paths, batchId, onProgress)` com pool de 3, um pedido por arquivo, falha isolada por arquivo e cancelamento que marca os restantes como `notProcessed`
- [x] 3.4 Aplicação por limiar: `min(confidence) >= limiar` → conferir conteúdo inalterado, montar com `parseConflicts` + `buildResult` + `matchLineEndings`, guardar snapshot e chamar `resolveConflict`; senão devolver a proposta como `review`
- [x] 3.5 Guardar em memória os snapshots aplicados por repositório e expor `reopenAiConflicts(root, paths)`; limpar ao fim/aborto da operação
- [x] 3.6 Testes em `tests/AiService.test.ts`: limiar (aplica/revisa), limiar 1,0, falha parcial, arquivo alterado durante o lote, cancelamento no meio, concorrência máxima 3, nenhum elegível

## 4. Renderer: entrada, confirmação e progresso

- [x] 4.1 Hook/estado do lote em `RepoView.tsx` (fase: plano → confirmação → progresso → resumo; propostas pendentes `Map<path, AiConflictResult>`; conjunto de aplicados), usando `useAi.run` para configuração e consentimento
- [x] 4.2 Botão **Resolver todos com IA** em `OperationBanner.tsx` e no cabeçalho da seção Conflitos, com desabilitado + dica vindos de `ai.disabledReason`
- [x] 4.3 Diálogo de confirmação com contagem de elegíveis e lista de ignorados; aviso quando nenhum é elegível
- [x] 4.4 Diálogo de progresso ("Resolvendo X de N", arquivo atual) com **Cancelar** ligado a `aiCancel(batchId)`

## 5. Renderer: resumo, revisão e desfazer

- [x] 5.1 Diálogo de resumo com grupos Resolvidos / Para revisar / Com falha / Ignorados / Não processados, arquivos clicáveis e lembrete de **Continuar** quando não restar conflito
- [x] 5.2 Selo "IA: revisar" em `ConflictRow.tsx` para arquivos com proposta pendente
- [x] 5.3 Prop `pendingAi` em `ConflictView.tsx`: aplicar a proposta ao abrir (mesma lógica de `resolveWithAi`, com **Desfazer IA**); descartar se a contagem de blocos não bater
- [x] 5.4 Marca "✨ IA" com dica nas linhas staged dos arquivos aplicados pelo lote
- [x] 5.5 **Desfazer resoluções da IA** no resumo e na faixa, chamando `aiReopenConflicts` e mostrando os arquivos não revertidos
- [x] 5.6 Limpar propostas, selos e marcas quando o arquivo sai/volta de conflito, a operação conclui/aborta ou o repositório muda

## 6. Configurações e validação

- [x] 6.1 Controle do limiar (50–100%) em `AiSettingsSection.tsx`, com texto explicando que 100% nunca aplica sozinho
- [x] 6.2 E2E em `e2e/ai.mjs` (ou `e2e/conflicts.mjs`) com provedor fake: merge com vários conflitos → resolver todos → resumo → revisar um → desfazer
- [x] 6.3 Rodar `npm test`, typecheck e e2e; atualizar README na seção de IA
