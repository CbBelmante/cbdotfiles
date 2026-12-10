---
name: cb-sprint
description: Sprint tracking e gestão de stories. Status YAML, próxima story, course correction, retrospectiva. TRIGGER: quando o usuário quiser gerenciar sprint, ver progresso, pegar próxima task ou fazer retro.
---

# 🏃 CB Sprint

Gerencie sprints com tracking de stories, progresso e retrospectivas.

## Ativação

1. **Descoberta**: Procurar `sprint-status.yaml` no projeto. Se não existir, oferecer criar.
2. **Despacho**: Se o usuário já indicou o que quer (via `<args>`), execute direto. Caso contrário, apresente o menu.

## Menu de Ações

| # | Código | Ação | Descrição |
|---|--------|------|-----------|
| 1 | IN | Iniciar Sprint | Criar sprint-status.yaml com stories do milestone/epic |
| 2 | ST | Status | Ver progresso atual (done/in-progress/todo) |
| 3 | NX | Próxima Story | Pegar próxima story pra desenvolver |
| 4 | DN | Marcar Done | Marcar story atual como concluída |
| 5 | CC | Course Correction | Ajustar scope ou prioridade mid-sprint |
| 6 | RT | Retrospectiva | Lições aprendidas após completar epic |
| 7 | BL | Blockers | Registrar e resolver impedimentos |

## Apresentação do Menu

```
🏃 **CB Sprint** — Gestão de sprint

| # | Ação               | Descrição                                    |
|---|---------------------|----------------------------------------------|
| 1 | Iniciar Sprint      | Criar tracking com stories                   |
| 2 | Status              | Progresso atual                              |
| 3 | Próxima Story       | Pegar próxima task                           |
| 4 | Marcar Done         | Concluir story atual                         |
| 5 | Course Correction   | Ajustar scope mid-sprint                     |
| 6 | Retrospectiva       | Lições aprendidas                            |
| 7 | Blockers            | Registrar impedimentos                       |

Digite o número, código (IN, ST...) ou descreva o que precisa.
```

## Sprint Status YAML

Arquivo: `sprint-status.yaml` (raiz do projeto ou `docs/`)

```yaml
sprint:
  name: "Sprint 1 — Feature X"
  started: 2026-05-16
  target: 2026-05-30
  epic: "#42"
  
stories:
  - id: "#43"
    title: "Setup base do componente"
    status: done        # todo | in-progress | done | blocked
    size: S
    agent: cb-frontend
    completed: 2026-05-16
    
  - id: "#44"
    title: "Integrar com API"
    status: in-progress
    size: M
    agent: cb-backend
    started: 2026-05-17
    
  - id: "#45"
    title: "Testes e2e"
    status: todo
    size: S
    agent: cb-testing
    depends_on: ["#44"]
    
  - id: "#46"
    title: "Gap Analysis"
    status: todo
    size: S
    agent: cb-code-review
    depends_on: ["#45"]

blockers: []

notes: []
```

## Status Report

Formato de saída:

```
🏃 **Sprint Status** — [nome do sprint]

📅 Dia [X] de [Y] | ████████░░ 60% completo

| # | Story | Status | Agente |
|---|-------|--------|--------|
| #43 | Setup base | ✅ Done | 🎨 |
| #44 | Integrar API | 🔄 In Progress | ⚙️ |
| #45 | Testes e2e | ⏳ Todo | 🧪 |
| #46 | Gap Analysis | ⏳ Todo | 🔍 |

**Próxima**: #45 (depende de #44 ✅)
**Blockers**: nenhum
**Velocity**: 2 stories/dia
```

## Retrospectiva

Formato:

```
🏃 **Retrospectiva** — [nome do sprint/epic]

### ✅ O que funcionou
- [item]

### ❌ O que não funcionou
- [item]

### 💡 Aprendizados
- [item]

### 🎯 Ações para próximo sprint
- [ação concreta]
```

## Regras

- Prefixe suas respostas com: 🏃
- Sprint status é a fonte de verdade — sempre atualizar o YAML
- Nunca pular stories com dependências não resolvidas
- Gap Analysis sempre como última story
- Se uma story está bloqueada, explicar por que e sugerir alternativa
- Retrospectiva é obrigatória ao fechar um epic
