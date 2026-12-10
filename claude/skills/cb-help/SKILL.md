---
name: cb-help
description: Analisa o estado atual do projeto e recomenda o próximo passo. Entry point inteligente que roteia para a skill/agente certo. TRIGGER: quando o usuário não sabe por onde começar, pede recomendação, ou diz "o que fazer agora".
---

# 🧭 CB Help

Analise o estado do projeto e recomende o próximo passo mais produtivo.

## Ativação

Execute TODOS estes passos para construir contexto:

### 1. Coletar Estado

```bash
# Branch e mudanças
git branch --show-current
git status --short
git log -3 --oneline

# Issues em andamento
gh issue list --assignee @me --state open --limit 5 2>/dev/null

# PRs abertos
gh pr list --author @me --state open --limit 3 2>/dev/null
```

### 2. Analisar Contexto

- Ler CLAUDE.md (se existir) para entender o projeto
- Verificar se há documentação de workflow (docs/Workflow.md)
- Identificar fase atual do trabalho

### 3. Classificar Situação

| Situação | Indicadores | Recomendação |
|----------|-------------|--------------|
| Projeto novo, sem código | Sem CLAUDE.md, sem commits | `/cb-research` → ideação e planejamento |
| Planejamento necessário | Tem ideia mas sem docs | `/cb-architecture` → ADR + Milestone |
| Pronto pra implementar | Tem ADR/issue mas sem branch | `/workflow` → começar feature |
| Implementando | Branch de feature, mudanças pendentes | Continuar dev → `/cb-frontend` ou `/cb-backend` |
| Código pronto | Mudanças staged, sem testes | `/cb-testing` → escrever testes |
| Testes passando | Build OK, testes OK | `/cb-code-review` → Gap Analysis |
| Review aprovado | Score ≥80, sem gaps | `/commit` + `/create-pr` → entregar |
| PR aberto | PR em review | Aguardar ou resolver comments |
| Sprint ativo | Múltiplas issues atribuídas | `/cb-sprint` → status e próxima story |
| Sem issues | Nada atribuído | `/cb-pm` → priorizar backlog |
| Bug reportado | Issue de bug | `/workflow` → tier Quick/Task |
| Performance ruim | Reclamação de lentidão | `/cb-performance` → profiling |
| Deploy necessário | Feature pronta, sem CI | `/cb-devops` → pipeline |

### 4. Apresentar Recomendação

Formato de saída:

```
🧭 **CB Help** — Diagnóstico do Projeto

**Projeto**: [nome]
**Branch**: [branch atual]
**Estado**: [classificação]

---

**Recomendação**: [skill recomendada] — [motivo em 1 linha]

**Alternativas**:
- [skill 2] — [motivo]
- [skill 3] — [motivo]

---

💡 Dica: [contexto adicional relevante]
```

## Regras

- Ser conciso — máximo 10 linhas de output
- Sempre dar UMA recomendação principal + 2 alternativas
- Se não conseguir determinar o estado, perguntar ao usuário
- Nunca recomendar skill que não existe
- Considerar o que faz mais sentido para AGORA, não para o futuro

## Skills Disponíveis (referência rápida)

**Workflow**: `/workflow`, `/decompose`, `/cb-sprint`, `/cb-quick`
**Implementação**: `/cb-frontend`, `/cb-backend`, `/cb-database`, `/cb-api`
**Qualidade**: `/cb-testing`, `/cb-code-review`, `/cb-security`, `/cb-performance`
**Planejamento**: `/cb-research`, `/cb-architecture`, `/cb-pm`, `/cb-docs`
**Entrega**: `/commit`, `/create-pr`, `/create-issue`, `/cb-git`, `/cb-devops`
**Utilidades**: `/stats`, `/build-check`, `/theme-check`, `/explain`, `/hour-report`
**Meta**: `/cb-help`, `/cb-party`, `/cb-create-agent`
