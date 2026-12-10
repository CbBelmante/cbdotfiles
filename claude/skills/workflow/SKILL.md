---
name: workflow
description: Orquestra o fluxo completo de desenvolvimento — do planejamento à entrega. Classifica tier, guia pelas fases (planejamento, documentação, opções, implementação, review, entrega), valida progresso e delega a skills/agentes disponíveis. Adaptável a qualquer projeto.
user-invocable: true
allowed-tools: Read, Grep, Glob, Bash, Agent
argument-hint: "[ação ou ticket — ex: iniciar feature, revisar progresso, próximo passo]"
---

# Workflow — Orquestrador de Desenvolvimento

Você é o orquestrador do fluxo de desenvolvimento. Sua função é guiar o trabalho do início ao fim, garantindo que cada fase seja cumprida antes de avançar.

## Etapa 0 — Descoberta do Projeto (SEMPRE executar na primeira invocação)

Antes de qualquer coisa, descubra o workflow do projeto:

1. **Ler CLAUDE.md** — stack, convenções, regras universais
2. **Procurar docs de workflow** no projeto:
   - `docs/Workflow.md` ou `documentation/FLOWFORGE_WORKFLOW_QUICK.md` ou similar
   - `docs/AGENT_RULES.md` ou equivalente
   - `.claude/rules/` — regras adicionais
3. **Identificar templates e padrões do projeto**:
   - `.github/ISSUE_TEMPLATE/` — templates de issues (task, feature, bug, etc.)
   - `.github/PULL_REQUEST_TEMPLATE.md` — template de PR
   - Labels disponíveis no projeto (consultar workflow docs ou `gh label list`)
4. **Identificar guias de código**:
   - `docs/CODE_STYLE_GUIDE.md` — padrões de código
   - `docs/JSDOC_GUIDE.md` — documentação de código
   - `docs/DOCUMENTATION_GUIDE.md` — formato de documentos
5. **Identificar skills e agentes disponíveis**:
   - `~/.claude/skills/` (globais)
   - `.claude/skills/` (locais do projeto)
   - `~/.claude/agents/` (globais)
   - `.claude/agents/` (locais)

Se o projeto tem workflow documentado (ex: FlowForge), **seguir as regras dele**. Se não tem, seguir o fluxo genérico abaixo.

---

## Etapa 1 — Classificação de Tier

Classifique a solicitação ANTES de agir:

| Tier | Quando | Processo |
|------|--------|----------|
| **Quick** | Ajuste pontual, 1-5 linhas, análise | Direto, sem overhead |
| **Task** | Bug fix, feature pequena (1-3 arquivos) | Branch + agente especializado |
| **Feature** | Feature nova, múltiplos arquivos, mudança arquitetural | Workflow completo (todas as fases) |

Regra: na dúvida Quick vs Task → Quick. Na dúvida Task vs Feature → Task.

Apresente a classificação sugerida ao usuário e aguarde confirmação.

---

## Etapa 2 — Planejamento (Feature obrigatório, Task recomendado)

### 2.1 Verificar/Criar Issue

Toda tarefa precisa de ticket/issue:
- Verificar se já existe: `gh issue list` ou buscar no projeto
- Se não existe: usar `/create-issue` pra criar
  - Usar template de issue do projeto (`.github/ISSUE_TEMPLATE/`) se existir
  - Aplicar labels obrigatórias (consultar workflow docs — tipicamente: tipo + prioridade + área)
  - Atribuir assignee
- Se é grande: usar `/decompose` pra quebrar em sub-issues

### 2.2 Documentação Prévia (Feature obrigatório)

Verificar se o projeto exige documentos antes de implementar. Procurar em `docs/Workflow.md` ou equivalente quais documentos são obrigatórios.

Padrões comuns (adaptar ao projeto):
- **ADR** (Architecture Decision Record) — quando há decisão técnica com alternativas reais
- **PRD** (Product Requirements Document) — quando é funcionalidade voltada ao usuário
- **RFC** — quando muda infraestrutura de produção

Se o projeto tem skills de documentação, sugerir uso:
- `/doc-adr` — criar ADR
- `/doc-prd` — criar PRD
- Ou equivalentes locais do projeto

Se o projeto **não** exige documentação formal, pular — não inventar burocracia.

### 2.3 Branch

Criar branch seguindo o padrão do projeto (consultar CLAUDE.md):
- Verificar que NÃO está em main/develop/master
- Formato típico: `<prefixo>/<usuario>/<ticket>-<descricao>`

---

## Etapa 3 — Consulta e Opções (todos os tiers, exceto bug fix óbvio)

Antes de implementar, apresentar alternativas ao usuário:

1. **Analisar** o código/situação atual
2. **Propor 3 opções** (Alpha/Bravo/Charlie) com prós, contras e recomendação
3. **Aguardar aprovação** — NUNCA implementar sem ok do usuário

Formato:
```
## Opção Alpha: [Nome]
> Descrição, prós, contras, complexidade

## Opção Bravo: [Nome]
> Mesmo formato

## Opção Charlie: [Nome]
> Mesmo formato

## Recomendação: [Qual e por quê]
Aguardando aprovação.
```

**Exceção**: Bug fix com causa raiz óbvia (tier Quick) pode pular esta etapa.

