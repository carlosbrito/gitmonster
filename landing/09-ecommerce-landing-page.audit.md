# Auditoria: 09-ecommerce-landing-page.html

Skill: ecommerce-landing-page (https://skillselion.com/skills/nexscope-ai/ecommerce-skills/ecommerce-landing-page)
Enquadramento: o GitMonster tratado como produto de vitrine (página de produto / PDP). "Compra" = clique em "Baixar para Windows"; "preço" = Grátis.
Legenda: ⚠️ = estimativa feita com dados incompletos (não há tráfego, funil nem benchmark próprio).

## Resumo

| Dimensão | Nota | Comentário |
|----------|------|------------|
| Posicionamento de CTA | Forte | Botão na buy box, à direita da galeria no desktop; no mobile a buy box sobe para antes da galeria e há barra fixa "Grátis + Baixar". |
| Acima da dobra | Forte | Nome, preço "Grátis", plataforma, botão e 4 garantias visíveis em 1280 px; em 375 px nome + preço + botão cabem na 1ª tela. ⚠️ não testado em aparelhos com fonte do sistema ampliada. |
| Sinais de confiança | Médio | Garantias factuais coladas ao botão (sem telemetria, DPAPI, atualização sob controle) e aviso do SmartScreen explicado. Faltam avaliações reais e checksum. |
| Atrito | Baixo | Zero cadastro e zero carrinho. Atrito restante está fora da página: GitHub Releases, SmartScreen e requisito do Git. |
| Copy | Bom | Benefício na tagline, especificações em tabela, "o que vem na caixa" escaneável, FAQ responde às 6 objeções principais. |

## Posicionamento de CTA
- Um único tipo de ação ("Baixar para Windows"), repetido só na barra fixa mobile. Sem CTAs concorrentes (nenhum "saiba mais", nenhum link para docs).
- Seletor de variante mostra macOS/Linux riscados: deixa claro que não existe, evitando download errado. Risco: frustra quem chegou de outro SO, mas é honesto.

## Dobra
- Desktop: galeria (grafo) + buy box completos.
- Mobile: buy box com `order:-1`, ou seja, a decisão vem antes da imagem. ⚠️ Hipótese de que, para software gratuito, o CTA vale mais do que a imagem na 1ª tela; sem dados para confirmar.

## Sinais de confiança (perto do CTA)
- Presentes: nome do arquivo e origem (GitHub Releases), sem telemetria, IA desligada por padrão, criptografia DPAPI, atualização só com permissão, requisito e aviso do SmartScreen.
- Ausentes por regra do brief: estrelas, número de downloads, depoimentos. Não foram simulados.

## Atrito
1. Página do GitHub Releases com vários assets (fora da página).
2. Aviso do SmartScreen (instalador não assinado).
3. Requisito do Git no PATH, que só aparece como nota.

## Plano de teste A/B (ações priorizadas)

| Prioridade | Ação / teste | Métrica | Esforço | Impacto esperado |
|-----------|--------------|---------|---------|------------------|
| 1 | Ligar `dataLayer` a uma ferramenta de analytics (pré-requisito de qualquer teste). | eventos chegando | Baixo | Pré-requisito |
| 2 | CTA apontando direto para o `.exe` vs. página de releases. | downloads do asset / cliques | Baixo | ⚠️ Alto (remove 1 passo) |
| 3 | Buy box antes da galeria no mobile (atual) vs. galeria primeiro. | `pdp_download_click` / sessões mobile | Baixo | ⚠️ Médio |
| 4 | Nota do SmartScreen visível (atual) vs. dentro do FAQ apenas. | cliques e downloads concluídos | Baixo | ⚠️ Incerto (pode reduzir clique e aumentar instalação) |
| 5 | Link "Não tem Git? git-scm.com" na nota de requisito. | instalações com sucesso (indireto) | Baixo | ⚠️ Baixo/médio |
| 6 | Galeria com capturas reais vs. ilustrações SVG. | `gallery_view`, cliques | Médio | ⚠️ Médio |
| 7 | Assinar o instalador e remover a nota (não é A/B, é correção). | abandono pós-download | Alto | ⚠️ Alto |

Tamanho de amostra e duração dos testes: ⚠️ não calculáveis sem taxa base. Rode um teste por vez e só declare vencedor com significância estatística; com baixo volume, prefira aplicar direto os itens de baixo risco (1, 2, 5).

## Eventos instrumentados
`pdp_download_click` (location: buybox/sticky), `gallery_view` (slide), `faq_open` (pergunta). O FAQ mais aberto indica a objeção a levar para cima da dobra.

## O que não pôde ser verificado
- Taxa de conversão, rolagem, cliques por posição: sem tráfego.
- Abandono no SmartScreen e no requisito do Git: depende de dados fora da página.
- Comparação com concorrentes (preço, recursos): fora do escopo, nada afirmado.
- Performance em rede real: arquivo único leve; o `logo.png` (~265 KB) merece compressão.
