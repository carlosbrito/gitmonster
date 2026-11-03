## Context

Hoje o fluxo de conflito tem três peças soltas:

- `getStatus` (main) já marca cada arquivo `u` do porcelain v2 com `conflicted: true` e detecta a operação (`MERGE_HEAD`, `rebase-merge`…). O renderer recebe tudo em `status.files`.
- `ChangesPanel` joga os conflitados em "Arquivos não staged" com a letra `!`; o botão "+" deles é "marcar como resolvido". Num merge grande, a lista "staged" tem milhares de linhas e os conflitos não chamam atenção.
- A faixa `.merging` em `RepoView` é texto fixo ("Resolva os conflitos… continue ou aborte") e aparece sempre que há operação, inclusive quando já não resta conflito.
- `ConflictView` é aberto só quando `openDiff.conflicted` é verdadeiro, ou seja, só clicando no arquivo na lista de alterações. Clicar no mesmo arquivo nos detalhes do commit (painel COMMIT/ARQUIVOS) abre o `DiffView` somente leitura do commit, sem pista do conflito. Depois de salvar, `resolveOpenConflict` fecha o editor e o usuário volta ao grafo sem saber qual é o próximo passo.

A change `conflito-nome-branches` (já implementada) mostra o nome das branches nos painéis; esta change não mexe nisso.

## Goals / Non-Goals

**Goals:**
- O usuário identifica em um olhar se há conflitos, quantos e quais.
- Do arquivo conflitado até "Continuar", cada passo é indicado na tela.
- Diferenciar "operação em andamento com conflitos" de "operação em andamento sem conflitos pendentes".

**Non-Goals:**
- Mudar o editor de blocos em si (parsing, escolhas, IA, nomes das branches).
- Editor de 3 vias com mesclagem automática linha a linha.
- Resolver conflitos de submódulo ou de links simbólicos de forma especial.
- Mudar canais IPC ou a forma de `RepoStatus`.

## Decisions

### 1. Lista de conflitos derivada no renderer de `status.files`
A seção "Conflitos" e a faixa usam `status.files.filter(f => f.conflicted)`. O status já é recarregado após cada ação e pelo watcher, então não há canal novo. O tipo do conflito vem das letras `index`/`worktree` do `FileChange`: o `kindOf` de `Conflicts.ts` e o `KIND_LABEL` de `ConflictView.tsx` vão para `src/shared/conflict.ts` (`conflictKindOf(file)`, `CONFLICT_KIND_LABEL`), usados pelo main e pelo renderer.
*Alternativa:* novo IPC `listConflicts` com tipo e contagem de blocos. Descartado: custo de ler cada arquivo e o status já tem o necessário; a contagem de blocos só importa dentro do editor.

### 2. Conflitados só na seção "Conflitos"
`isUnstaged` deixa de incluir `conflicted`; a nova `FileSection` "Conflitos" fica acima de "não staged", só aparece com N > 0, não pode ser recolhida automaticamente (o usuário pode recolher, mas ela reabre quando a contagem muda de 0 para > 0) e usa a cor de alerta. Linha: ícone `alert`, caminho, tipo por extenso em texto secundário, botões **Resolver** e **Marcar resolvido**. Tree/Path e ordenação seguem o modo atual do painel. "Stage All Changes" de "não staged" deixa de incluir conflitados (hoje inclui, o que marca tudo como resolvido sem querer).
A seção é sempre uma lista plana por caminho crescente (`sortedConflicts`), sem o modo Tree nem a ordem invertida do painel: são poucos arquivos, o caminho inteiro importa e a mesma ordem precisa valer na faixa e na navegação do editor (que ficam fora do painel e não conhecem a preferência dele).
*Alternativa:* manter em "não staged" com destaque. Descartado: continua sumindo em listas grandes e mistura semânticas ("+" significa coisas diferentes).

### 3. `OperationBanner` com dois estados
Componente novo recebe `operation`, `conflicts: FileChange[]`, `busy` e callbacks (`onOpen(path)`, `continue`, `skip`, `abort`).
- **Com conflitos:** "Merge em andamento: **3 arquivos em conflito**: `a.ts`, `b.ts`, `c.md` +2". Nomes mostram só o basename (tooltip com o caminho), no máximo 3. Botões: **Resolver conflitos** (primário, abre o primeiro na ordem do painel), **Abortar**; **Continuar** fica visível mas desabilitado com tooltip "Resolva os N conflitos antes de continuar" (o git recusaria).
- **Sem conflitos:** "Merge em andamento. Nenhum conflito pendente." + **Continuar** (primário) e **Abortar**. No rebase/cherry-pick/revert também **Pular passo**.
Texto da operação vem do `OPERATION_LABEL` existente.

