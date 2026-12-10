---
name: create-issue
description: Criar issue no GitHub seguindo os templates do projeto. TRIGGER: quando o usuário pedir para criar ticket/issue, quando quebrar milestone em tasks, ou quando identificar um bug que precisa ser registrado.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob
argument-hint: <tipo> <título> [descrição]
---

# Create Issue

1. Descubra os templates disponíveis lendo os arquivos em:
   - @../../.github/ISSUE_TEMPLATE/

2. Consulte @../../CLAUDE.md e @../../README.md para descobrir:
   - Padrão de nomenclatura de issues (prefixo, formato do título)
   - Padrão de branches

3. Se existir, consulte o guia de labels do projeto em `docs/` para labels disponíveis e obrigatórias

4. Se $ARGUMENTS contém tipo e título:
   - Identificar o tipo (task/feature/bug) do $ARGUMENTS
   - Usar o template correspondente
   - Preencher com as informações fornecidas
   - Atribuir labels adequadas
   - Criar a issue com `gh issue create`

5. Se $ARGUMENTS está vazio:
   - Perguntar ao usuário: tipo, título, descrição, prioridade, tamanho, área

6. Se é sub-issue de uma feature/épico (chamado pelo `/decompose` ou pelo usuário):

   a) **Herdar campos do pai** — buscar a issue pai:
      ```bash
      gh issue view PARENT --json number,title,labels,assignees,milestone,body
      ```
      - Labels: herdar `type:*`, `priority:*`, `company:*` do pai; adicionar labels específicas da subtask (`area:*`, `size:*`)
      - Assignees: herdar do pai (a menos que o usuário especifique diferente)
      - Milestone: herdar do pai

   b) **Título**: usar o formato `[Sub] Título da subtask` (ou o padrão definido no CLAUDE.md do projeto)

   c) **Body**: usar o template task.md como base, preenchendo:
      - **Objetivo**: escopo específico desta subtask
      - **Arquivos envolvidos**: listar caminhos relevantes
      - **Critérios de aceite**: específicos desta subtask
      - **Dependências**: referenciar outras sub-issues se houver (ex: "Depende de #NNN")
      - **Issue pai**: linha `Parent: #NNN` no final do body

   d) **Criar via gh CLI**:
      ```bash
      gh issue create \
        --title "título" \
        --body "body" \
        --label "label1,label2" \
        --assignee "usuario" \
        --milestone "nome-do-milestone"
      ```

   e) **Vincular como sub-issue** (usar MCP se disponível, senão gh CLI):
      ```bash
      # Via gh CLI:
      gh api --method POST repos/OWNER/REPO/issues/PARENT/sub_issues \
        -F sub_issue_id=CHILD_ID
      ```
      Se o MCP `github-projects` estiver disponível, usar `create_sub_issue` em vez do gh CLI.

   f) **Confirmar**: número da sub-issue criada, URL e labels aplicadas

7. Confirmar URL da issue criada e labels aplicadas
