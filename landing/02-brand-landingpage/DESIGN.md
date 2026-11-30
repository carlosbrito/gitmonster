# GitMonster: design system da landing (skill brand-landingpage)

Fonte da skill: https://skillselion.com/skills/wshobson/agents/brand-landingpage

O fluxo da skill é: entrevista de marca, depois parâmetros de design system, depois página desktop + mobile.
Não usamos o Stitch SDK; a entrevista foi respondida a partir do `BRIEF.md` e do `assets/logo.png`, e a página
foi escrita à mão em `../02-brand-landingpage.html`.

## 1. Entrevista de marca (respostas)

| Pergunta | Resposta |
|---|---|
| Produto | GitMonster: cliente Git desktop gratuito para Windows x64, com grafo de commits. Versão 0.1.6. |
| Problema que resolve | Ver e operar o histórico Git sem decorar comandos e sem medo de estragar o repositório. |
| Público | Devs no Windows que querem uma GUI Git rápida e segura: usam o terminal, mas querem enxergar branches, merges e conflitos. |
| Objetivo da página (propósito único) | Baixar o instalador. Nenhum outro objetivo compete com ele: sem menu de navegação, sem newsletter. |
| CTA | "Baixar grátis para Windows", apontando para o release mais recente no GitHub. |
| 3 adjetivos | **Afiado** (rápido, preciso: 50 mil commits em ~40 ms), **confiável** (sem shell, desfazer pelo reflog, chaves criptografadas), **brincalhão** (o monstro, as garras, "Liberte seus commits"). |
| Personalidade em uma frase | Um monstro bem treinado: forte e rápido, mas só arranha onde você manda. |
| Tom de voz | Direto, técnico sem jargão gratuito, com uma piada curta por seção no máximo. Fala de resultado ("veja", "desfaça", "resolva"), não de recurso. |
| Modo | Escuro (o logo nasce em fundo quase preto). |
| Referências visuais do logo | Garras inclinadas que viram pistas de grafo com nós; tipografia condensada, pesada e itálica; slogan em mono espaçado; cartões com cantos bem arredondados. |
| O que evitar | Gradientes arco-íris, ilustrações 3D, depoimentos ou números de usuários inventados. |

## 2. Parâmetros de design system → tokens

### Cor (ver `color-tokens.json`)

| Elemento do logo | Token | Valor | Uso |
|---|---|---|---|
| Fundo do cartão principal | `ink-0` | `#050505` | Texto sobre o botão limão, painéis profundos |
| Fundo da folha | `ink-1` / `bg` | `#0B0B0B` | Fundo da página |
| Cartão escuro | `ink-2` / `surface` | `#141414` | Cartões |
| Contorno dos cartões | `line` / `border` | `#2A2A2A` | Bordas de 1 px |
| Garras, nós, "GIT" | `lime` / `action` | `#80FF2F` | CTA, foco, destaque de palavra, pista 1 do grafo |
| "GIT" no cartão claro | `lime-deep` | `#2F8C0A` | Reserva para superfícies claras |
| "MONSTER", cartão claro | `paper` / `text` | `#F4F5F0` | Texto principal |
| Slogan | `muted` | `#9C9C96` | Texto secundário |

Pistas extras do grafo (`lane.2..4`: ciano, magenta, âmbar) existem só dentro da ilustração do grafo, para lembrar
as pistas coloridas do app. Não são usadas em UI.

Contraste verificado: `paper` sobre `bg` ~18:1; `muted` sobre `bg` ~7:1; `ink-0` sobre `lime` ~17:1.

### Tipografia

| Papel | Fonte | Parâmetros | Por quê |
|---|---|---|---|
| Display (títulos) | Archivo (Google Fonts) | `wdth 62`, peso 900, itálico, caixa alta, `letter-spacing -0.01em` | Reproduz o "GIT MONSTER" condensado e inclinado do logo |
| Texto | Archivo | `wdth 100`, pesos 400/600 | Mesma família, leitura confortável |
| Mono (rótulos, comandos) | JetBrains Mono | 500, caixa alta, `letter-spacing 0.3em` em rótulos | Ecoa o slogan "UNLEASH YOUR COMMITS" |

Escala (fluida com `clamp`): display 2.9–5.2 rem, h2 2.2–4 rem, h3 1.35 rem, corpo 1.0625 rem, rótulo 0.75 rem.

### Forma (roundness)

| Token | Valor | Origem |
|---|---|---|
| `--r-card` | 28px | Cartões do logo têm cantos grandes (~8% da altura) |
| `--r-btn` | 16px | Ícone do app (quadrado limão arredondado) |
| `--r-chip` | 999px | Etiquetas de branch |

### Movimento

Uma única assinatura: três "arranhões" diagonais que se desenham no hero (garras do logo). Desligado com
`prefers-reduced-motion: reduce`. Hover de botão apenas clareia a cor e sobe 2 px.

### Layout

- Desktop (≥1024 px): hero em 2 colunas (texto | grafo), largura máxima 1200 px.
- Tablet (768 px): grafo vai para baixo do texto; grades de 3 viram 2.
- Mobile (375 px): uma coluna, CTA de largura total, alvos ≥48 px, sem rolagem horizontal (o grafo escala por `viewBox`).

## 3. Estrutura da página (propósito único: baixar)

1. Hero: marca + promessa de resultado + CTA + nota de requisitos.
2. Três resultados (afiado / confiável / brincalhão traduzidos em ganhos para o usuário).
3. Vitrine do grafo com legenda das 3 colunas.
4. "Não arranha o que não deve": prova de segurança verificável.
5. Instalação em 3 passos (inclui o aviso honesto do SmartScreen).
6. CTA final repetindo a mesma ação.
