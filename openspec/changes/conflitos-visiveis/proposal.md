## Why

Quando um merge (ou rebase, cherry-pick, revert) para em conflito, o GitMonster não deixa claro **quais arquivos** estão em conflito nem **o que fazer** com eles. A faixa amarela só diz "Resolva os conflitos (marque os arquivos com "+")", sem listar nada; os arquivos conflitados ficam misturados em "Arquivos não staged" com a letra `!` (e, num merge grande, somem no meio de milhares de linhas); e é fácil clicar num arquivo do commit selecionado no grafo, que abre um diff somente leitura do commit, sem nenhuma pista de onde está o editor de conflitos. No caso que motivou a change, o usuário viu 13 499 arquivos staged, "Arquivos não staged (0)" e a faixa pedindo para resolver conflitos, e não conseguiu descobrir se ainda havia conflito nem como resolvê-lo.

## What Changes

- **Seção "Conflitos (N)" no topo do painel de alterações**, destacada em cor de alerta, separada de "não staged" e "staged". Cada linha mostra o caminho, o tipo do conflito ("modificado nos dois lados", "removido por eles"…) e ações explícitas: **Resolver** (abre o editor) e **Marcar resolvido**. Arquivos conflitados deixam de aparecer em "Arquivos não staged".
- **Faixa da operação mais informativa**: mostra quantos arquivos ainda estão em conflito e os primeiros nomes como links (clicar abre o editor daquele arquivo), com "+N" quando houver mais. Os comandos viram botões: **Resolver conflitos** (abre o primeiro), **Continuar** e **Abortar** (e **Pular passo** fora do merge).
- **Estado "conflitos resolvidos"**: quando a operação segue em andamento mas não restam conflitos, a faixa passa a dizer "Nenhum conflito pendente. Clique em Continuar para concluir o merge", com o **Continuar** em destaque, em vez de continuar pedindo para resolver conflitos.
- **Guia no editor de conflitos**: uma linha curta com os passos (1. escolha um lado ou edite cada bloco, 2. Salvar resolução marca o arquivo como resolvido, 3. com todos resolvidos, Continuar) e o significado de cada botão de escolha.
- **Navegação entre arquivos em conflito** no editor: "Arquivo 2 de 5" com anterior/próximo; ao salvar a resolução, o editor abre o próximo arquivo pendente; ao resolver o último, fecha e a faixa mostra o estado "conflitos resolvidos".
- **Navegação entre blocos**: botão "Próximo pendente" que rola até o próximo bloco sem escolha, e contador "3 de 7 resolvidos" na barra.
- **Aviso no diff de commit**: se, durante uma operação, o usuário abrir pelo grafo um arquivo que está em conflito, o diff somente leitura mostra uma faixa "Este arquivo está em conflito no merge em andamento" com o botão **Abrir editor de conflitos**.
- **Proteção ao marcar resolvido**: "Marcar resolvido" num arquivo que ainda tem marcadores `<<<<<<<` pede confirmação antes de colocá-lo no stage.

## Capabilities

### New Capabilities
- `conflict-visibility`: listagem explícita dos arquivos em conflito (seção própria no painel de alterações e faixa da operação com contagem, nomes e estado "resolvidos"), e o aviso no diff de commit para arquivos conflitados.
- `conflict-resolution-guide`: orientação e navegação dentro do editor de conflitos (passos, navegação entre arquivos e blocos, avanço automático ao salvar, confirmação ao marcar resolvido com marcadores restantes).

### Modified Capabilities
<!-- nenhuma: as specs existentes (branch-from-branch, error-dialog, graph-*, sidebar-*) não mudam; `conflict-side-labels` (change conflito-nome-branches) continua valendo como está -->

## Impact

- `src/shared/conflict.ts`: passa a exportar o mapeamento XY → `ConflictKind` e os rótulos por extenso (hoje em `src/main/git/Conflicts.ts` e `src/renderer/ConflictView.tsx`), para o painel mostrar o tipo sem chamar o main.
- `src/main/git/Conflicts.ts`: usa o mapeamento compartilhado; sem mudança de IPC.
- `src/renderer/ChangesPanel.tsx` e `src/renderer/changes/*`: nova seção "Conflitos", conflitados fora de "não staged".
- `src/renderer/RepoView.tsx`: faixa da operação extraída para um componente (`OperationBanner`), navegação entre conflitos e avanço automático após salvar.
- `src/renderer/ConflictView.tsx`: guia de passos, navegação entre arquivos e blocos, contador de resolvidos.
- `src/renderer/DiffView.tsx`: faixa de aviso para arquivo conflitado aberto a partir de um commit.
- `src/renderer/styles.css`: estilos da seção de conflitos, da faixa e do guia.
- Testes: unitários do mapeamento e da lógica de "próximo conflito"; e2e em `e2e/conflicts.mjs` (seção, faixa com contagem, estado resolvido, avanço automático, aviso no diff de commit).
- Nenhuma dependência nova; IPC inalterado.
