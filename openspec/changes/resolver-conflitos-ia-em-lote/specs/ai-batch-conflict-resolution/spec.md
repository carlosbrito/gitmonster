## ADDED Requirements

### Requirement: Ação "Resolver todos com IA"
Enquanto houver merge, rebase, cherry-pick ou revert em andamento com arquivos em conflito, o sistema SHALL oferecer a ação **Resolver todos com IA** na faixa da operação (ao lado de **Resolver conflitos**) e no cabeçalho da seção **Conflitos (N)**. A ação MUST ficar desabilitada, com o motivo na dica, quando a IA estiver desligada, sem chave configurada ou com outro pedido de IA em andamento. Sem arquivos em conflito, a ação MUST NOT aparecer.

#### Scenario: Merge com conflitos e IA configurada
- **WHEN** há um merge em andamento com 12 arquivos em conflito e a IA está ligada e configurada
- **THEN** a faixa e o cabeçalho da seção Conflitos mostram **Resolver todos com IA** habilitado

#### Scenario: IA desligada
- **WHEN** há arquivos em conflito e a IA está desligada nas Configurações
- **THEN** **Resolver todos com IA** aparece desabilitado com a dica "A IA está desligada. Ative em Configurações > IA."

#### Scenario: Nenhum conflito pendente
- **WHEN** a operação continua em andamento mas não resta arquivo em conflito
- **THEN** **Resolver todos com IA** não aparece

### Requirement: Confirmação com arquivos elegíveis e ignorados
Antes de enviar qualquer conteúdo, o sistema SHALL mostrar uma confirmação com a quantidade de arquivos que serão enviados ao provedor de IA e a lista dos que ficarão de fora com o motivo (binário, removido por um dos lados, grande demais para o editor ou sem marcadores). O consentimento de envio de código ao provedor MUST continuar sendo exigido como nos demais recursos de IA. Se nenhum arquivo for elegível, o sistema SHALL informar isso e MUST NOT chamar a IA.

#### Scenario: Parte dos arquivos é elegível
- **WHEN** há 10 arquivos em conflito, 2 deles binários, e o usuário clica em **Resolver todos com IA**
- **THEN** a confirmação diz que 8 arquivos serão enviados ao provedor e lista os 2 binários como "ficam para resolução manual"

#### Scenario: Nenhum arquivo elegível
- **WHEN** todos os arquivos em conflito são binários
- **THEN** o sistema avisa que nenhum arquivo pode ser resolvido com IA e nenhum pedido é feito

#### Scenario: Usuário desiste
- **WHEN** o usuário clica em **Cancelar** na confirmação
- **THEN** nenhum pedido é feito e nenhum arquivo é alterado

### Requirement: Processamento em lote com progresso e cancelamento
Após a confirmação, o sistema SHALL resolver os arquivos elegíveis com até 3 pedidos simultâneos, um pedido por arquivo, mostrando o progresso ("Resolvendo 7 de 23") e o arquivo atual, com o botão **Cancelar**. Cancelar MUST interromper os pedidos pendentes e em andamento; arquivos já aplicados MUST continuar aplicados e aparecer no resumo. A falha de um arquivo MUST NOT interromper os demais.

#### Scenario: Progresso visível
- **WHEN** o lote está processando 23 arquivos e 7 já terminaram
- **THEN** o diálogo mostra "Resolvendo 7 de 23" e o nome de um arquivo em andamento

#### Scenario: Cancelar no meio
- **WHEN** 5 de 20 arquivos foram aplicados e o usuário clica em **Cancelar**
- **THEN** nenhum novo pedido é iniciado, os pedidos em andamento são abortados, os 5 arquivos continuam resolvidos e o resumo lista os 15 restantes como "não processados"

#### Scenario: Falha em um arquivo
- **WHEN** o provedor devolve uma resposta inválida para `b.ts` e respostas válidas para os outros arquivos
- **THEN** `b.ts` continua em conflito sem alteração, aparece como "com falha" com o motivo, e os outros arquivos seguem normalmente

### Requirement: Aplicação automática por limiar de confiança
Para cada arquivo resolvido pela IA, se a menor confiança entre os blocos for maior ou igual ao limiar configurado, o sistema SHALL gravar o resultado no arquivo (sem marcadores, com as quebras de linha do arquivo) e colocá-lo no stage, tirando-o da seção Conflitos. Se algum bloco ficar abaixo do limiar, o sistema MUST NOT gravar nada nesse arquivo e SHALL guardar a proposta como pendente de revisão. Se o conteúdo do arquivo no disco mudou desde que foi lido para a IA, o arquivo MUST ser tratado como pendente de revisão, sem gravar.

#### Scenario: Confiança alta em todos os blocos
- **WHEN** o limiar é 70% e a IA devolve 3 blocos para `a.ts` com confianças 0,9, 0,85 e 0,8
- **THEN** `a.ts` é gravado com as resoluções, vai para o stage e sai da seção Conflitos

#### Scenario: Um bloco abaixo do limiar
- **WHEN** o limiar é 70% e a IA devolve para `c.ts` confianças 0,95 e 0,5
- **THEN** `c.ts` não é alterado, continua em Conflitos com o selo "IA: revisar"

