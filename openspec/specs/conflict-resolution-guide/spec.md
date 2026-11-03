# conflict-resolution-guide Specification

## Purpose
TBD - created by archiving change conflitos-visiveis. Update Purpose after archive.
## Requirements
### Requirement: Passos de resolução no editor
O editor de conflitos SHALL exibir uma linha com os passos para resolver: escolher um lado, ambos ou editar à mão em cada bloco; **Salvar resolução** grava e marca o arquivo como resolvido; com todos os arquivos resolvidos, **Continuar** na faixa da operação. Quando os nomes das branches forem conhecidos, os passos SHALL usá-los. A linha SHALL poder ser recolhida, e a preferência MUST sobreviver à reabertura do editor quando o armazenamento local estiver disponível.

#### Scenario: Primeiro conflito aberto
- **WHEN** o usuário abre o editor de um arquivo em conflito do merge de `feature` em `main`
- **THEN** a linha de passos aparece com "Usar main", "Usar feature", "Ambos" e "Editar à mão" e explica o Salvar e o Continuar

#### Scenario: Passos recolhidos
- **WHEN** o usuário recolhe a linha de passos e abre outro arquivo em conflito
- **THEN** a linha continua recolhida

### Requirement: Progresso e navegação entre blocos
O editor SHALL mostrar quantos blocos do arquivo já têm escolha ("3 de 7 blocos resolvidos") e oferecer **Próximo pendente**, que rola até o próximo bloco sem escolha. **Próximo pendente** MUST ficar desabilitado quando não houver bloco pendente.

#### Scenario: Ir para o próximo bloco pendente
- **WHEN** o arquivo tem 7 blocos, 3 já escolhidos, e o usuário clica em **Próximo pendente**
- **THEN** a tela rola até o primeiro bloco sem escolha após a posição atual (voltando ao início se necessário)

#### Scenario: Todos os blocos escolhidos
- **WHEN** todos os blocos têm escolha
- **THEN** o contador mostra "7 de 7 blocos resolvidos" e **Próximo pendente** fica desabilitado

### Requirement: Navegação entre arquivos em conflito
O editor SHALL mostrar a posição do arquivo atual entre os arquivos em conflito ("Arquivo 2 de 5") com botões anterior e próximo, na mesma ordem da seção Conflitos.

#### Scenario: Próximo arquivo
- **WHEN** o editor mostra o arquivo 2 de 5 e o usuário clica em próximo
- **THEN** o editor abre o arquivo 3 de 5

#### Scenario: Único arquivo
- **WHEN** há só um arquivo em conflito
- **THEN** os botões anterior e próximo ficam desabilitados

### Requirement: Avanço automático após resolver
Depois de salvar a resolução (ou resolver o arquivo inteiro com um lado), o sistema SHALL abrir o próximo arquivo ainda em conflito, de acordo com o status recarregado. Se não restar nenhum, o editor SHALL fechar e o sistema SHALL avisar "Todos os conflitos resolvidos. Clique em Continuar para concluir." O botão de salvar SHALL dizer "Salvar e ir para o próximo" quando houver outro arquivo em conflito.

#### Scenario: Ainda há conflitos
- **WHEN** há 3 arquivos em conflito e o usuário salva a resolução do primeiro
- **THEN** o editor abre o segundo arquivo em conflito

#### Scenario: Último arquivo resolvido
- **WHEN** o usuário salva a resolução do último arquivo em conflito
- **THEN** o editor fecha, aparece o aviso "Todos os conflitos resolvidos. Clique em Continuar para concluir." e a faixa passa ao estado "nenhum conflito pendente"

#### Scenario: Resolver o último da lista com outros pendentes antes
- **WHEN** o usuário resolve o arquivo 5 de 5 e o arquivo 2 ainda está em conflito
- **THEN** o editor abre o arquivo 2

### Requirement: Confirmação ao marcar resolvido com marcadores restantes
Ao usar **Marcar resolvido** num arquivo de texto que ainda contém marcadores de conflito, o sistema SHALL pedir confirmação informando quantos blocos restam antes de colocar o arquivo no stage. Arquivos sem marcadores, binários ou removidos MUST ser marcados sem confirmação.

#### Scenario: Arquivo com marcadores
- **WHEN** `a.ts` ainda tem 2 blocos `<<<<<<<` e o usuário clica em **Marcar resolvido**
- **THEN** aparece a confirmação "a.ts ainda tem 2 blocos de conflito. Marcar como resolvido mesmo assim?" e o arquivo só vai para o stage se o usuário confirmar

#### Scenario: Arquivo já editado à mão
- **WHEN** o usuário removeu os marcadores no editor externo e clica em **Marcar resolvido**
- **THEN** o arquivo vai para o stage sem confirmação e sai da seção Conflitos

