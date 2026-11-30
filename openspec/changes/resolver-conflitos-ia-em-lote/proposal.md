## Why

Hoje a IA só resolve conflitos **um arquivo por vez**: o usuário abre o editor de cada arquivo, clica em "Resolver com IA", revisa e salva, e repete isso para cada um. Num merge com 10, 20 ou 40 arquivos em conflito isso vira dezenas de cliques e espera serial. Falta uma ação que mande a IA resolver **todos os conflitos de uma vez** e deixe para o usuário revisar só o que ela não teve segurança.

## What Changes

- Nova ação **"Resolver todos com IA"** na faixa da operação (ao lado de **Resolver conflitos**) e no cabeçalho da seção **Conflitos (N)** do painel de alterações. Só aparece com operação em andamento e arquivos em conflito; fica desabilitada com o motivo quando a IA está desligada, sem chave ou ocupada.
- Antes de rodar, uma confirmação mostra quantos arquivos serão enviados para o provedor de IA e quantos ficam de fora (binários, removidos por um lado, grandes demais ou sem marcadores), que continuam para resolução manual.
- A IA processa os arquivos elegíveis com concorrência limitada, mostrando progresso ("Resolvendo 7 de 23 · src/app.ts") e um botão **Cancelar**. Cancelar interrompe os pedidos ainda pendentes; o que já foi aplicado continua aplicado.
- Cada arquivo é tratado conforme a confiança da IA:
  - **Todos os blocos com confiança ≥ limiar (padrão 70%)**: a resolução é gravada no arquivo e o arquivo vai para o stage (sai da seção Conflitos).
  - **Algum bloco abaixo do limiar**: nada é gravado; a proposta fica guardada e o arquivo continua em Conflitos com o selo **"IA: revisar"**. Ao abrir o editor, a proposta já vem preenchida nos blocos (com explicação e confiança), como hoje no "Resolver com IA" por arquivo.
  - **Falha** (erro do provedor, resposta inválida, grande demais): o arquivo continua em Conflitos sem alteração, com o motivo.
- Ao terminar, um resumo lista os arquivos **resolvidos**, **para revisar**, **com falha** e **ignorados**, cada um clicável para abrir o editor, e oferece **Desfazer resoluções da IA**, que devolve os arquivos aplicados ao estado de conflito (`git checkout -m`).
- Arquivos aplicados pela IA mostram uma marca discreta "✨ IA" até a operação ser concluída ou abortada, para o usuário saber o que conferir antes de **Continuar**.
- O limiar de confiança vira uma configuração em **Configurações > IA** (50% a 100%; 100% = nunca aplicar sozinho, só preparar propostas).

## Capabilities

### New Capabilities
- `ai-batch-conflict-resolution`: resolver com IA todos os arquivos em conflito de uma operação numa única ação, com confirmação, progresso, aplicação automática por limiar de confiança, propostas pendentes para revisão, resumo final e desfazer.

### Modified Capabilities
<!-- nenhuma: os pontos de entrada novos são descritos na capability nova, sem mudar os requisitos existentes de conflict-visibility e conflict-resolution-guide. -->

## Impact

- `src/main/ai/AiService.ts`: nova operação em lote (`conflictBatch`) reaproveitando o prompt e o parser de `conflict`, com concorrência limitada, cancelamento único e eventos de progresso.
- `src/main/ai/AiGit.ts` / `src/main/git/Conflicts.ts`: montagem do conteúdo resolvido a partir das resoluções (`buildResult` de `shared/conflict`) e gravação + stage; nova função para reabrir o conflito (`git checkout -m -- <paths>`).
- `src/main/ai/AiSettings.ts` e `src/renderer/ai/AiSettingsSection.tsx`: limiar de confiança para aplicação automática.
- IPC: novos canais em `ipc-schemas.ts`, `index.ts`, `preload/index.ts` e `shared/types.ts` (iniciar lote, evento de progresso, cancelar, desfazer).
- Renderer: `OperationBanner.tsx`, cabeçalho da seção Conflitos (`changes/FileSection.tsx`/`ConflictRow.tsx`), novo diálogo de confirmação/progresso/resumo, `RepoView.tsx` (estado do lote e propostas pendentes por arquivo) e `ConflictView.tsx` (abrir já com a proposta pendente).
- Consentimento de envio de código para o provedor (`useAi`) continua valendo; o aviso de confirmação do lote informa a quantidade de arquivos.
- Testes: `tests/AiService.test.ts` (lote, limiar, falha parcial, cancelamento), `tests/Conflicts.test.ts` (reabrir conflito), e2e em `e2e/ai.mjs`/`e2e/conflicts.mjs`.
