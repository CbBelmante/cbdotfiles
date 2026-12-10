# Workflow - Referência Rápida

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-WORKFLOW-yellow?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-6.0-blue?style=for-the-badge)
![Linguagem](https://img.shields.io/badge/Linguagem-Universal-orange?style=for-the-badge)

</div>

> **📌 Este é o documento central do workflow.** Todos os demais arquivos (AGENT_RULES.md, CLAUDE.md, .claude/rules/) DEVEM referenciar este documento para definições de tiers, fases, agentes e regras. Não duplique — referencie.

---

> **DOCUMENTAÇÃO = CONTRATO | CÓDIGO = CONSTRUÇÃO | GAP ANALYSIS = VISTORIA**
>
> Tudo que será implementado DEVE estar documentado primeiro.
> O código é a materialização do contrato. O Gap Analysis garante que ambos estão alinhados.

## Visão Geral do Workflow

O workflow segue um fluxo estruturado em **6 fases obrigatórias**:

```
PLANEJAMENTO → DOCUMENTAÇÃO → CONSULTA ESPECIALISTA → IMPLEMENTAÇÃO → GAP ANALYSIS → SELO QUALIDADE
```

---

## Classificação de Complexidade (Tiers)

Nem toda tarefa exige o workflow completo. Classifique a solicitação ANTES de agir:

| Tier | Quando | Processo | Exemplo |
|------|--------|----------|---------|
| **Quick** | CSS fix, 1-5 linhas, tweak, análise | Direto, sem overhead | "abaixe 16px", "mude a cor" |
| **Task** | Bug fix, feature pequena (1-3 arquivos) | Branch + agente especializado | "corrija validação", "adicione filtro" |
| **Feature** | Feature nova, mudança arquitetural | Workflow completo (6 fases abaixo) | "sistema de notificações" |

### Regra de classificação
- Na dúvida entre Quick e Task → Quick
- Na dúvida entre Task e Feature → Task
- O workflow completo das 6 fases (diagrama abaixo) aplica-se ao tier **Feature**

---

## Fluxo Completo (Tier Feature)

```mermaid
flowchart TD
    INICIO(["**INÍCIO**"])

    subgraph PLANEJAMENTO["🗓️ FASE 1: PLANEJAMENTO"]
        PRD["**Criar PRD**\nO que será feito + Por que"]
        MILESTONE["**Milestone**\nPlano de execução"]
    end

    subgraph DOCUMENTACAO["📝 FASE 2: DOCUMENTAÇÃO"]
        ADR["**ADR**\nDecisões arquiteturais"]
        RFC["**RFC**\n(se infra/plataforma)"]
        PM["**agent-project-manager**\nQuebrar Milestone em Tasks"]
        GITHUB1["**agent-github**\nOrganizar Issues no projeto"]
    end

    subgraph CONSULTA["🤝 FASE 3: CONSULTA ESPECIALISTA"]
        OPTIONS{"**3 Opções**\nAlpha / Bravo / Charlie"}
        DISCUSS["**Discussão e Escolha**\nConvergir com o usuário"]
    end

    subgraph IMPLEMENTACAO["⚙️ FASE 4: IMPLEMENTAÇÃO"]
        BRANCH["**Criar Branch**\nPadrao do time"]
        IMPL["**Agentes Especializados**\nagent-frontend, agent-backend, etc."]
    end

    subgraph GAP["🔍 FASE 5: GAP ANALYSIS"]
        REVIEWER["**agent-code-reviewer**\nCodigo vs Documentacao"]
        REPORT["**Report**\nScore 0-100 + Gaps"]
        SCORE{"**Score >= 80?**"}
        FIX["**Corrigir Issues + Gaps**"]
    end

    subgraph SELO["🏅 FASE 6: SELO QUALIDADE"]
        SELO_CHECK["**Validacao Final**\nDocs vs Codigo convergem"]
        GITHUB2["**agent-github**\nCommit + Push + PR"]
        FIM([**FIM**])
    end

    %% Fluxo principal
    INICIO --> PRD
    PRD --> MILESTONE
    MILESTONE --> ADR
    ADR -.-> RFC
    ADR --> PM
    PM --> GITHUB1
    GITHUB1 --> OPTIONS

    GAP_CHECK -- "Docs desatualizados" -.-> FIX_DOCS
    GAP_CHECK -- "Código não atende" -.-> FIX_CODE
    FIX_DOCS -.-> COMPARE
    FIX_CODE -.-> COMPARE

    DISCUSS --> BRANCH
    BRANCH --> IMPL
    IMPL --> REVIEWER
    REVIEWER --> REPORT
    REPORT --> SCORE

    SCORE -- "✅ Sim" --> SELO_CHECK
    SCORE -- "❌ Não" --> FIX
    FIX --> REVIEWER

    SELO_CHECK --> GITHUB2
    GITHUB2 --> FIM

    %% Estilos
    style PRD fill:#f5e6c8,stroke:#c9a96e,color:#333
    style MILESTONE fill:#e6d0f5,stroke:#b088d4,color:#333
    style ADR fill:#e6d0f5,stroke:#b088d4,color:#333
    style RFC fill:#e6d0f5,stroke:#b088d4,color:#333
    style PM fill:#f5f0c8,stroke:#d4c96e,color:#333
    style GITHUB1 fill:#f5f0c8,stroke:#d4c96e,color:#333
    style OPTIONS fill:#f5f0c8,stroke:#d4c96e,color:#333
    style DISCUSS fill:#f5e6c8,stroke:#c9a96e,color:#333
    style BRANCH fill:#d4e6b5,stroke:#8cb369,color:#333
    style IMPL fill:#c8d4f5,stroke:#6e88d4,color:#333
    style REVIEWER fill:#f5e6c8,stroke:#c9a96e,color:#333
    style REPORT fill:#f5e6c8,stroke:#c9a96e,color:#333
    style SCORE fill:#f5f0c8,stroke:#d4c96e,color:#333
    style FIX fill:#f5c8c8,stroke:#d46e6e,color:#333
    style SELO_CHECK fill:#c8f5c8,stroke:#6ed46e,color:#333
    style GITHUB2 fill:#c8d4f5,stroke:#6e88d4,color:#333
    style INICIO fill:#4CAF50,stroke:#388E3C,color:#fff
    style FIM fill:#4CAF50,stroke:#388E3C,color:#fff

    style PLANEJAMENTO fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
    style DOCUMENTACAO fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
    style CONSULTA fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
    style IMPLEMENTACAO fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
    style GAP fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
    style SELO fill:#1a1a2e,stroke:#e6c86e,color:#e6c86e
```

---

## Legenda das Fases

| Fase | Descrição |
|------|-----------|
| **1. Planejamento** | PRD (o que/por que) + Milestone (plano de execução) |
| **2. Documentação** | ADR (decisões arquiteturais) + RFC (se infra/plataforma) + quebra em tasks/issues |
| **3. Consulta Especialista** | 3 opções (Alpha/Bravo/Charlie) + discussão + aprovação do usuário |
| **4. Implementação** | Branch + agentes especializados executam |
| **5. Gap Analysis** | agent-code-reviewer compara código vs docs. Score 0-100. Loop de correção até convergência |
| **6. Selo Qualidade** | Score >= 80 + docs e código convergem + commit/push/PR |

---

## Notas Importantes

- **Ticket obrigatório**: TODO trabalho PRECISA de ticket/issue, sem exceção
- **Documentação primeiro**: SEMPRE documentar ANTES de implementar. Documentação é o contrato
- **Consulta especialista**: SEMPRE consultar agentes relevantes ANTES de implementar
- **3 Opções**: Obrigatório para todos os tiers. Ver seção [Protocolo das 3 Opções](#-protocolo-das-3-opções) abaixo
- **Gap Analysis**: Obrigatório para tier **Feature** (score >= 80, SELO mínimo Prata). Para Task, code review recomendado

---

## 💡 Protocolo das 3 Opções

Obrigatório para **todos os tiers** (Quick, Task, Feature). Para TODA solicitação de implementação:

### 1. Análise do Contexto

```markdown
## 📝 ANÁLISE:
> - Situação atual do código/feature
> - Arquivos e componentes relevantes
> - Impactos no projeto
> - Riscos identificados
```

### 2. Três Alternativas

```markdown
## 💡 Opção Alpha: [Nome]
> **Descrição**: [Abordagem detalhada]
>
> **Prós**:
> - Vantagem 1
> - Vantagem 2
>
> **Contras**:
> - Desvantagem 1
> - Desvantagem 2
>
> **Complexidade**: [Baixa/Média/Alta]
> **Impacto no Projeto**: [Análise]

## 💡 Opção Bravo: [Nome]
> [Mesmo formato]

## 💡 Opção Charlie: [Nome]
> [Mesmo formato]
```

### 3. Recomendação Fundamentada

```markdown
## ⭐ RECOMENDAÇÃO:
> **Opção sugerida**: [Alpha/Bravo/Charlie]
>
> **Justificativa**:
> - Razão principal
> - Benefício para o projeto
> - Alinhamento com padrões
>
> **Considerações**:
> - Ponto de atenção 1
> - Ponto de atenção 2

Aguardando aprovação para prosseguir.
```

---

## 📄 Quando Criar Cada Documento

Critérios do DELPHOS Documentation Playbook para decidir quais documentos criar:

### Vinculados ao Tier Feature

| Documento | Quando Criar | Critério |
|-----------|-------------|----------|
| **PRD** | Funcionalidade voltada ao usuário com >= 5 tickets | Define o que será feito e por que. Granularidade: um PRD por funcionalidade/capacidade, NÃO por ticket. Timing: antes de iniciar o primeiro ticket do escopo |
| **Milestone** | Funcionalidade voltada ao usuário com >= 5 tickets | Plano de execução com tasks, fases, critérios de aceite e Gap Analysis. Acompanha o PRD |

### Independentes do Tier (disparados pela natureza da mudança)

| Documento | Quando Criar | Critério |
|-----------|-------------|----------|
| **ADR** | Decisão com alternativas reais | Registra qual decisão foi tomada e por que. Pode ocorrer em qualquer tier |
| **RFC** | Qualquer mudança na infraestrutura de produção. Sem exceções | Propõe mudança técnica significativa. Pode ocorrer em qualquer tier |
| **CHANGELOG** | A cada PR para main | Registro incremental de mudanças. Aplica-se a todos os tiers |

#### Tabela de Decisão: RFC é necessário?

| Tipo de Mudança | RFC? |
|---|---|
| Troca ou upgrade de modelo LLM | ✅ SIM |
| Novo serviço Docker em produção | ✅ SIM |
| Migração de banco em produção | ✅ SIM |
| Mudança de configuração em serviços rodando | ✅ SIM |
| Mudança apenas em código (sem infraestrutura) | ❌ NÃO |
| Novo endpoint em serviço existente | ❌ NÃO |

### Árvore de Decisão

```
Funcionalidade voltada ao usuário com >= 5 tickets?
  ├── Sim → PRD obrigatório + Milestone obrigatória
  └── Não → PRD e Milestone não se aplicam

Independente do tier:
  ├── Decisão com alternativas reais? → ADR obrigatório
  ├── Muda infraestrutura de produção? → RFC obrigatório
  └── PR para main? → CHANGELOG obrigatório
```

### Regra de Fundamentação (DELPHOS)

Todo threshold ou magic number em documentos DEVE ter:
- **Evidência**: Dado, benchmark, ou referência que justifica o valor
- **OU declaração explícita**: "Valor arbitrário — será ajustado após X iterações"
- **NUNCA**: Número solto sem explicação

---

## 🤖 Agentes por Fase

### Fase 1: Planejamento
| Agente | Responsabilidade |
|--------|-----------------|
| Maestro | Criar PRD com escopo e critérios de aceite |

### Fase 2: Documentação
| Agente | Responsabilidade |
|--------|-----------------|
| `agent-architecture` | Criar Milestone + ADR. DEVE salvar em arquivos seguindo DOCUMENTATION_GUIDE |
| `agent-project-manager` | Quebrar Milestone em Tasks/Issues. DEVE usar acentuação correta |
| `agent-github` | Organizar Issues no projeto GitHub |

### Fase 3: Consulta Especialista
| Agente | Responsabilidade |
|--------|-----------------|
| Maestro | Apresentar 3 opções (Alpha/Bravo/Charlie) e aguardar aprovação |
| Agentes especializados | Consultados conforme domínio da decisão |

### Fase 4: Implementação (por Issue)
| Agente | Responsabilidade |
|--------|-----------------|
| `agent-frontend` | Implementação frontend (componentes, UI/UX) |
| `agent-backend` | Implementação backend (APIs, services, lógica) |
| `agent-database` | Operações de banco de dados |
| `agent-api-designer` | Design e documentação de APIs |
| `agent-security` | Segurança e compliance |
| `agent-devops` | CI/CD, infraestrutura, deployment |
| `agent-documentation` | Documentação técnica |
| `agent-testing` | Testes (após implementação) |

### Fase 5: Gap Analysis
| Agente | Responsabilidade |
|--------|-----------------|
| `agent-code-reviewer` | Comparar código vs documentação, score 0-100 |
| `agent-architecture` | Validar decisões arquiteturais vs ADR |
| `agent-testing` | Validar cobertura de testes vs critérios |

### Fase 6: Selo Qualidade
| Agente | Responsabilidade |
|--------|-----------------|
| `agent-code-reviewer` | Score final >= 80 |
| `agent-github` | Commit + Push + Open PR |

---

## Regras Críticas

| # | Regra | Descrição |
|---|-------|-----------|
| **1** | Use Agentes | OBRIGATÓRIO usar agentes especializados |
| **2** | Ticket Obrigatório | TODO trabalho precisa de ticket/issue |
| **3** | Testes ao Finalizar | Testes APÓS implementação, antes de fechar |
| **4** | Git Flow | NUNCA trabalhar em main/develop |
| **5** | Database Approval | Mudanças DB precisam aprovação |
| **6** | No Shortcuts | Resolver problemas completamente |
| **7** | No Bugs Behind | Todo bug deve ser corrigido/tracked |
| **8** | Task Approval | NÃO fechar sem aprovação dev |
| **9** | Limite de Linhas | Máximo **1700 linhas** por arquivo. Acima de 1200: planejar split. Acima de 1700: split obrigatório |
| **10** | Sem console.log | NUNCA usar console.log/error/warn/debug em produção. Usar Logger framework. Exceção: arquivos de teste |

---

## Regras de Qualidade para Artefatos

Regras obrigatórias para TODOS os artefatos gerados por agentes (ADRs, Milestones, Issues, documentos).

### Persistência de Artefatos

| Regra | Descrição |
|-------|-----------|
| **Salvar em arquivo** | Agentes DEVEM salvar artefatos em arquivos no projeto, NUNCA apenas retornar no output |
| **Local correto** | Docs do projeto vão em `docs/` |
| **Seguir DOCUMENTATION_GUIDE** | ANTES de criar qualquer documento, ler `docs/DOCUMENTATION_GUIDE.md` e seguir: badges, nomenclatura, footer, prioridades |

### Localização de Documentos

| Tipo | Local |
|------|-------|
| ADRs do projeto | `docs/architecture/ADRs/` |
| Guias de arquitetura (C4) | `docs/architecture/Guides/` |
| PRDs | `docs/architecture/PRDs/` |
| Milestones do projeto | `docs/milestones/` |

### Idioma e Acentuação

| Regra | Descrição |
|-------|-----------|
| **Acentuação correta** | Se o projeto usa português, TODOS os artefatos DEVEM ter acentuação correta (não "nao", sim "não") |
| **Consistência** | Issues no GitHub, bodies de PRs, ADRs, milestones -- tudo segue a mesma regra de idioma |
| **Revisão obrigatória** | Maestro DEVE revisar acentuação antes de considerar a task completa |

### Labels Obrigatórias em Issues

Toda issue criada no GitHub DEVE ter labels pertinentes. Mínimo: **prioridade + tamanho + área**.

| Categoria | Labels disponíveis |
|-----------|--------------------|
| **Prioridade** | `priority: critical`, `priority: high`, `priority: medium`, `priority: low` |
| **Tamanho** | `size: XS`, `size: S`, `size: M`, `size: L`, `size: XL`, `size: XXL` |
| **Área** | `frontend`, `backend`, `infrastructure`, `composable`, `entity`, `repository`, `testing`, `i18n` |
| **Status** | `status: backlog`, `status: in progress`, `status: review`, `status: done` |
| **Tipo** | `task`, `feature`, `bug` (já vem do template) |

### Checklist de Documentos (obrigatório)

Antes de finalizar qualquer documento:
- [ ] Badges no topo (Tipo, Versão, Status)
- [ ] Descrição em 1-2 linhas
- [ ] Acentuação correta em português
- [ ] Metadados no rodapé (data, versão, responsável, tags)
- [ ] Salvo no diretório correto do projeto

---

*📅 Criado em*: 11 MAR 26
*📋 Versão*: 1.0
*👥 Responsável*: CbBelmante
*🏷️ Tags*: [workflow, quick-reference, tiers, complexidade]
