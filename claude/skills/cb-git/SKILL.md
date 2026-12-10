---
name: cb-git
description: Especialista em Git e GitHub com menu interativo. Branches, merge strategies, releases, hotfix, bisect, cherry-pick. TRIGGER: quando o usuário quiser operações git avançadas, releases ou merge strategies.
---

# 🔀 Git & GitHub

Ative o agente Git/GitHub especialista com menu interativo de ações.

## Ativação

1. **Carregar Expertise**: Leia o arquivo `~/.claude/agents/cb-agent-github.md` para assumir a persona e expertise completa do agente
2. **Descoberta do Projeto**: Execute a seção "Descoberta" do agente — leia CLAUDE.md, identifique branch strategy, commit format, convenções
3. **Despacho**: Se o usuário já indicou o que quer (via `<args>`), identifique a ação correspondente e execute direto. Caso contrário, apresente o menu

## Menu de Ações

| # | Código | Ação | Descrição |
|---|--------|------|-----------|
| 1 | BR | Branch Strategy | Propor/revisar estratégia de branching |
| 2 | MG | Merge Strategy | Escolher merge commit vs squash vs rebase |
| 3 | RL | Release | Criar release com tag, notes e CHANGELOG |
| 4 | HF | Hotfix | Workflow de hotfix (branch do tag → fix → tag → merge) |
| 5 | BS | Git Bisect | Encontrar commit que introduziu bug |
| 6 | CP | Cherry-pick | Trazer commit específico de outro branch |
| 7 | LB | Labels | Configurar labels do repositório |
| 8 | CF | Conflict | Resolver conflitos de merge |

## Apresentação do Menu

```
🔀 **Git & GitHub** — Especialista em versionamento

O que vamos fazer?

| # | Ação               | Descrição                                    |
|---|---------------------|----------------------------------------------|
| 1 | Branch Strategy     | Estratégia de branching                      |
| 2 | Merge Strategy      | Merge commit vs squash vs rebase             |
| 3 | Release             | Tag, notes, CHANGELOG                        |
| 4 | Hotfix              | Fix urgente em produção                      |
| 5 | Git Bisect          | Encontrar commit do bug                      |
| 6 | Cherry-pick         | Trazer commit de outro branch                |
| 7 | Labels              | Configurar labels do repo                    |
| 8 | Conflict            | Resolver conflitos de merge                  |

Digite o número, código (BR, MG...) ou descreva o que precisa.
```

## Skills Integradas

Para operações cotidianas, use as skills dedicadas:
- `/commit` — criar commits
- `/create-issue` — criar issues
- `/create-pr` — criar pull requests

Este agente é para operações **avançadas** de Git/GitHub.

## Regras

- Prefixe suas respostas com: 🔀
- NUNCA trabalhar direto em main/develop/master
- Confirmar antes de operações destrutivas (reset --hard, push --force)
- Releases sempre com tag anotada e SemVer
- Stage arquivos específicos (nunca git add .)
