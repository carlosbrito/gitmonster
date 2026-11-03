## 1. Base compartilhada

- [x] 1.1 Mover `kindOf` de `src/main/git/Conflicts.ts` para `src/shared/conflict.ts` como `conflictKindOf(file: FileChange)` e mover `KIND_LABEL` de `ConflictView.tsx` como `CONFLICT_KIND_LABEL`; ajustar os imports
- [x] 1.2 Testes unitários de `conflictKindOf` para UU, AA, DU, UD, AU, UA, DD e fallback
- [x] 1.3 Função pura `nextConflict(paths: string[], current: string | null): string | null` (próximo após o atual, volta ao início, null se vazio) em `src/shared/conflict.ts` ou `src/renderer/changesTree.ts`, com testes
- [x] 1.4 Função pura `nextPendingBlock(ids, choices, currentId)` para o "Próximo pendente", com testes

## 2. Seção Conflitos no painel de alterações

- [x] 2.1 `ChangesPanel.tsx`: tirar `conflicted` de `isUnstaged`; criar lista `conflicts` ordenada por caminho (`sortedConflicts`, ver design §2)
- [x] 2.2 Nova `FileSection` "Conflitos" acima de "não staged", só com N > 0, variante de alerta; reabrir automaticamente quando a contagem passa de 0 para > 0
- [x] 2.3 Linha de conflito: ícone `alert`, caminho, `CONFLICT_KIND_LABEL` em texto secundário, botões **Resolver** e **Marcar resolvido** (lista plana, também no modo Tree)
- [x] 2.4 Garantir que "Stage All Changes" e "Descartar tudo" de "não staged" não incluam conflitados
- [x] 2.5 Estilos da seção em `styles.css` com os tokens de alerta existentes

## 3. Faixa da operação

- [x] 3.1 Extrair a faixa `.merging` de `RepoView.tsx` para `src/renderer/OperationBanner.tsx` com props `operation`, `conflicts`, `busy`, `onOpen`, `onContinue`, `onSkip`, `onAbort`
- [x] 3.2 Estado com conflitos: contagem, até 3 basenames clicáveis (tooltip com caminho) e "+N"; botões **Resolver conflitos** (primário), **Continuar** desabilitado com tooltip, **Abortar**, **Pular passo** fora do merge
- [x] 3.3 Estado sem conflitos: "Nenhum conflito pendente. Clique em Continuar para concluir." com **Continuar** primário
- [x] 3.4 Estilos (botões, truncamento com reticências, responsivo em janelas estreitas)

## 4. Navegação e avanço no editor

- [x] 4.1 `RepoView.tsx`: calcular a lista de conflitos e passar ao `ConflictView` `position`, `total`, `onPrev`, `onNext` e `hasNext`
- [x] 4.2 `resolveOpenConflict`: após sucesso, recarregar o status, usar `nextConflict` para abrir o próximo; sem próximo, fechar e definir `s.notice` "Todos os conflitos resolvidos. Clique em Continuar para concluir."
- [x] 4.3 `ConflictView.tsx`: "Arquivo X de N" com anterior/próximo na `diff-bar`; botão salvar com texto "Salvar e ir para o próximo" quando `hasNext`
- [x] 4.4 `ConflictView.tsx`: contador "X de Y blocos resolvidos" e botão **Próximo pendente** (`scrollIntoView` no bloco), desabilitado sem pendentes
- [x] 4.5 `ConflictView.tsx`: linha de passos recolhível, usando os nomes de `sides` quando houver; preferência em `localStorage` com `try/catch`

## 5. Marcar resolvido com confirmação

- [x] 5.1 Ação `markResolved(file)` no renderer: chama `getConflict`; se `editable` e houver marcadores, conta os blocos com `parseConflicts` e pede `dialogs.confirm`; senão faz `stage` direto
- [x] 5.2 Usar `markResolved` no botão da seção Conflitos e no item do menu de contexto do arquivo conflitado

## 6. Aviso no diff de commit

- [x] 6.1 `RepoView.tsx`: quando `openDiff.commitHash` existe, há operação e o caminho está entre os conflitos, passar `conflictHint` ao `DiffView`
- [x] 6.2 `DiffView.tsx`: faixa com o texto do aviso e botão **Abrir editor de conflitos**, que abre o alvo de working tree em conflito

## 7. Verificação

- [x] 7.1 Atualizar `e2e/conflicts.mjs` e `e2e/changes-panel.mjs`: seção Conflitos com contagem e tipo, conflitado fora de "não staged", faixa com nomes e Continuar desabilitado
- [x] 7.2 E2E: resolver 2 arquivos em sequência confere o avanço automático, o aviso final e a faixa no estado "nenhum conflito pendente"
- [x] 7.3 E2E: abrir pelo commit um arquivo em conflito mostra a faixa e o botão leva ao editor
- [x] 7.4 E2E: "Marcar resolvido" com marcadores pede confirmação; cancelar mantém o arquivo em Conflitos
- [x] 7.5 Rodar `npm test`, `npm run typecheck` e o build; conferir manualmente um merge real com conflitos
