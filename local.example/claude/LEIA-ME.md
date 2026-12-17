# Camada local do Claude Code

Espelha `claude/` e **nao vai pro git**. Serve para o que nao pode ser publico:
skill, agent, guide ou template que carregue nome de cliente, documento, numero
de conta ou nome de pessoa real.

```
local/claude/skills/<nome>/SKILL.md
local/claude/agents/<nome>.md
local/claude/guides/<nome>.md
local/claude/templates/<nome>.md
```

O modulo `claude-config` do instalador, no modo **merge**, cria o symlink
dessas junto com as de `claude/`. No modo **override** elas ficam de fora.
