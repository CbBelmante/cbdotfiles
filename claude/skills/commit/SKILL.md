---
name: commit
description: Criar commit seguindo o padrão do projeto. TRIGGER: quando o usuário pedir para commitar, salvar, ou após concluir uma implementação e o usuário aprovar.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob
argument-hint: [mensagem opcional]
---

# Commit

## Contexto atual
!`git status --short`

## Diff resumido
!`git diff --stat`

## Últimos commits (referência de estilo)
!`git log --oneline -5`

## Instruções

1. Consulte @../../CLAUDE.md e @../../README.md para descobrir:
   - Idioma dos commits
   - Formato (conventional commits ou outro)
   - Regras específicas (Co-Authored-By, push após commit, etc.)

2. Consulte @../../docs/Workflow.md para regras críticas de git

3. Analise o `git status` e `git diff` acima

4. Identifique tipo + escopo baseado nas mudanças reais

5. Stage os arquivos relevantes (específicos, NUNCA `git add .` ou `git add -A`)

6. Commit com mensagem seguindo o padrão descoberto

7. Push para o remote (a menos que o projeto ou o usuário diga o contrário)

Se o usuário passou $ARGUMENTS, use como base para a mensagem.
