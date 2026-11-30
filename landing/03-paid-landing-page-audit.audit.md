# Auditoria: 03-paid-landing-page-audit.html

Skill: paid-landing-page-audit (https://skillselion.com/skills/mbfinotti/advertising-skills/paid-landing-page-audit)
Contexto assumido: anúncio de busca (Google Ads), keyword "cliente git windows grafo", título do anúncio "Cliente Git para Windows com Grafo — Grátis", público pt-BR.
Conversão: clique em "Baixar grátis para Windows" (download real ocorre no GitHub Releases).

Rótulos: **[opinião]** julgamento de design sem evidência; **[observação]** fato verificável na página; **[fato causal]** relação causa-efeito demonstrada por dados (nenhum disponível aqui).

## Antes de mexer na página: causas upstream a verificar

Se a página converter mal, verifique primeiro, nesta ordem:

1. **Tracking**: o evento `paid_download_click` chega ao Ads/GA4? Hoje só vai para `window.dataLayer`; sem GTM ligado, a conversão é zero por definição. Conferir também se o `gclid` sobrevive ao clique (a página captura UTM/gclid).
2. **Criativo**: o título do anúncio é mesmo o que a headline repete? Se o anúncio rodar com outro texto (ex.: sem "Grátis"), o match verbal cai.
3. **Público/termos**: termos de pesquisa reais podem incluir macOS/Linux ("git gui mac") ou "github desktop". Negativar `mac`, `linux`, `ubuntu`. Esse tráfego não tem como converter numa página só para Windows.
4. **Destino**: o GitHub Releases é página de terceiro; problemas de carregamento ou confusão de assets aparecem como "página não converte", mas não são da página.

## Veredito

**Aprovada para tráfego pago de busca.** Os 4 eixos de match estão cobertos; navegação mínima e uma única ação. Sem dados: nenhum achado abaixo é [fato causal], e nenhum lift é prometido.

## Match (4 eixos)

| Eixo | Status | Evidência |
|------|--------|-----------|
| Verbal | ok [observação] | `<h1>` e `<title>` = "Cliente Git para Windows com Grafo — Grátis"; repetido no H2 final. |
| Visual | ok com ressalva [opinião] | Paleta azul/verde/branco e o "caminho" verde `gitmonster › download › windows` ecoam um anúncio de busca. Anúncio de busca não tem imagem, então o match visual é fraco por natureza. |
| Oferta | ok [observação] | "Grátis" e "Windows x64" em chips, no botão e na tabela de requisitos. |
| Geo | ok [observação] | `lang="pt-BR"`, copy em pt-BR. Não afirma que a interface do app é em português (não verificado). |

## Fixes restantes (ranqueados por eficiência = impacto esperado / esforço)

| # | Fix | Rótulo | Esforço |
|---|-----|--------|---------|
| 1 | Ligar o `dataLayer` ao GTM e importar `paid_download_click` como conversão no Ads. Sem isso a campanha otimiza no escuro. | [observação] | Baixo |
| 2 | CTA direto para o arquivo `.exe` (em vez da página de releases), cortando um passo fora do nosso controle. | [opinião] | Baixo |
| 3 | Inserir a keyword dinamicamente (`utm_term` → subtítulo) só se houver vários grupos de anúncio com termos diferentes. | [opinião] | Baixo |
| 4 | Link "Não tem Git? git-scm.com" no texto sob o CTA, para quem não cumpre o requisito. Aumenta saídas, mas evita instalação frustrada. | [opinião] | Baixo |
| 5 | Assinar o instalador para remover o aviso do SmartScreen. | [opinião] | Alto |
| 6 | Comprimir `assets/logo.png` (~265 KB para um ícone de 30 px). | [observação] | Baixo |
| 7 | Variante da página para tráfego "git gui" genérico, se os termos de pesquisa mostrarem que "grafo" não é a intenção principal. | [opinião] | Médio |

## Descartado (e por quê)

- **Depoimentos, logos de clientes, contagem de downloads/estrelas**: restrição do brief, nada inventado. Prova usada é técnica (50 mil commits em ~40 ms, execFile, sandbox, DPAPI).
- **Menu de navegação / links para docs, GitHub, blog**: vazamento de clique em tráfego pago.
- **Formulário de e-mail antes do download**: atrito sem benefício para um app gratuito.
- **Seção de preço com planos**: só existe o gratuito; os chips e os requisitos já dizem isso.
- **Screenshot real em vez de SVG**: o brief pede ilustração desenhada à mão; ficaria como teste futuro.
- **Pop-up de saída / contador de urgência**: falso para um produto gratuito sem limite.

## O que não pôde ser verificado

- CTR do anúncio, CPC, taxa de conversão, Quality Score / experiência na página de destino: **sem dados de campanha**.
- Texto real do anúncio e relatório de termos de pesquisa.
- Velocidade da página em 4G real (arquivo leve, mas sem medição de campo).
- Taxa de conclusão do download e da instalação após o SmartScreen.
