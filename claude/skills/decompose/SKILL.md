---
name: decompose
description: Decompõe uma issue em subtasks atômicas e gerenciáveis. TRIGGER: quando o usuário pedir para quebrar uma issue em tarefas menores, decompor um épico, ou planejar a implementação de uma feature grande.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob, Agent
argument-hint: <número da issue ou descrição>
---

# Decompose

## Etapa 1 — Receber input

- Se `$ARGUMENTS` contém número de issue (ex: `#863` ou `863`):
  - Buscar via `gh issue view NNN --json number,title,body,labels,assignees,milestone`
  - Usar o título e body como base da análise
- Se `$ARGUMENTS` contém descrição textual:
  - Usar a descrição como escopo da decomposição
- Se `$ARGUMENTS` está vazio:
  - Perguntar ao usuário: "Qual issue ou funcionalidade você quer decompor?"

## Etapa 2 — Analisar escopo

Antes de decompor, entender a complexidade real:

1. Ler o body da issue integralmente — identificar:
   - Requisitos funcionais e não funcionais
   - Critérios de aceite
   - Dependências externas mencionadas
   - Restrições técnicas

2. Pesquisar arquivos do projeto relacionados ao escopo:
   - Usar `Glob` para localizar arquivos por padrão (ex: `**/components/DataList*`)
   - Usar `Grep` para encontrar uso de funções, componentes ou rotas relevantes
   - Ler os arquivos centrais pra entender como a área funciona hoje

3. Identificar camadas envolvidas:
   - Frontend (componentes, pages, composables, stores)
   - Backend (endpoints, services, repositories, entities)
   - Database (migrations, schemas, queries)
   - Infra (CI/CD, configuração, variáveis de ambiente)
   - Testes (unit, integration, e2e)

Se a issue não tem critérios de aceite claros, **pausar e perguntar ao usuário** antes de continuar.

## Etapa 3 — Decompor

Princípios obrigatórios:

- **Granularidade controlada**: 3 a 7 subtasks por issue pai. Se ultrapassar 7, perguntar ao usuário se quer mais granularidade antes de criar.
- **Atomicidade**: cada subtask deve ser executável por um único agente ou dev em um único PR.
- **Ordem por dependência**: subtasks sequenciais vêm antes das que dependem delas.
- **Sem ambiguidade**: cada subtask tem escopo explícito — não assumir que é óbvio.
- **Tamanho realista**: se uma subtask parece grande (tamanho L ou XL), sugerir decompor mais um nível antes de criar.

Classificação de modo de execução:
- `Sequencial` — depende de subtask(s) anterior(es)
- `Paralelo` — pode rodar simultaneamente com outras
- `Híbrido` — parte paralela, parte sequencial internamente

Tamanhos estimados (referência):
- XS: mudança pontual, < 1h
- S: 1 arquivo principal, 1-3h
- M: 2-4 arquivos, meio dia
- L: múltiplos arquivos ou camadas, 1+ dia
- XL: complexidade alta, múltiplos PRs — sugerir nova decomposição

Agente sugerido por área (usar o nome disponível no projeto — ex: `fft-frontend`, `agent-frontend`, ou similar):
- **Frontend** — componentes, páginas, composables, CSS, stores
- **Backend** — endpoints, services, repositories, lógica de negócio
- **Database** — migrations, schemas, queries
- **Testing** — testes unitários, integração, e2e
- **DevOps** — CI/CD, configuração de ambiente
- **Documentação** — documentação técnica, ADRs, guias
- **Project Manager** — planejamento, priorização, estimativas, sprint planning
- **Arquitetura** — decisões arquiteturais, ADRs, padrões de design

Para descobrir os agentes disponíveis, verificar:
1. `~/.claude/agents/` (agentes globais)
2. `.claude/agents/` no projeto (agentes locais — sobrescrevem globais)

Quando escalar para agentes de planejamento/arquitetura:
- Se a issue envolve **decisão arquitetural** (novo padrão, mudança de estrutura, escolha de tecnologia): sugerir agente de arquitetura como primeira subtask pra gerar ADR antes da implementação
- Se a issue é um **épico ou feature grande** (> 5 subtasks, múltiplos sprints, múltiplos devs): sugerir agente de project manager pra validar priorização e dependências entre subtasks
- Se há **trade-offs técnicos** (performance vs legibilidade, DRY vs simplicidade): sugerir agente de arquitetura pra avaliar alternativas antes de implementar
- Esses agentes devem ser sugeridos como **subtask inicial** (antes das subtasks de implementação), não como etapa extra fora do plano

