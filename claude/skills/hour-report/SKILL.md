---
name: hour-report
description: Gera relatório de horas/trabalho realizado com base nos commits de um período. Resumo curto e funcional sem jargões técnicos. Usar quando pedir relatório, resumo do dia, horas trabalhadas, ou o que foi feito.
user-invocable: true
disable-model-invocation: false
allowed-tools: Bash, Read, AskUserQuestion
argument-hint: "[período: hoje, ontem, semana, mês, data específica YYYY-MM-DD]"
---

# Relatório de Horas / Trabalho

Gera relatório do trabalho realizado com base nos commits do Git.
O relatório tem DUAS seções: resumo do trabalho por dia e quadro de horas.

## Etapa 1: Definir Período

Se o argumento foi fornecido, interpretar:
- `hoje` → --after de hoje 00:00
- `ontem` → --after de ontem 00:00, --before de hoje 00:00
- `semana` → --after de segunda passada
- `mês` ou `mes` → mês corrente (01 até hoje)
- `YYYY-MM` → mês inteiro (ex: 2026-07 → julho)
- `YYYY-MM-DD` → dia específico
- `YYYY-MM-DD..YYYY-MM-DD` → intervalo explícito

Se NÃO forneceu argumento, perguntar ao usuário qual período deseja.

## Etapa 2: Definir Repositório

SEMPRE perguntar ao usuário em qual repositório quer o relatório.
Listar os repos Git encontrados no workspace (diretório atual e irmãos):

```bash
WORKSPACE_DIR="$(dirname "$(pwd)")"
for dir in "$WORKSPACE_DIR"/*/; do
  if [ -d "$dir/.git" ]; then
    basename "$dir"
  fi
done
```

Apresentar a lista e perguntar qual(is) repo(s) usar.
Se o usuário já indicou o repo no pedido, usar sem perguntar.

Rodar `git log` com timestamps completos:
```bash
git log --all --author="$(git config user.name)\|$(git config user.email)" --format="%ai %s" --after="INICIO" --before="FIM" | sort
```

**IMPORTANTE**: usar `--format="%ai %s"` (com hora e timezone), NÃO `--date=short`.
Os horários dos commits são essenciais para o quadro de horas.

## Etapa 3: Gerar Relatório — Resumo do Trabalho

### Regras:
- Uma FRASE CORRIDA por dia — NÃO é lista de bullets
- Cada dia numa linha: `DD/MM/YYYY    DIA.    frase do que foi feito`
- Dias sem commits: `DD/MM/YYYY    DIA.    -`
- Sem jargões técnicos — sem nomes de funções, variáveis, arquivos ou componentes
- Foco no QUE foi feito — não COMO
- Verbos de ação — Criado, Corrigido, Adicionado, Ajustado, Melhorado
- Agrupar commits relacionados do mesmo dia numa frase única separada por vírgulas
- Ignorar merges e commits de bump/chore triviais
- Português com acentuação correta
- TODOS os dias do período aparecem (inclusive fins de semana e dias sem trabalho)

### Dias da semana (abreviações):
SEG. TER. QUA. QUI. SEX. SÁB. DOM.

### Formato:

```
## Relatório de Trabalho — Julho/2026

### nome-do-repo

01/07/2026    QUA.    Renomeado todo o código de português para inglês, consolidadas as migrações do banco e criado sistema completo de permissões
02/07/2026    QUI.    -
03/07/2026    SEX.    Migrado estilos visuais e padronizado nomenclatura, separada autenticação em 3 camadas
04/07/2026    SÁB.    -
05/07/2026    DOM.    -

### Total: X commits em 1 repositório
```

### Exemplos de tradução:

| Commit técnico | Relatório |
|----------------|-----------|
| feat(eventAppointment): PreviousEventViewer | Criado visualizador de histórico de atendimentos |
| fix(eventPanelCard): focus ring pastMode | Ajustado visual dos cards em modo de leitura |
| refactor(mocks): centralizar DEV_MOCKS_ENABLED | (ignorar — refatoração interna) |
| chore: bump vlcomponents | (ignorar — manutenção) |

## Etapa 4: Gerar Quadro de Horas

Usar os HORÁRIOS REAIS dos commits para montar o quadro de entrada/saída.

### Padrão de horários do usuário (horas extras):
- **SEG, QUA, SEX**: começa às 17:00
- **DOM**: começa entre 19:00 e 19:45 (usar 19:00 como padrão)
- **TER, QUI, SÁB**: SEM horas extras → marcar "-"

### Regra da madrugada:
Commits na madrugada (antes das 05:00) CONTAM COMO SESSÃO DO DIA ANTERIOR.
Exemplo: último commit às 02:30 do dia 11/07 → pertence à sessão do dia 10/07.

### Como montar:
1. Agrupar commits por sessão (dia de início → madrugada do dia seguinte)
2. Horário de INÍCIO: usar o padrão do dia da semana (17:00 ou 19:00)
3. Horário de FIM: usar o timestamp do ÚLTIMO commit da sessão (arredondar pra cima 5 min)
4. Se TER, QUI ou SÁB tem commits noturnos, é exceção — perguntar ao usuário se inclui

### Formato do quadro:

```
DD/MM/YYYY HH:MM    DD/MM/YYYY HH:MM
```

Quando a sessão cruza a meia-noite, o fim é no dia seguinte:
```
03/07/2026 17:00    04/07/2026 00:20
```

Dias sem sessão (TER/QUI/SÁB ou sem commits noturnos) não aparecem no quadro.

### Exemplo completo:

```
01/07/2026 17:00    01/07/2026 21:00
03/07/2026 17:00    04/07/2026 00:20
06/07/2026 17:00    07/07/2026 00:10
08/07/2026 17:00    08/07/2026 22:40
10/07/2026 17:00    11/07/2026 02:30
11/07/2026 19:00    11/07/2026 20:00
```

Ao final, informar: **X sessões, ~Y horas no período.**

## Regras Gerais

- SEMPRE perguntar período se não fornecido
- NUNCA buscar repos irmãos sem o usuário pedir
- NUNCA incluir hashes de commit
- NUNCA mencionar nomes de arquivos, funções ou variáveis
- NUNCA incluir merges
- NUNCA usar formato de lista com bullets no resumo — é FRASE CORRIDA por dia
- SEMPRE listar todos os dias do período (inclusive sem trabalho = "-")
- SEMPRE usar timestamps completos dos commits para o quadro de horas
- Se não houver commits: "Nenhum trabalho registrado no período."
