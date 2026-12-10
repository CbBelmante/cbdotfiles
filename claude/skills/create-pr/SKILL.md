---
name: create-pr
description: Criar Pull Request no GitHub seguindo o template do projeto. TRIGGER: quando o usuário pedir para abrir PR, ou quando uma feature/task estiver concluída e aprovada no Gap Analysis.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob
argument-hint: [base-branch]
---

# Create PR

## Contexto atual
!`git log --oneline -10`
!`git diff --stat HEAD~1`

## Instruções

1. Descubra o template de PR lendo:
   - @../../.github/PULL_REQUEST_TEMPLATE.md

2. Consulte @../../CLAUDE.md e @../../README.md para descobrir:
   - Regras de commit e PR
   - Branch base padrão (main, develop, etc.)

3. Consulte @../../docs/Workflow.md para:
   - Tiers (Quick/Task/Feature)
   - Regras de qualidade

4. Analise todos os commits da branch atual vs base:
   - `git log base..HEAD`
   - `git diff base...HEAD --stat`

5. Preencha o template de PR com:
   - Tier correto
   - Issue relacionada
   - Descrição do que mudou
   - Checklist preenchido

6. Verifique se precisa push antes de criar o PR

7. Crie o PR com `gh pr create` usando o template preenchido

8. Retorne a URL do PR criado

Se $ARGUMENTS contém branch base, use-a. Caso contrário, use a branch padrão do projeto.