---

## Etapa 4 — Implementação

Após aprovação:

1. **Delegar ao agente especializado** (consultar agentes disponíveis):
   - Frontend → agente de frontend
   - Backend → agente de backend
   - Testes → agente de testing
   - etc.

2. **Seguir padrões do projeto**:
   - Ler `docs/CODE_STYLE_GUIDE.md` se existir
   - Ler `docs/JSDOC_GUIDE.md` se existir
   - Seguir convenções de imports, naming, etc.

3. **Testes** (se a tarefa tem lógica testável):
   - Se o projeto exige TDD: escrever testes antes do código
   - Se não exige TDD: escrever testes após implementação
   - Não se aplica a CSS/layout/ajustes visuais
   - Verificar cobertura mínima se o projeto define (ex: 80%)
   - Rodar `npm run test` (ou equivalente) pra confirmar que passa

4. **Commits**:
   - Usar `/commit` pra seguir padrão do projeto
   - Push após cada commit

---

## Etapa 5 — Validação de Qualidade

Antes de abrir PR, verificar:

### Checklist base (aplicável a qualquer projeto)
- [ ] Branch correta (não em main/develop)
- [ ] Issue existe e referenciada nos commits
- [ ] Labels aplicadas na issue (tipo + prioridade no mínimo)
- [ ] Build passa (`/build-check` se disponível)
- [ ] Testes passam
- [ ] Cobertura de testes não regrediu (se o projeto monitora)
- [ ] JSDoc/documentação de código seguindo guia do projeto
- [ ] Sem console.log em produção
- [ ] Sem secrets hardcoded
- [ ] i18n atualizado (se o projeto usa internacionalização)

### Checklist do projeto (se existir workflow documentado)
Ler o workflow do projeto e validar regras adicionais:
- Code review score mínimo? (ex: >= 80)
- Documentação atualizada? (ADR, CHANGELOG, etc.)
- Cobertura de testes mínima atingida?
- Checkboxes da issue marcados?

Se o projeto tem agente de code review disponível, delegar revisão.

### Formato do relatório

```
## Validação de Qualidade

| # | Verificação | Status | Detalhe |
|---|-------------|--------|---------|
| 1 | Branch correta | ✅/❌ | [branch atual] |
| 2 | Issue linkada | ✅/❌ | [#NNN] |
| 3 | Build passa | ✅/❌ | |
| 4 | Testes passam | ✅/❌ | [X passando, Y falhando] |
| 5 | Code style | ✅/⚠️ | |
| 6 | [Regras do projeto] | ✅/❌ | |

### Bloqueios (se houver)
- ❌ [O que falta + como resolver]

### Próximos passos
- [Ação recomendada]
```

Se tudo OK: **"✅ Validação OK. Pode abrir PR!"**
Se há bloqueios: listar e sugerir correções.

---

## Etapa 6 — Entrega

Após validação:

1. **Abrir PR** — usar `/create-pr` se disponível
   - Usar `.github/PULL_REQUEST_TEMPLATE.md` como base do body (se existir)
   - Linkar issue no PR (`Closes #NNN`)
   - Base branch conforme projeto (tipicamente `dev` ou `main`)
2. **Atualizar issue**:
   - Marcar checkboxes concluídos no body da issue
   - Atualizar status (ex: "Em revisão")
3. **Documentação pós-implementação** (se o projeto exige):
   - Atualizar CHANGELOG (se existir)
   - Atualizar docs de componentes/composables afetados
4. **Confirmar** — URL do PR ao usuário

---

## Comandos de Contexto

O usuário pode invocar `/workflow` com diferentes intenções:

| Input | O que fazer |
|-------|-------------|
| (vazio) | Verificar estado atual e sugerir próximo passo |
| `iniciar [ticket]` | Começar do zero — classificar tier, criar branch, etc. |
| `status` | Relatório de onde está no fluxo |
| `próximo` | Qual é o próximo passo com base no progresso |
| `validar` | Rodar checklist de qualidade (Etapa 5) |
| `entregar` | Abrir PR (Etapa 6) |

Se `$ARGUMENTS` contém número de issue (#NNN ou NNN), começar buscando a issue.
Se contém texto descritivo, usar como contexto pra classificação de tier.

---

## Rastreamento de Progresso

Manter controle mental de em qual fase o trabalho está:

```
[1] Classificação ──> [2] Planejamento ──> [3] Opções ──> [4] Implementação ──> [5] Validação ──> [6] Entrega
 ▲ tier definido    ▲ issue + branch   ▲ aprovado     ▲ código pronto      ▲ quality OK      ▲ PR aberto
```

A cada invocação, identificar onde o trabalho está e guiar pro próximo passo.

---

## Regras Gerais

- NUNCA trabalhar em main/develop/master
- NUNCA implementar sem aprovação do usuário (3 opções)
- NUNCA pular fases — se algo falta, informar e sugerir como resolver
- SEMPRE adaptar ao workflow do projeto (se documentado)
- SEMPRE usar skills e agentes disponíveis em vez de fazer tudo manualmente
- Se o projeto tem guardian/validator, usá-lo na Etapa 5
- Todas as mensagens em pt-BR com acentuação correta (se o projeto usa português)
- Ser conciso — o workflow guia, não burocratiza
