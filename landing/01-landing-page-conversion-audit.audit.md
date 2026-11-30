# Auditoria: 01-landing-page-conversion-audit.html

Skill: landing-page-conversion-audit (https://skillselion.com/skills/autonnel/autonnel-skills/landing-page-conversion-audit)
Anúncio assumido: "Cliente Git com grafo para Windows, grátis"
Conversão-alvo: clique em "Baixar grátis para Windows" (proxy de download; o download real acontece no GitHub Releases).

## Veredito

**Pronta para receber tráfego, com ressalvas de medição.** Message match forte (a headline repete o anúncio palavra por palavra), oferta e CTA visíveis acima da dobra em 375 px, zero formulário. O maior risco de perda não está na página, e sim no passo seguinte: o aviso do SmartScreen e a ida ao GitHub, que a página só consegue mitigar com explicação.

Sem dados de tráfego (0 sessões, 0 conversões): abaixo de 1000 sessões / 30 conversões, os fixes abaixo estão **ranqueados por atrito**, não por impacto medido. Nenhuma estimativa de lift é feita.

## Fixes restantes (ranqueados por atrito)

| # | Elemento | Falha | Mudança | Esforço | Confiança |
|---|----------|-------|---------|---------|-----------|
| 1 | CTA → GitHub Releases | O clique leva a uma página do GitHub com vários assets; o usuário precisa achar o `.exe`. Passo extra fora do nosso controle. | Apontar o CTA direto para o asset `GitMonster-Setup-0.1.6.exe` (URL `releases/latest/download/<arquivo>` exige nome sem versão; ou atualizar a cada release). | Baixo | Alta |
| 2 | Instalador não assinado | SmartScreen continua sendo o principal ponto de abandono pós-clique; a página só explica. | Assinar o instalador (certificado de código) e remover o bloco de aviso. | Alto | Alta |
| 3 | Requisito "Git no PATH" | Quem não tem Git só descobre depois de instalar. | Link "Não tem Git? Baixe em git-scm.com" ao lado do requisito no CTA. | Baixo | Média |
| 4 | Prova social | Não há depoimentos nem números (de propósito: nada inventado). A prova é só técnica. | Quando houver usuários reais, adicionar 1 a 2 depoimentos verificáveis perto do CTA final. | Médio | Baixa |
| 5 | Screenshot | O grafo é ilustração SVG, não captura real. | Testar troca por captura real do app (em WebP leve) mantendo o SVG como fallback. | Baixo | Média |
| 6 | Medição | `dataLayer` existe, mas não está ligado a nenhuma ferramenta. | Conectar GTM/GA4 ou Plausible e configurar os eventos abaixo. | Baixo | Alta |
| 7 | Checksum | Usuário técnico desconfiado não tem como verificar o binário. | Publicar SHA-256 no release e citar na seção de segurança. | Baixo | Média |

## Candidatos a teste (quando houver volume)

- Headline: "Cliente Git com grafo para Windows, grátis." vs. variante centrada no benefício ("Entenda seu histórico Git num relance").
- Posição do aviso do SmartScreen: dentro do CTA (atual) vs. só no pós-clique (passos). Hipótese: explicar antes reduz abandono no Windows, mas pode assustar antes do clique.
- CTA fixo no mobile: ligado (atual) vs. desligado.

## O que está ok

- **Message match**: "grafo", "Windows" e "grátis" no kicker, na headline e no botão.
- **Acima da dobra (375 px)**: headline, subtítulo curto, botão de 52 px de altura, requisitos e aviso do SmartScreen aparecem antes do grafo (o grafo cai para baixo no mobile).
- **Atrito**: nenhum formulário, nenhuma conta, um único tipo de ação (baixar) repetido no hero, no rodapé e na barra fixa mobile.
- **Confiança no ponto de ação**: versão, plataforma, requisito e explicação do aviso estão colados no botão; a seção de segurança traz fatos verificáveis (execFile, sandbox, DPAPI).
- **Pós-clique**: 3 passos (instalar → conferir Git → abrir repositório).
- **Acessibilidade básica**: `lang="pt-BR"`, foco visível, SVG com `<title>`, `prefers-reduced-motion`.

## Eventos de medição sugeridos (já instrumentados via `data-event`)

| Evento | Quando | Uso |
|--------|--------|-----|
| `page_view_landing` | carregamento | denominador |
| `download_click` (`location`: hero/sticky/footer) | clique no CTA | conversão primária, por posição |
| `smartscreen_help_click` | clique em "Por que isso aparece" | sinal de ansiedade pré-clique |
| `trust_section_view` | seção de segurança entra na tela | engajamento com prova |
| (externo) downloads do asset no GitHub | API de releases (`download_count`) | conferir clique → download real |

## O que não pôde ser verificado

- Taxa de conversão, bounce, scroll depth: **sem dados de tráfego**.
- O texto real do anúncio e o público: assumidos a partir do enunciado.
- Velocidade real (LCP) em rede móvel: o arquivo é leve (sem imagens além do logo de ~265 KB, que pode ser comprimido), mas não foi medido em campo.
- Quantos usuários abandonam no SmartScreen: só mensurável cruzando cliques com downloads e, idealmente, telemetria opt-in do primeiro uso (que o app hoje não tem, por decisão de produto).
