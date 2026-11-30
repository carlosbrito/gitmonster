# Brief comum: landing pages do GitMonster

Cada arquivo `NN-<skill>.html` nesta pasta é uma versão da landing page do GitMonster feita seguindo uma skill
da lista https://skillselion.com/design/landing-pages. Todas usam os mesmos fatos abaixo.

## Produto (só fatos reais, não inventar)

- **GitMonster**: cliente Git desktop local para **Windows x64**, com grafo de commits. Electron + React + TypeScript.
- Gratuito. Versão atual **0.1.6**.
- Download: https://github.com/carlosbrito/gitmonster-releases/releases/latest (`GitMonster-Setup-<versão>.exe`, instalador NSIS).
  Instalador não assinado: na 1ª instalação o Windows mostra "O Windows protegeu o computador" → Mais informações → Executar assim mesmo.
- Requisito: Git no `PATH` (usa o `git` do sistema; credenciais ficam com o Git Credential Manager).
- Logo: `assets/logo.png` (folha de marca 2560×1720 com várias versões do logo; as páginas recortam a parte desejada por CSS). Referenciar com caminho relativo.

### Recursos
- **Grafo** em 3 colunas: BRANCH/TAG (etiquetas ligadas ao nó; computador = local, nuvem = remota), GRAPH (pistas coloridas, merges, anel no HEAD), COMMIT MESSAGE (barra colorida, assunto, autor, data relativa, avatar). Linha `// WIP`. Canvas virtualizado, paginação automática. Algoritmo de pistas processa **50 mil commits em ~40 ms**.
- **Arrastar uma branch sobre outra** → escolher merge ou rebase. Duplo clique na etiqueta = checkout.
- **Working tree**: stage/unstage por arquivo e **por hunk**, descartar, commit, amend.
- **Diff** unificado ou lado a lado, com destaque de sintaxe.
- **Editor de conflitos**: por bloco escolhe nosso, deles, ambos ou edita à mão; seção própria de conflitos com contagem.
- **Desfazer/Refazer** a última operação (commit, amend, merge, pull, cherry-pick, revert, reset, checkout) pelo reflog.
- **Rebase interativo** (reordenar, squash, fixup, drop). Cherry-pick, revert, reset, stash, tags, remotos agrupados.
- Fetch `--prune`, pull com modo (ff-only, merge, rebase), push, force push `--force-with-lease`.
- **Histórico do arquivo** (segue renomeações) e **blame**. Busca Ctrl+F (mensagem, autor, hash, arquivo, conteúdo).
- **Abas**: vários repositórios, sessão restaurada ao reabrir. Clonar por URL, `git init`.
- **Monitor**: mostra os comandos `git` que o app executa, prontos para colar no terminal. Credenciais em URL ocultadas.
- **GitHub**: token pessoal (criptografado), listar/criar/checkout de Pull Requests.
- **IA com a sua própria chave** (Anthropic, OpenAI, Gemini, Ollama/compatível OpenAI): mensagem de commit, explicar alterações, mensagem de stash, título/descrição de PR, resolução de conflitos por bloco com confiança. Desligada por padrão, sem telemetria, consentimento antes do 1º envio, a resposta nunca é aplicada sozinha.
- **Atualização**: verifica ao abrir e a cada 6 h, só avisa; baixa quando você pede.

### Segurança (bom material de prova/confiança)
- Git via CLI com `execFile`, sem shell. Argumentos IPC validados (zod). Ref começando com `-` nunca vira opção (`--end-of-options`).
- Renderer não escolhe diretório e não envia patches. `contextIsolation`, `sandbox`, CSP restritiva.
- Tokens e chaves só criptografados (DPAPI), nunca chegam à interface.

## Regras para todas as versões

- **Idioma**: português do Brasil, com acentuação correta.
- **Arquivo único** `.html` autocontido (CSS/JS inline). CDN só se a skill pedir (ex.: Tailwind CDN), com versão exata. Fontes via Google Fonts.
- Funciona a partir de `file://` (sem build). Responsivo (375 / 768 / 1280 px), sem rolagem horizontal.
- **Sem dados inventados**: nada de números de usuários, downloads, estrelas, empresas clientes. Se a skill exigir depoimentos/
  logos/métricas sociais, use blocos claramente marcados como `Exemplo — substituir por depoimento real` (visualmente discretos) ou
  troque por prova verificável (os fatos técnicos acima, ex.: "50 mil commits em ~40 ms").
- **Preço**: o app é gratuito. Se a skill pedir seção de preço, mostre um plano "Gratuito" honesto (sem planos pagos falsos).
- Visual do app: ilustrar o grafo de commits com SVG/CSS desenhado à mão (pistas coloridas, nós, etiquetas), não imagens externas.
- CTA principal aponta para o link de download.
- No topo de cada arquivo, um comentário HTML: `<!-- Versão baseada na skill: <nome> (<url>) — regras aplicadas: ... -->`.
- `prefers-reduced-motion` respeitado onde houver animação.