#### Scenario: Arquivo editado durante o lote
- **WHEN** o usuário salva `d.ts` no editor externo enquanto a IA o resolvia
- **THEN** a resolução da IA não é gravada e `d.ts` fica como "para revisar"

### Requirement: Limiar de confiança configurável
**Configurações > IA** SHALL oferecer o limiar de confiança para aplicação automática de conflitos, de 50% a 100%, com padrão 70%. Com 100%, o lote MUST NOT aplicar nenhum arquivo sozinho e SHALL deixar todas as resoluções como propostas pendentes. Configurações salvas antes desta funcionalidade MUST continuar válidas, assumindo o padrão.

#### Scenario: Limiar 100%
- **WHEN** o limiar está em 100% e o lote termina com sucesso em 6 arquivos
- **THEN** nenhum arquivo é gravado e os 6 ficam em Conflitos com o selo "IA: revisar"

#### Scenario: Configuração antiga
- **WHEN** o app abre com configurações de IA salvas sem o campo de limiar
- **THEN** o limiar vale 70% e as demais configurações continuam iguais

### Requirement: Revisão de propostas pendentes no editor
Ao abrir o editor de um arquivo com proposta pendente, o editor SHALL vir com a proposta da IA preenchida em cada bloco, com a explicação e a confiança, e com **Desfazer IA** disponível, igual ao resultado de **Resolver com IA** por arquivo. Nada MUST ser gravado até o usuário salvar. Se a quantidade de blocos do arquivo não bater com a proposta, a proposta MUST ser descartada e o editor abrir normalmente. A proposta SHALL ser descartada quando o arquivo deixar de estar em conflito ou quando a operação terminar ou for abortada.

#### Scenario: Abrir arquivo para revisar
- **WHEN** o usuário clica em `c.ts` marcado "IA: revisar"
- **THEN** o editor abre com as propostas da IA nos blocos, a nota "✨ IA · confiança 50%" no bloco duvidoso e o contador mostrando todos os blocos com escolha

#### Scenario: Proposta desatualizada
- **WHEN** o usuário editou `c.ts` por fora e o arquivo agora tem 4 blocos, mas a proposta tem 2
- **THEN** o editor abre sem a proposta e o selo "IA: revisar" some

#### Scenario: Operação abortada
- **WHEN** o usuário aborta o merge com propostas pendentes
- **THEN** as propostas e os selos "IA: revisar" são descartados

### Requirement: Resumo final do lote
Ao terminar ou ser cancelado, o lote SHALL mostrar um resumo agrupando os arquivos em **Resolvidos pela IA**, **Para revisar**, **Com falha** (com o motivo), **Ignorados** (com o motivo) e, se cancelado, **Não processados**. Cada arquivo SHALL ser clicável e abrir o editor (conflito) ou o diff (resolvido). Quando não restar arquivo em conflito, o resumo SHALL lembrar que é preciso clicar em **Continuar** para concluir a operação.

#### Scenario: Lote misto
- **WHEN** o lote termina com 15 aplicados, 3 para revisar, 1 com falha e 2 ignorados
- **THEN** o resumo mostra os quatro grupos com as contagens e cada arquivo clicável

#### Scenario: Tudo resolvido
- **WHEN** todos os arquivos em conflito foram aplicados pela IA
- **THEN** o resumo diz "Todos os conflitos resolvidos pela IA. Revise as alterações e clique em Continuar para concluir."

### Requirement: Marca dos arquivos aplicados pela IA
Enquanto a operação estiver em andamento, os arquivos aplicados pelo lote SHALL exibir a marca "✨ IA" na lista de arquivos staged, com a dica "Resolvido automaticamente pela IA; confira antes de continuar". A marca SHALL sumir quando a operação for concluída, abortada ou o arquivo voltar a ficar em conflito.

#### Scenario: Arquivo aplicado
- **WHEN** a IA aplicou `a.ts`
- **THEN** `a.ts` aparece em staged com a marca "✨ IA"

#### Scenario: Operação concluída
- **WHEN** o usuário clica em **Continuar** e o merge é concluído
- **THEN** nenhuma marca "✨ IA" continua visível

### Requirement: Desfazer resoluções da IA
O resumo SHALL oferecer **Desfazer resoluções da IA**, que devolve ao estado de conflito (marcadores no arquivo e estágios de conflito no índice, como antes do lote) cada arquivo aplicado pelo lote. Arquivos alterados depois da aplicação MUST NOT ser revertidos e SHALL ser informados. O desfazer MUST ficar disponível enquanto a operação estiver em andamento, também pela ação **Desfazer resoluções da IA** na faixa da operação.

#### Scenario: Desfazer tudo
- **WHEN** a IA aplicou 15 arquivos e o usuário clica em **Desfazer resoluções da IA**
- **THEN** os 15 arquivos voltam para a seção Conflitos com os mesmos marcadores e a faixa volta a bloquear **Continuar**

#### Scenario: Arquivo editado depois
- **WHEN** o usuário editou `a.ts` após a IA aplicá-lo e depois pede para desfazer
- **THEN** `a.ts` não é revertido e o sistema informa "a.ts foi alterado depois da IA e não foi revertido"
