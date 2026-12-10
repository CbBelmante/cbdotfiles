# Project Context — [Nome do Projeto]

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-CONTEXTO-teal?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-1.0-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-COMPLETO-green?style=for-the-badge)

</div>

**"Constituição" do projeto — regras que todo agente deve seguir.**

---

## Stack

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Frontend | [Vue 3 / React / etc] | [versão] |
| UI Library | [cbcomponents / Vuetify / etc] | [versão] |
| Backend | [Nuxt / Node / Tauri / etc] | [versão] |
| Database | [Supabase / SQLite / etc] | [versão] |
| Testes | [Vitest / Playwright / etc] | [versão] |

---

## Convenções Críticas

### Código
- TypeScript strict, sem `any`
- Imports SEMPRE via aliases (`@components`, `@composables`, etc.) — NUNCA relativos
- `for...of` no lugar de `.forEach()`
- `.find()` no lugar de `.filter()[0]`
- Parâmetros nomeados (objeto) quando 3+ params
- Guard clauses > nested if/else

### Naming

| Item | Padrão | Exemplo |
|------|--------|---------|
| Constantes | `SCREAMING_SNAKE_CASE` | `ADMIN_ROLES` |
| Interfaces | `IPascalCase` (prefixo I obrigatório) | `IUserData` |
| Types | `PascalCase` (sem I) | `AdminRole` |
| Funções | `camelCase` (iniciar com verbo) | `getUser()` |
| Composables | `use*` | `useAuth()` |
| Componentes Vue | `PascalCase` | `CbButton` |
| Arquivos TS/JS | `camelCase` | `useAuth.ts` |
| Pastas | `camelCase` | `composables/` |
| CSS classes | BEM + camelCase | `.cbButton__icon--solid` |

### CSS/Tema
- NUNCA cores hardcodadas — usar variáveis CSS do tema
- Prefixo de variáveis: `--[prefixo-projeto]-`
- Scoped CSS + BEM

### Vue SFC (ordem)
1. `<script setup>`
2. `<template>`
3. `<style scoped>`

### Script sections (ordem)
```
CONSTANTS → HELPERS LOCAIS → PROPS & EMITS → COMPOSABLES →
REACTIVE STATE → COMPUTED → METHODS → LIFECYCLE
```

### Git
- Commits: conventional commits em PT-BR
- Branch: `[prefix]/<gituser>/[PROJ]-<issue#>-[tipo]-<desc>`
- NUNCA `Co-Authored-By`
- SEMPRE push após commit

---

## Regras Invioláveis

1. Nunca `console.log` em produção — usar Logger
2. Nunca imports relativos — usar aliases
3. Nunca cores hardcodadas — usar variáveis de tema
4. Nunca `.forEach()` — usar `for...of`
5. Nunca trabalhar em main/develop
6. SEMPRE 3 opções (Alpha/Bravo/Charlie) antes de implementar
7. Gap Analysis SEMPRE como task final de features

---

## Documentação

- `CLAUDE.md` — Referência principal
- `docs/CODE_STYLE_GUIDE.md` — Estilo de código
- `docs/DOCUMENTATION_GUIDE.md` — Estrutura de docs
- `docs/JSDOC_GUIDE.md` — Comentários
- `docs/Workflow.md` — Fases de trabalho

---

*📅 Atualizado em*: [DD MMM AA]
*📋 Versão*: 1.0