### 4. Navegação e avanço automático ficam no `RepoView`
`RepoView` calcula a lista ordenada de conflitos (mesma ordem da seção) e passa ao `ConflictView` `position` ("2 de 5"), `onPrev`/`onNext`. `resolveOpenConflict` passa a: rodar a resolução → recarregar o status → se ainda houver conflitado, abrir o próximo depois do atual (ou o primeiro, se o atual era o último) → senão fechar o editor e mostrar um aviso (`s.notice`) "Todos os conflitos resolvidos. Clique em Continuar para concluir." A escolha do próximo é uma função pura `nextConflict(paths, current)` testável.
*Alternativa:* fechar sempre e deixar o usuário clicar de novo. É o comportamento atual e o motivo da queixa.

### 5. Guia e navegação de blocos dentro do `ConflictView`
- Linha de passos fixa abaixo da linha de contexto, recolhível (estado em `localStorage`, tolerante a falha): "1. Para cada bloco, escolha **Usar <nosso>**, **Usar <deles>**, **Ambos** ou **Editar à mão** · 2. **Salvar resolução** grava e marca o arquivo como resolvido · 3. Com todos os arquivos resolvidos, **Continuar** na faixa amarela". Usa os nomes das branches quando `sides` existe.
- Na `diff-bar`: "3 de 7 blocos resolvidos" e botão **Próximo pendente** (`scrollIntoView` no próximo `.conflict-block` sem escolha; desabilitado quando nada pendente).
- Botão "Salvar resolução" ganha texto dinâmico: "Salvar e ir para o próximo" quando houver outro arquivo em conflito.

### 6. Aviso no `DiffView` de commit
`RepoView` sabe o conjunto de caminhos conflitados. Quando `openDiff.commitHash` existe, há operação e o caminho está no conjunto, `DiffView` recebe `conflictHint` e renderiza uma faixa: "Este arquivo está em conflito no merge em andamento. Você está vendo o diff do commit, não o conflito." + **Abrir editor de conflitos** (chama `onOpen` com o alvo de working tree).

### 7. Confirmação ao marcar resolvido com marcadores
"Marcar resolvido" (seção e menu) chama antes `getConflict` e, se `editable` e `hasConflictMarkers(content)`, abre o diálogo de confirmação existente (`dialogs.confirm`): "a.ts ainda tem N blocos de conflito. Marcar como resolvido mesmo assim? Os marcadores <<<<<<< irão para o commit." Arquivos não editáveis (binário/removido) seguem sem confirmação.

## Risks / Trade-offs

- [Status desatualizado logo após salvar → abre um arquivo já resolvido] → o avanço lê um status novo depois do `s.run`, nunca a lista anterior.
- [Resposta atrasada do diff de commit sobrescreve o editor aberto pelo aviso] → `showDiff`/`showCommitFile` numeram os pedidos e só aplicam a resposta do último.
- [Arquivo binário ou removido como "próximo"] → o `ConflictView` já trata `editable: false` com os botões de arquivo inteiro; nada muda.
- [Usuário não quer avanço automático] → o fechamento continua disponível em "← Grafo"; o aviso final aparece de qualquer forma. Sem configuração nova por ora.
- [Faixa com nomes longos quebra o layout] → basename, máx. 3 nomes, `text-overflow: ellipsis`, caminho no tooltip.
- [Remover conflitados de "não staged" quebra e2e existentes] → atualizar `e2e/conflicts.mjs` e `e2e/changes-panel.mjs` junto.
- [`getConflict` antes de "Marcar resolvido" custa uma leitura de arquivo] → só ocorre na ação explícita, limitado a 5 MB como hoje.

## Open Questions

- No print do usuário, "Arquivos não staged (0)" com a faixa ativa sugere que os conflitos já estavam marcados (ou não existiam) e só faltava **Continuar**; o estado "Nenhum conflito pendente" cobre isso. Se, ao reproduzir, aparecer conflito que o `parseStatusV2` não detecta, abrir bug separado.
