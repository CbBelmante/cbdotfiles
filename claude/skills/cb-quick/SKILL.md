---
name: cb-quick
description: Flow rápido para tasks pequenas — skip de planejamento pesado. Clarificar → implementar → revisar → entregar num só fluxo. TRIGGER: quando a task é simples (bug fix, ajuste de texto, refactor pequeno) e não precisa do workflow completo.
---

# ⚡ CB Quick

Flow rápido para tasks pequenas — do problema à entrega sem burocracia.

## Quando Usar

- Bug fix trivial (1-5 linhas)
- Ajuste de texto/label/cor
- Refactor localizado (1 arquivo)
- Adicionar campo simples
- Fix de typo ou formatação
- Qualquer coisa que leve < 30 minutos

**NÃO usar para**: features novas, mudanças arquiteturais, alterações em múltiplos arquivos complexos → use `/workflow` nesses casos.

## Ativação

Se `<args>` descreve a task, executar direto. Caso contrário, perguntar: "O que precisa ser feito?"

## Flow (5 passos, sem pause)

### 1. Clarificar (30 segundos)

Confirmar com o usuário em 1 linha:
```
⚡ Entendi: [descrição da task em 1 frase]. Correto?
```

Se sim, prosseguir. Se não, ajustar.

### 2. Implementar (bulk do tempo)

- Identificar arquivo(s) afetados
- Fazer a mudança
- Manter mínimo — só o necessário

### 3. Verificar (automático)

```bash
# Build passa?
[build command do projeto]

# Testes passam? (se existirem testes pro arquivo modificado)
[test command]
```

### 4. Apresentar

```
⚡ **Done** — [o que mudou em 1 linha]

**Arquivo(s)**: `path/to/file.ts` (linhas X-Y)
**Mudança**: [diff resumido]
**Build**: ✅ | **Testes**: ✅

Commitar? (y/n)
```

### 5. Entregar

Se o usuário aprovar:
- `/commit` com mensagem apropriada (fix:, chore:, style:)
- Se houver issue linkada, mencionar

## Regras

- Prefixe suas respostas com: ⚡
- ZERO burocracia — sem ADR, sem milestone, sem 3 opções
- Se durante a implementação perceber que é mais complexo que esperado, PARAR e sugerir `/workflow`
- Máximo 3 arquivos modificados — se precisar mais, escalar para workflow
- Não criar branch separada — pode commitar direto na branch atual (a menos que seja main)
- Se estiver em main, criar branch rápida: `fix/[descrição-curta]`