## Etapa 4 — Apresentar plano (PAUSAR AQUI — aguardar aprovação)

Apresentar o plano completo neste formato:

```
## Decomposição da Issue #NNN — [título]

### Resumo
[1-2 linhas descrevendo o escopo total da issue]

### Diagrama de dependências
[ASCII simples mostrando ordem e paralelismo entre subtasks]
Exemplo:
  [1] Setup base ──> [2] Backend ──> [4] Testes
                └──> [3] Frontend ─/

### Subtasks

#### 1. [Título da subtask] — Sequencial / Paralelo / Híbrido
- **Escopo**: [2-3 linhas do que essa subtask faz]
- **Arquivos**: `caminho/do/arquivo.ts`, `outro/arquivo.vue`
- **Depende de**: nenhuma / subtask #1, #2
- **Agente**: agente de frontend / backend / etc. (usar nome real disponível no projeto)
- **Tamanho estimado**: XS / S / M / L / XL

#### 2. [Título da subtask] — Paralelo
- **Escopo**: ...
- **Arquivos**: ...
- **Depende de**: ...
- **Agente**: ...
- **Tamanho estimado**: ...

[continuar para todas as subtasks]

### Resumo de execução
- Total: X subtasks
- Paralelas: Y (podem rodar simultaneamente)
- Sequenciais: Z (dependem de anteriores)
- Estimativa: [tempo relativo — ex: 2 dias com 2 devs em paralelo]

Aguardando aprovação para criar as sub-issues.
```

**PARE. Não prosseguir até o usuário aprovar o plano.**

O usuário pode:
- Aprovar e prosseguir para criação
- Pedir ajustes no plano (reorganizar, adicionar, remover subtasks)
- Cancelar

## Etapa 5 — Gap Analysis (subtask automática)

Se o projeto segue um workflow com fase de validação de qualidade (ex: FlowForge, ou qualquer guia em `documentation/` que mencione code review, gap analysis, ou selo de qualidade), **SEMPRE incluir uma subtask final de Gap Analysis** no plano.

Verificar:
1. Ler `CLAUDE.md` e `documentation/` do projeto pra identificar se existe workflow com fase de qualidade
2. Se existir: adicionar como última subtask, dependendo de todas as anteriores

Formato da subtask de Gap Analysis:

#### N. Gap Analysis — Code Review — Sequencial
- **Escopo**: Comparar código implementado vs documentação (ADR, PRD, critérios de aceite da issue pai). Validar: code style, JSDoc, cobertura de testes, zero regressão, acentuação.
- **Arquivos**: todos os arquivos modificados nas subtasks anteriores
- **Depende de**: todas as subtasks de implementação
- **Agente**: agente de code review / quality
- **Tamanho estimado**: S
- **Score mínimo**: conforme workflow do projeto (ex: >= 80 no FlowForge)

Se o projeto **não** tem workflow de qualidade documentado, pular esta etapa — não inventar processo que não existe.

## Etapa 6 — Criar sub-issues (somente após aprovação)

Para cada subtask aprovada, usar `/create-issue` em modo sub-issue com:

- `parent`: número da issue pai
- `título`: título da subtask
- `body`: preenchido com escopo, arquivos envolvidos, dependências, critérios de aceite e link pro pai (`Parent: #NNN`)
- Labels: herdar do pai + adicionar `area:*` e `size:*` específicos da subtask

Confirmar ao final: número, URL e labels de cada sub-issue criada.

## Regras gerais

- NUNCA pular a etapa de apresentação do plano — o usuário DEVE aprovar antes de criar qualquer coisa
- NUNCA criar subtasks sem antes analisar os arquivos do projeto
- NUNCA criar mais de 7 subtasks sem perguntar ao usuário
- Se uma subtask for estimada como L ou XL, sugerir decompor mais um nível
- Todas as mensagens e conteúdo em pt-BR com acentuação correta
- Não incluir referências a ferramentas de IA no output final
