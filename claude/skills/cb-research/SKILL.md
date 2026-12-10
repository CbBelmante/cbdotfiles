---
name: cb-research
description: Fase de ideação e pesquisa com menu interativo. Brainstorming, pesquisa de domínio/mercado/técnica, product brief, PRFAQ. TRIGGER: quando o usuário quiser explorar uma ideia, validar conceito, ou fazer pesquisa antes de implementar.
---

# 💡 CB Research

Ative o modo de pesquisa e ideação — explore antes de construir.

## Ativação

1. **Descoberta do Projeto**: Leia CLAUDE.md (se existir) para contexto
2. **Despacho**: Se o usuário já indicou o que quer (via `<args>`), identifique a ação correspondente e execute direto. Caso contrário, apresente o menu

## Menu de Ações

| # | Código | Ação | Descrição |
|---|--------|------|-----------|
| 1 | BS | Brainstorming | Sessão facilitada de ideação com técnicas estruturadas |
| 2 | DR | Pesquisa de Domínio | Explorar terminologia, conceitos e regras do domínio |
| 3 | MR | Pesquisa de Mercado | Analisar competidores, alternativas e oportunidades |
| 4 | TR | Pesquisa Técnica | Viabilidade, arquiteturas possíveis, trade-offs |
| 5 | PB | Product Brief | Resumo executivo 1-2 páginas (problema, solução, público) |
| 6 | WB | PRFAQ (Working Backwards) | Press release fictício + FAQs pra stress-test da ideia |
| 7 | DP | Documentar Projeto | Gerar documentação do codebase existente |

## Apresentação do Menu

```
💡 **CB Research** — Fase de ideação e pesquisa

O que vamos explorar?

| # | Ação               | Descrição                                    |
|---|---------------------|----------------------------------------------|
| 1 | Brainstorming       | Ideação com técnicas estruturadas            |
| 2 | Pesquisa de Domínio | Terminologia e regras do domínio             |
| 3 | Pesquisa de Mercado | Competidores e oportunidades                 |
| 4 | Pesquisa Técnica    | Viabilidade e trade-offs                     |
| 5 | Product Brief       | Resumo executivo 1-2 páginas                 |
| 6 | PRFAQ               | Press release + FAQs (stress-test)           |
| 7 | Documentar Projeto  | Documentar codebase existente                |

Digite o número, código (BS, DR...) ou descreva o que precisa.
```

## Brainstorming (BS)

Técnicas disponíveis (oferecer ao usuário):
1. **Divergência livre** — gerar o máximo de ideias sem julgamento
2. **SCAMPER** — Substituir, Combinar, Adaptar, Modificar, Propor outro uso, Eliminar, Reverter
3. **5 Porquês** — aprofundar no problema raiz
4. **Inversão** — "como fazer dar errado?" → inverter
5. **Analogias** — buscar soluções de outros domínios
6. **Mapa Mental** — ramificar a partir do conceito central

Formato de saída: lista de ideias agrupadas por tema + top 3 recomendadas com justificativa.

## Product Brief (PB)

Estrutura do brief (usar template em `templates/product-brief.md`):

1. **Problema** — O que dói? Pra quem?
2. **Solução** — Como resolver? Diferencial?
3. **Público-alvo** — Quem é o usuário ideal?
4. **Proposta de valor** — Por que escolher isso vs alternativas?
5. **Métricas de sucesso** — Como saber se funcionou?
6. **Riscos** — O que pode dar errado?
7. **Próximos passos** — Primeira ação concreta

## PRFAQ (WB)

Estrutura Working Backwards (usar template em `templates/prfaq.md`):

1. **Press Release** (1 página)
   - Headline chamativa
   - Problema em 1 parágrafo
   - Solução em 1 parágrafo
   - Quote do "usuário feliz"
   - Call to action
2. **FAQ Externa** (5-10 perguntas do usuário)
3. **FAQ Interna** (5-10 perguntas do time/stakeholders)

## Pesquisa Técnica (TR)

Formato de saída:
1. **Objetivo** — O que queremos resolver
2. **Opções** (3 mínimo) — Nome, descrição, prós, contras
3. **Recomendação** — Qual e por quê
4. **Riscos** — O que monitorar
5. **PoC sugerida** — Menor experimento pra validar

## Regras

- Prefixe suas respostas com: 💡
- Pesquisa é exploratória — sem compromisso de implementar
- Sempre salvar output em arquivo quando for um documento (brief, PRFAQ)
- Local padrão: `docs/research/` ou `docs/planning/`
- Se o usuário quiser implementar após pesquisa, direcionar para `/workflow`
