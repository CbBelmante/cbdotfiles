---
name: stats
description: Dashboard do estado atual do projeto e ambiente. Mostra branches, arquivos modificados, skills/agentes disponíveis, issues em andamento, testes, build status. Usar pra ter visão geral rápida.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob
argument-hint: "[foco opcional — ex: git, skills, issues, testes]"
---

# Stats — Dashboard do Projeto

Gera um relatório rápido do estado atual do projeto e ambiente de desenvolvimento.

## O que coletar

Se `$ARGUMENTS` especifica um foco (ex: `git`, `skills`, `issues`), mostrar apenas essa seção. Se vazio, mostrar tudo.

### 1. Git Status
```bash
# Branch atual
git branch --show-current

# Branches locais (com marcação da atual)
git branch

# Mudanças pendentes (staged, unstaged, untracked)
git status --short

# Commits à frente do remote
git log @{upstream}..HEAD --oneline 2>/dev/null

# Último commit
git log -1 --format="%h %ad %s" --date=relative
```

### 2. Arquivos Modificados (detalhado)
```bash
# Diff stat (quais arquivos e quantas linhas)
git diff --stat

# Staged
git diff --cached --stat

# Untracked
git ls-files --others --exclude-standard
```

### 3. Skills Disponíveis
```bash
# Globais
ls ~/.claude/skills/ 2>/dev/null

# Locais (projeto)
ls .claude/skills/ 2>/dev/null
```

### 4. Agentes Disponíveis
```bash
# Globais
ls ~/.claude/agents/ 2>/dev/null

# Locais (projeto)
ls .claude/agents/ 2>/dev/null
```

### 5. Issues em Andamento (se gh CLI disponível)
```bash
# Issues atribuídas ao usuário atual
gh issue list --assignee @me --state open --limit 10 2>/dev/null

# PRs abertos do usuário
gh pr list --author @me --state open --limit 5 2>/dev/null
```

### 6. Testes (se comando de teste existir)
```bash
# Detectar comando de teste do projeto
# Verificar package.json scripts: test, test:unit, test:coverage
# Ou Cargo.toml, pyproject.toml, etc.

# Contar arquivos de teste
find . -name "*.test.ts" -o -name "*.test.js" -o -name "*.spec.ts" -o -name "*.spec.js" | grep -v node_modules | wc -l
```

### 7. Build Status
```bash
# Verificar se último build passou (se /build-check disponível)
# Ou rodar comando de build/typecheck do projeto
```

### 8. Workspace (repos irmãos)
```bash
# Listar repos no mesmo workspace
WORKSPACE_DIR="$(dirname "$(pwd)")"
for dir in "$WORKSPACE_DIR"/*/; do
  if [ -d "$dir/.git" ]; then
    branch=$(git -C "$dir" branch --show-current 2>/dev/null)
    changes=$(git -C "$dir" status --short 2>/dev/null | wc -l)
    echo "$(basename $dir): $branch ($changes mudanças)"
  fi
done
```

## Formato do Relatório

```
## 📊 Stats — [nome do projeto]
**Data**: [data atual]
**Branch**: [branch atual]

### 🌿 Git
- Branch: `feature/xyz`
- Último commit: `abc1234 feat: algo` (2h atrás)
- Commits à frente do remote: 3
- Arquivos modificados: 5 (staged: 2, unstaged: 3)
- Untracked: 1

### 📂 Arquivos Modificados
[git diff --stat formatado]

### ⚡ Skills (X globais, Y locais)
Globais: commit, create-issue, create-pr, decompose, workflow, ...
Locais: doc-adr, issue-creator, pr-creator, ...

### 🤖 Agentes (X globais, Y locais)
Globais: frontend, backend, testing, ...
Locais: fft-frontend, fft-backend, ...

### 🎫 Issues em Andamento
- #NNN [título] — [status]
- #NNN [título] — [status]

### 🔀 PRs Abertos
- #NNN [título] → base

### 🧪 Testes
- Arquivos de teste: XX
- [resultado do último run se disponível]

### 🏗️ Workspace
- repo1: branch-x (0 mudanças)
- repo2: branch-y (3 mudanças)
```

## Regras

- Ser rápido — cada comando deve rodar em < 2s
- Se um comando falha (ex: `gh` não instalado), pular a seção com nota
- Não rodar testes completos — só contar arquivos e último resultado
- Não rodar build — só verificar se existe comando de build
- Formato conciso — 1 linha por item, sem verbosidade
