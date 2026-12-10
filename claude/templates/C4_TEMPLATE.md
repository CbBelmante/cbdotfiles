# 🏗️ [Nome do Módulo/Sistema]

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-C4_MODEL-teal?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-1.0-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-COMPLETO-green?style=for-the-badge)

</div>

**[Descrição em 1-2 linhas do que este documento cobre]**

> 💡 **80% dos casos de uso** são cobertos nos Levels 1-3. Level 4 (Código) é para entender o "por que" das decisões.

---

## Level 1: Contexto

[Visão macro do sistema, atores e sistemas externos]

```
                      +-------------------------+
                      |  [Sistema Principal]    |
                      +-------------+-----------+
                                    |
              +---------------------+---------------------+
              |                                           |
     +--------v---------+                        +--------v---------+
     |   [Ator 1]       |                        |   [Ator 2]       |
     |   [Descrição]    |                        |   [Descrição]    |
     +---------+--------+                        +--------+---------+
               |                                          |
     +---------v------------------------------------------v--------+
     |                      [Sistema Externo]                      |
     +-------------------------------------------------------------+
```

[Explicação dos atores e suas interações com o sistema]

---

## Level 2: Containers

```
+-------------------------------------------------------------------+
|                      [Aplicação Principal]                        |
|                                                                   |
|  +------------------+  +------------------+   +---------------+   | 
|  |  [Módulo A]      |  |  [Módulo B]      |   |  [Módulo C]   |   |
|  |  (este doc)      |  |  (descrição)     |   |  (descrição)  |   |
|  +--------+---------+  +--------+---------+   +-------+-------+   |
|           |                      |                    |           |
+-----------+----------------------+--------------------+-----------+
            |                      |                    |
            v                      v                    v
+----------------------+   +---------------------+   +----------------------+
| [Serviço Externo 1]  |   | [Serviço Externo 2] |   | [Serviço Externo 3]  |
+----------------------+   +---------------------+   +----------------------+
```

**Transportes:**
- **[Transporte 1]** (principal): [descrição]
- **[Transporte 2]** (complementar): [descrição]

[Explicação de como os módulos se comunicam]

---

## Level 3: Componentes

Mapa de dependências entre todos os módulos do sistema:

```
+--------------------------------------------------------------------+
|                        PRESENTATION LAYER                          |
|                                                                    |
|  [Componente.vue]                                                  |
|    |-- [dependência 1]                                             |
|    +-- [dependência 2]                                             |
+--------------------------------------------------------------------+
|                        APPLICATION LAYER                           |
|                                                                    |
|  [composable.ts]                                                   |
|    |-- [dependência 1]                                             |
|    +-- [dependência 2]                                             |
+--------------------------------------------------------------------+
|                         DOMAIN LAYER                               |
|                                                                    |
|  [entity.ts]                                                       |
|  [store.ts]                                                        |
+--------------------------------------------------------------------+
|                      INFRASTRUCTURE LAYER                          |
|                                                                    |
|  [Repository.ts]                                                   |
|  [Service.ts]                                                      |
+--------------------------------------------------------------------+
```

### 3.1 [Nome do Componente/Composable]

**Arquivo:** `app/...`

**Por que existe:** [Justificativa]

[Detalhes técnicos relevantes]

### 3.2 [Próximo Componente]

**Arquivo:** `app/...`

**Por que existe:** [Justificativa]

[Detalhes técnicos]

### 3.N Presentation Layer -- Componentes Vue

[Contextos de uso dos componentes, diagrama ASCII mostrando onde aparecem]

---

## Level 4: Código

Trechos reais que fazem a arquitetura funcionar. Cada um explica o POR QUE.

### 4.1 [Nome do Padrão/Decisão]

```typescript
// [arquivo.ts] linhas XX-YY
[código real]
```

**Por que:** [Explicação da decisão por trás deste código]

### 4.2 [Próximo Padrão]

```typescript
// [arquivo.ts] linhas XX-YY
[código real]
```

**Por que:** [Explicação]

---

## Fluxo de Roteamento: [Nome do Fluxo]

Visão geral de como o input do usuário é roteado:

```
User action ([Componente].handleSubmit)
  |
  +-- [condição 1]
  |     |
  |     +-- [ação 1]
  |           +-- [detalhe]
  |
  +-- [condição 2]
        |
        +-- [ação 2]
              +-- [detalhe]
```

[Explicação das diferenças entre os caminhos]

---

## Fluxo Completo: [Nome do Caso de Uso]

Fluxo end-to-end de um caso de uso principal:

```
1. [Passo 1]
2. [Passo 2]
3.   --> [sub-passo]
4.     --> [sub-sub-passo]
5. [Passo N]
```

---

## Docs Relacionados

### Substituídos por este documento

| Documento | Motivo |
|-----------|--------|
| `[caminho]` | [Motivo da substituição] |

### Parcialmente substituídos

| Documento | O que permanece |
|-----------|-----------------|
| `[caminho]` | [O que ainda é relevante] |

### Complementares (sem sobreposição)

| Documento | Escopo |
|-----------|--------|
| `[caminho]` | [O que cobre] |

---

*📅 Criado em*: [DATA]
*📅 Última atualização*: [DATA]
*📋 Versão*: 1.0
*👥 Responsável*: [NOME]
*🏷️ Tags*: [arquitetura, c4, ...]
