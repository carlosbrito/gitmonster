## Context

O GitMonster já resolve conflitos com IA por arquivo:

- `AiService.conflict(root, path, requestId)` monta os blocos com `AiGit.conflictContent` (mesma ordem/contagem do editor), gera o prompt com `conflictPrompt`, encolhe o entorno se passar do limite e valida a resposta com `parseConflictResolutions` (contagem diferente = erro, nada pela metade). Cada resolução traz `resolved`, `explanation` e `confidence`.
- No renderer, `ConflictView.resolveWithAi` coloca as propostas como escolha `{ custom }` em cada bloco; nada é gravado até **Salvar resolução**, que chama `resolveConflict` (grava + `git add`).
- `useAi.run` cuida de configuração, consentimento de envio de código, id do pedido, cancelamento e erro.
- A faixa (`OperationBanner`) e a seção **Conflitos (N)** já listam os arquivos em conflito.

O problema é o custo de interação: N arquivos = N aberturas do editor + N pedidos seriais. A change adiciona uma orquestração em lote em cima das peças existentes, sem mudar o fluxo por arquivo.

## Goals / Non-Goals

**Goals:**
- Uma ação resolve todos os arquivos em conflito elegíveis, com progresso e cancelamento.
- Aplicar sozinho só o que tem confiança alta; o resto vira proposta pendente para revisão no editor existente.
- Resumo final claro e caminho de volta (desfazer) para tudo que a IA aplicou.
- Reaproveitar prompt, parser, limites de tamanho e consentimento atuais.

**Non-Goals:**
- Resolver arquivos binários, removidos por um dos lados ou sem marcadores (continuam manuais; podem ser resolvidos com "arquivo inteiro: nosso/deles").
- Mandar vários arquivos num único prompt (cross-file). Cada arquivo continua um pedido.
- Concluir a operação sozinho: **Continuar** continua sendo do usuário.
- Persistir propostas pendentes entre reinícios do app.

## Decisions

### 1. Orquestração no processo main, um pedido por arquivo
`AiService.conflictBatch(root, paths, batchId)` roda no main, chamando internamente a mesma lógica de `conflict` para cada arquivo. Um pedido por arquivo mantém o parser estrito ("uma resolução por bloco") por arquivo, isola falhas (um arquivo ruim não derruba o lote) e respeita o limite de prompt já existente.
- *Alternativa:* loop no renderer chamando `aiConflict` N vezes. Rejeitada: N idas e voltas de IPC, cancelamento espalhado, e a aplicação (gravar + stage) ficaria entre dois processos.
- *Alternativa:* um prompt com vários arquivos. Rejeitada: estoura limite fácil, e uma resposta malformada invalidaria o lote todo.

### 2. Concorrência limitada (3) e cancelamento único
Pool de 3 pedidos simultâneos (constante em `templates.ts`/`FEATURE_LIMITS`, ajustável). Um `AbortController` do lote é propagado para cada pedido; `aiCancel(batchId)` aborta todos os pendentes. Arquivos já aplicados ficam aplicados (cancelar não desfaz; o desfazer é explícito).
- *Alternativa:* serial. Simples, mas lento demais para 20+ arquivos. *Alternativa:* paralelismo total. Rejeitada por rate limit de provedores e modelos locais (Ollama).

### 3. Aplicação por limiar de confiança, decidida no main
Para cada arquivo resolvido, se `min(confidence) >= limiar`, o main monta o conteúdo final com `parseConflicts` + `buildResult` (de `shared/conflict`, com `matchLineEndings` igual ao editor), confere que o arquivo ainda é o mesmo que foi lido (comparação de conteúdo; se mudou no disco, vira "para revisar") e chama `resolveConflict` (grava + `git add`). Abaixo do limiar, nada é gravado e as resoluções voltam ao renderer como proposta.
- Usar o **mínimo** e não a média: um bloco duvidoso já basta para pedir revisão humana.
- Limiar padrão 0,7; configurável em **Configurações > IA** entre 0,5 e 1,0 (1,0 = nunca aplica sozinho). Campo novo `conflictAutoApplyThreshold` em `AiSettings`, com default no schema zod (settings antigos continuam válidos, sem migração de versão).

### 4. Progresso por evento IPC
Canal `aiConflictBatchProgress` (main → renderer) com `{ batchId, done, total, current, item? }`, onde `item` é o resultado do arquivo concluído (`applied` | `review` | `failed` | `skipped`, com proposta ou motivo). A chamada `aiConflictBatch` resolve com o resultado completo ao fim. O renderer usa os eventos para a barra e para ir preenchendo as propostas pendentes.

### 5. Elegibilidade antes de enviar
Antes da confirmação, o renderer pede `aiConflictBatchPlan(root)`, que lê o status e `getConflict` de cada arquivo e devolve `{ eligible: paths[], skipped: {path, reason}[] }` (reaproveitando `editable`/`reason`). A confirmação mostra as contagens. O consentimento de envio de código continua em `useAi.run`.

### 6. Propostas pendentes no renderer, consumidas pelo editor
`RepoView` guarda `Map<path, AiConflictResult>` das propostas "para revisar". `ConflictView` ganha a prop opcional `pendingAi`; quando presente e com a mesma contagem de blocos, aplica igual a `resolveWithAi` (incluindo **Desfazer IA**). O mapa é limpo quando o arquivo sai de conflito, quando a operação termina/aborta ou quando o repositório muda.

### 7. Desfazer restaurando estágios do índice
`git checkout -m` sozinho não basta: depois do `git add` os estágios 1/2/3 somem do índice. Por isso o main, antes de aplicar cada arquivo, guarda o conteúdo com marcadores e as entradas de estágio (`git ls-files -u -z -- <path>`). `reopenConflicts(root, paths)` restaura o índice com `git update-index --index-info` (remove a entrada de estágio 0 e reinsere 1/2/3) e regrava o arquivo com marcadores. O registro vive só em memória enquanto a operação estiver ativa.
- *Alternativa:* só `git checkout -m` (funciona apenas enquanto os estágios existem). Rejeitada pelo motivo acima.
- Se o arquivo foi editado depois da aplicação (conteúdo atual ≠ conteúdo aplicado), o desfazer pula esse arquivo e informa.

### 8. Marca "✨ IA" nos arquivos aplicados
O renderer guarda o conjunto de caminhos aplicados pelo lote e mostra a marca nas linhas de staged do painel enquanto a operação estiver em andamento. Só visual, sem estado no git.

## Risks / Trade-offs

- [IA aplica uma resolução errada com confiança alta] → limiar conservador por padrão (mínimo por arquivo), marca "✨ IA", resumo com links, desfazer explícito e a operação só conclui com **Continuar** do usuário.
- [Custo/rate limit com muitos arquivos] → concorrência 3, confirmação mostra quantos arquivos serão enviados, cancelamento a qualquer momento.
- [Arquivo alterado no disco durante o lote] → conferência de conteúdo antes de gravar; se mudou, vira "para revisar".
- [Restaurar estágios do índice é delicado] → testes de integração com repositório real (merge com conflito → aplicar → desfazer → `git ls-files -u` igual ao original).
- [Propostas pendentes se perdem ao fechar o app] → aceito (non-goal); o arquivo continua em conflito e pode ser resolvido de novo.
- [Provedores locais lentos] → timeout por pedido já existente (`conflict: 120s`); falha vira item "com falha", não trava o lote.

## Open Questions

- Concorrência 3 deve ser configurável pelo usuário ou só constante? (Proposta: constante agora.)
- Mostrar estimativa de tokens/custo na confirmação? (Proposta: fora desta change.)
