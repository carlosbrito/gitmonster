# conflict-visibility Specification

## Purpose
TBD - created by archiving change conflitos-visiveis. Update Purpose after archive.
## Requirements
### Requirement: Seção própria para arquivos em conflito
O painel de alterações SHALL exibir, acima de "Arquivos não staged", uma seção "Conflitos (N)" em cor de alerta sempre que houver arquivos em conflito, listando cada arquivo com o caminho, o tipo do conflito por extenso e as ações **Resolver** e **Marcar resolvido**. Arquivos em conflito MUST NOT aparecer em "Arquivos não staged" nem ser incluídos por "Stage All Changes" dessa seção.

#### Scenario: Merge com conflitos em meio a muitos arquivos
- **WHEN** um merge para com 2 arquivos em conflito e 13 000 arquivos staged
- **THEN** a seção "Conflitos (2)" aparece no topo do painel, antes das listas "não staged" e "staged", com os dois arquivos e seus tipos

#### Scenario: Tipo do conflito por extenso
- **WHEN** um arquivo foi modificado no nosso lado e removido no deles
- **THEN** a linha mostra o texto "modificado por nós e removido por eles"

#### Scenario: Resolver abre o editor
- **WHEN** o usuário clica em **Resolver** (ou no nome do arquivo) na seção Conflitos
- **THEN** o editor de conflitos abre para aquele arquivo

#### Scenario: Sem conflitos
- **WHEN** não há arquivos em conflito
- **THEN** a seção Conflitos não é exibida

#### Scenario: Stage All Changes não marca conflitos
- **WHEN** há conflitos e o usuário clica em "Stage All Changes" de "Arquivos não staged"
- **THEN** só os arquivos não staged comuns vão para o stage e os conflitados continuam na seção Conflitos

#### Scenario: Seção recolhida reabre com conflito novo
- **WHEN** o usuário recolheu a seção Conflitos, a contagem chegou a 0 e uma nova operação gera conflitos
- **THEN** a seção aparece expandida

### Requirement: Faixa da operação mostra os conflitos pendentes
Enquanto houver merge, rebase, cherry-pick ou revert em andamento com arquivos em conflito, a faixa da operação SHALL mostrar a quantidade de arquivos em conflito e até 3 nomes de arquivo clicáveis (com "+N" para o restante), além dos botões **Resolver conflitos**, **Continuar** e **Abortar** (e **Pular passo** fora do merge). **Continuar** MUST ficar desabilitado com a explicação "Resolva os N conflitos antes de continuar".

#### Scenario: Contagem e nomes
- **WHEN** um merge está em andamento com 5 arquivos em conflito
- **THEN** a faixa diz "Merge em andamento. 5 arquivos em conflito:", mostra os 3 primeiros nomes e "+2"

#### Scenario: Clicar num nome
- **WHEN** o usuário clica no nome de um arquivo na faixa
- **THEN** o editor de conflitos abre para aquele arquivo

#### Scenario: Resolver conflitos
- **WHEN** o usuário clica em **Resolver conflitos**
- **THEN** o editor abre no primeiro arquivo em conflito, na ordem da seção Conflitos

#### Scenario: Continuar bloqueado
- **WHEN** ainda há conflitos e o usuário passa o mouse em **Continuar**
- **THEN** o botão está desabilitado e o tooltip diz "Resolva os N conflitos antes de continuar"

### Requirement: Estado "nenhum conflito pendente"
Quando a operação continuar em andamento mas não restar arquivo em conflito, a faixa SHALL dizer que não há conflito pendente e destacar **Continuar** como ação principal, sem pedir para resolver conflitos.

#### Scenario: Todos os conflitos marcados como resolvidos
- **WHEN** há merge em andamento e nenhum arquivo em conflito
- **THEN** a faixa diz "Merge em andamento. Nenhum conflito pendente. Clique em Continuar para concluir." e **Continuar** é o botão principal habilitado

#### Scenario: Rebase sem conflitos pendentes
- **WHEN** um rebase está parado sem arquivos em conflito
- **THEN** a faixa mostra **Continuar** em destaque, além de **Pular passo** e **Abortar**

### Requirement: Aviso ao abrir pelo commit um arquivo em conflito
Quando, durante uma operação, o usuário abrir o diff de um commit para um arquivo que está em conflito na árvore de trabalho, o diff somente leitura SHALL exibir uma faixa informando que aquele é o diff do commit e oferecer o botão **Abrir editor de conflitos**.

#### Scenario: Arquivo do commit em conflito
- **WHEN** há merge em andamento com `.claude/commands/TonyStark.md` em conflito e o usuário clica nesse arquivo nos detalhes de um commit do grafo
- **THEN** o diff do commit mostra a faixa "Este arquivo está em conflito no merge em andamento. Você está vendo o diff do commit, não o conflito." e o botão **Abrir editor de conflitos**, que abre o editor para o arquivo

#### Scenario: Arquivo do commit sem conflito
- **WHEN** o usuário abre pelo commit um arquivo que não está em conflito
- **THEN** o diff é exibido sem a faixa

