# 🏷️ Labels Guide

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-GUIA-green?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-1.0-blue?style=for-the-badge)

</div>

**Referência de todas as labels disponíveis no repositório. Toda issue DEVE ter no mínimo: prioridade + tamanho + área.**

---

## 📋 Índice

1. [Status](#-status)
2. [Priority](#-priority)
3. [Type](#-type)
4. [Size](#-size)
5. [Área](#-área)
6. [Especiais](#-especiais)
7. [Regras de Uso](#-regras-de-uso)

---

## 🚦 Status

Ciclo de vida da issue.

| Label | Cor | Descrição |
|-------|-----|-----------|
| `status: backlog` | ![#E0E0E0](https://placehold.co/15x15/E0E0E0/E0E0E0.png) `#E0E0E0` | No backlog, ainda não iniciada |
| `status: in progress` | ![#0e8a16](https://placehold.co/15x15/0e8a16/0e8a16.png) `#0e8a16` | Em andamento |
| `status: review` | ![#fbca04](https://placehold.co/15x15/fbca04/fbca04.png) `#fbca04` | Em revisão (PR aberto) |
| `status: blocked` | ![#e11d21](https://placehold.co/15x15/e11d21/e11d21.png) `#e11d21` | Bloqueado por dependência |
| `status: done` | ![#0E8A16](https://placehold.co/15x15/0E8A16/0E8A16.png) `#0E8A16` | Concluído |

---

## 🔴 Priority

Nível de urgência. **Obrigatório em toda issue.**

| Label | Cor | Descrição |
|-------|-----|-----------|
| `priority: critical` | ![#B60205](https://placehold.co/15x15/B60205/B60205.png) `#B60205` | Bloqueia tudo, resolver imediatamente |
| `priority: high` | ![#D93F0B](https://placehold.co/15x15/D93F0B/D93F0B.png) `#D93F0B` | Alta prioridade, resolver nesta sprint |
| `priority: medium` | ![#FBCA04](https://placehold.co/15x15/FBCA04/FBCA04.png) `#FBCA04` | Média prioridade, planejar para breve |
| `priority: low` | ![#0E8A16](https://placehold.co/15x15/0E8A16/0E8A16.png) `#0E8A16` | Baixa prioridade, quando houver tempo |

---

## 📦 Type

Natureza do trabalho.

| Label | Cor | Descrição |
|-------|-----|-----------|
| `type: feature` | ![#A2D2FF](https://placehold.co/15x15/A2D2FF/A2D2FF.png) `#A2D2FF` | Nova funcionalidade |
| `type: bug` | ![#D73A4A](https://placehold.co/15x15/D73A4A/D73A4A.png) `#D73A4A` | Correção de bug |
| `type: chore` | ![#FEF2C0](https://placehold.co/15x15/FEF2C0/FEF2C0.png) `#FEF2C0` | Manutenção, config, CI/CD |
| `type: docs` | ![#0075CA](https://placehold.co/15x15/0075CA/0075CA.png) `#0075CA` | Documentação |
| `type: refactor` | ![#7F8C8D](https://placehold.co/15x15/7F8C8D/7F8C8D.png) `#7F8C8D` | Refatoração sem mudar comportamento |
| `type: test` | ![#9B59B6](https://placehold.co/15x15/9B59B6/9B59B6.png) `#9B59B6` | Testes |

---

## 📏 Size

Estimativa de esforço. **Obrigatório em toda issue.**

| Label | Cor | Estimativa |
|-------|-----|------------|
| `size: XS` | ![#C2E0C6](https://placehold.co/15x15/C2E0C6/C2E0C6.png) `#C2E0C6` | 1-5 linhas, trivial |
| `size: S` | ![#C2E0C6](https://placehold.co/15x15/C2E0C6/C2E0C6.png) `#C2E0C6` | 1 arquivo, simples |
| `size: M` | ![#FEF2C0](https://placehold.co/15x15/FEF2C0/FEF2C0.png) `#FEF2C0` | 2-3 arquivos, moderado |
| `size: L` | ![#F9D0C4](https://placehold.co/15x15/F9D0C4/F9D0C4.png) `#F9D0C4` | 4-6 arquivos, complexo |
| `size: XL` | ![#E99695](https://placehold.co/15x15/E99695/E99695.png) `#E99695` | 7+ arquivos, muito complexo |
| `size: XXL` | ![#D93F0B](https://placehold.co/15x15/D93F0B/D93F0B.png) `#D93F0B` | Feature inteira, épico |

---

## 🎯 Área

Domínio técnico afetado. **Obrigatório em toda issue (pelo menos 1).**

| Label | Cor | Descrição |
|-------|-----|-----------|
| `frontend` | ![#7057ff](https://placehold.co/15x15/7057ff/7057ff.png) `#7057ff` | Componentes, UI/UX, páginas |
| `backend` | ![#0075ca](https://placehold.co/15x15/0075ca/0075ca.png) `#0075ca` | APIs, services, lógica de negócio |
| `infrastructure` | ![#1D76DB](https://placehold.co/15x15/1D76DB/1D76DB.png) `#1D76DB` | CI/CD, deploy, config |
| `composable` | ![#BFD4F2](https://placehold.co/15x15/BFD4F2/BFD4F2.png) `#BFD4F2` | Vue composables |
| `entity` | ![#D4C5F9](https://placehold.co/15x15/D4C5F9/D4C5F9.png) `#D4C5F9` | Entidades e tipos de domínio |
| `testing` | ![#d4c5f9](https://placehold.co/15x15/d4c5f9/d4c5f9.png) `#d4c5f9` | Testes |
| `i18n` | ![#bfd4f2](https://placehold.co/15x15/bfd4f2/bfd4f2.png) `#bfd4f2` | Internacionalização |
| `architecture` | ![#d93f0b](https://placehold.co/15x15/d93f0b/d93f0b.png) `#d93f0b` | Decisões arquiteturais |

---

## ⭐ Especiais

Labels de workflow e organização.

| Label | Cor | Descrição |
|-------|-----|-----------|
| `task` | ![#d876e3](https://placehold.co/15x15/d876e3/d876e3.png) `#d876e3` | Tier Task (template automático) |
| `feature` | ![#0075ca](https://placehold.co/15x15/0075ca/0075ca.png) `#0075ca` | Tier Feature (template automático) |
| `sub-issue` | ![#ededed](https://placehold.co/15x15/ededed/ededed.png) `#ededed` | Sub-issue de uma feature/épico |

---

## 📐 Regras de Uso

### Obrigatório em TODA issue
- **1 prioridade** (`priority: *`)
- **1 tamanho** (`size: *`)
- **1+ área** (`frontend`, `backend`, etc.)

### Recomendado
- **1 status** (`status: *`) — atualizar conforme progresso
- **1 type** (`type: *`) — natureza do trabalho

### Umbrella Issues (Tier Feature)
- Label `feature` + labels de área
- Tasks filhas recebem `sub-issue` + `task`

### Exemplo completo de labels numa task
```
task, sub-issue, priority: high, size: S, frontend, status: backlog
```

---

*📅 Criado em*: 11 MAR 26
*📅 Última atualização*: 11 MAR 26
*📋 Versão*: 1.0
*👥 Responsável*: CbBelmante
*🏷️ Tags*: [labels, github, workflow, organização]
