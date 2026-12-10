---
name: cb-review-multi-lane
description: Review adversarial por mutação — prova que cada afirmação do PR está protegida quebrando-a de propósito e exigindo que o teste pegue. 6 eixos (regressão, não-regressão de quem não usa, ponta a ponta, custo, doc, convenções). Gera tabela de mutações com evidência arquivo:linha, não opinião. Ativa quando receber um PR pra revisar, quando avaliar trabalho de worker, quando o Cabo pedir review adversarial, ou quando a percepção indicar que um resultado precisa ser provado e não apenas lido.
when_to_use: Ativa quando receber um PR pra revisão adversarial, quando avaliar resultado de worker antes de relayar ao founder, quando o Cabo pedir pra provar que algo funciona, quando a descrição do PR fizer promessas de comportamento que precisam de prova por execução, ou quando a percepção indicar que um verde pode estar passando pelo motivo errado.
version: 1.1.0
appliesTo: controller
---

# Review adversarial por mutação

Complementa o `cb-code-review` (que é score + checklist) com **prova por
execução**: cada afirmação do PR é quebrada de propósito, e o teste que deveria
pegar TEM que pegar. Verde que sobrevive à mutação é decoração cara.

Nasce da doutrina do `cb-metodo` (contraprova como requisito, nunca repetir
worker sem verificar) e formaliza o processo em 6 eixos.

## Regras invioláveis

- NÃO commite, NÃO faça push, NÃO abra/feche issue ou PR, NÃO mergeie.
- ECONOMIA: não varra o repo inteiro, não leia arquivo fora do diff sem motivo
  nomeado no relatório. Testes sempre por caminho.
- Ao final, DESFAÇA toda mutação (`git checkout -- <arquivo>`) e prove com
  `git status --short` limpo — isso é parte da entrega.

## Ativação automática

Ao ativar, derive o contexto do estado atual do repo e do PR:

```bash
# Branch e base
BRANCH=$(git rev-parse --abbrev-ref HEAD)
BASE_REF=$(gh pr view --json baseRefName -q .baseRefName 2>/dev/null || echo "main")
HEAD_SHA=$(git rev-parse HEAD)

# Diff sob review
git diff ${BASE_REF}..HEAD --stat

# Testes do PR (arquivos de teste tocados ou que cobrem arquivos tocados)
git diff ${BASE_REF}..HEAD --name-only | grep -E "\.test\.|\.spec\."

# Docs relevantes (no diff ou referenciados)
git diff ${BASE_REF}..HEAD --name-only | grep -iE "\.md$|docs/"

# Convenções
find . -maxdepth 2 -name "CODE_STYLE*" -o -name "CONTRIBUTING*" -o -name ".eslintrc*" -o -name "eslint.config*" 2>/dev/null
```

Se algum dado não estiver disponível (ex: não é um PR, é review direto de
branch), adapte sem travar. O que importa é o diff e os testes.

## PASSO 0 — Baseline verde

Rode TODOS os testes do PR uma vez, sem mutação. Registre o resultado.

- Se algum já falha no head limpo → **ACHADO BLOQUEADOR** imediato. Esse teste
  fica desqualificado como evidência de mutação.
- Se algum é flaky (falha e passa em repetições) → registre como "não confiável".

## PASSO 1 — Derive as afirmações a mutar

A lista NÃO vem pronta — extraia do PR. Fontes, em ordem:

1. **Descrição do PR / ticket** — cada promessa de comportamento.
2. **Nomes dos testes novos** — cada `it("faz Y quando Z")` é uma afirmação.
3. **Guards e early returns** novos ou alterados.
4. **Fallbacks e compatibilidade** — código pra dados antigos, config anterior.
5. **Contratos compartilhados** — constantes, enums, mapas usados por mais de
   uma ponta (quem grava e quem lê). Atenção especial no Eixo 3.
6. **Flags e configurações** — qualquer flag que não pode subir ligada.
7. **Ordem e formato de saída** — colunas, campos, ordenação, chaves de i18n.

Para cada afirmação, escolha a mutação MÍNIMA e CIRÚRGICA:

| Tipo de afirmação | Mutação |
|---|---|
| "última/primeira ocorrência vence" | inverta (break/remova break) |
| "ausência devolve vazio/null" | devolva valor "vivo" plausível |
| "entrada malformada é pulada" | faça validação aceitar tudo |
| "fora do dicionário devolve null" | remova o guard |
| "contrato é fonte única" | mude prefixo/sufixo/chave — UMA por vez |
| "mapa deriva da fonte X" | troque entrada por literal divergente |
| "flag não sobe ligada" | flipe a flag |
| "fallback funciona" | quebre cada função do caminho, uma por vez |
| "ordem de saída é X" | inverta a ordem na geração |
| "condição de borda tratada" | mude `<` ↔ `<=`, `&&` ↔ `\|\|`, off-by-one |

Regras de qualidade:
- **UMA mutação por vez.** Restaure antes da próxima.
- A mutação tem que **compilar** e produzir comportamento errado plausível.
  Quebrar sintaxe não prova nada.
- Mutação no código de **PRODUÇÃO**, nunca no teste.

## PASSO 2 — Execute o loop, por afirmação

1. Aplique a mutação (registre arquivo:linha, o que virou o quê).
2. Rode o(s) teste(s) do caminho relevante.
3. Classifique o resultado.
4. Restaure com `git checkout -- <arquivo>` e confirme verde.

Classificação — use EXATAMENTE estes rótulos:

- **VERMELHO em `<teste::caso>`** — a afirmação está protegida. Registre o
  caso que pegou.
- **NÃO PROTEGIDO** — mutação compilou, comportamento mudou, testes seguem
  verdes. Isso é um **ACHADO**. Rode uma segunda vez pra descartar flake.
- **PROTEGIDO POR COMPILADOR** — mutação nem compila (tipagem pega). Proteção
  real, mas se o contrato for consumido por código não tipado ou serializado,
  não alcança lá.
- **MUTANTE EQUIVALENTE** — mutação não altera comportamento observável.
  Justifique em uma frase e escolha outra mutação.

## PASSO 3 — Os 6 eixos de análise

Eixos 1–3 se provam por mutação e comparação com a base.
Eixos 4–6 se provam por leitura dirigida com evidência arquivo:linha.

### EIXO 1 — O que existia não pode ter quebrado

Para cada função/módulo que o diff REMOVE ou REESCREVE: quem chamava antes, e o
comportamento é o mesmo hoje? Use `git show ${BASE_REF}:<arquivo>` pra comparar
caso a caso, incluindo bordas (vazio, null, campo ausente). Mudanças DECLARADAS
na descrição do PR não são achado — mas CONFIRME que são exatamente aquilo.

### EIXO 2 — Quem NÃO usa a feature nova não pode ser prejudicado

Geralmente o eixo mais importante. Verifique concretamente:

- Entrada sem nenhum traço da feature nova produz a mesma saída?
- Algum default EXISTENTE passou a incluir coisas novas?
- Constantes, larguras, chaves de tradução novas alteram algo existente?

Se não conseguir provar a não-regressão por teste existente: **"não provado
por teste"**.

### EIXO 3 — Funciona de verdade, ponta a ponta

Identifique as pontas do contrato (quem grava vs. quem lê) e siga um valor da
origem até a saída final. Existe teste que exercita as duas pontas? Se as duas
derivam do MESMO módulo, um teste ponta a ponta NÃO pega renomeação — só
snapshot do literal pega. Diga qual existe e se a proteção é real.

### EIXO 4 — Efeitos colaterais e custo

**Efeitos colaterais:**
- Escrita (banco, storage, cache), evento, webhook, notificação ou log novo
  onde antes não havia — ou que deixou de acontecer?
- Estado compartilhado (singleton, store) mutado? Ordem de efeitos mudou?
- Log novo carrega dado sensível?

**Custo computacional e financeiro:**
- I/O (query, HTTP, API paga) entrou DENTRO de loop? Fator: "antes 1 por
  relatório, agora 1 por linha → N×".
- Complexidade mudou de classe (O(n) → O(n²))?
- Payload/saída cresceu pra quem não usa a feature? (cruza com Eixo 2)

Para cada ponto: arquivo:linha, gatilho (por linha? por requisição?) e
multiplicador. Se não há impacto: **"sem impacto identificado"** por categoria.

### EIXO 5 — Documentação vs. código real

Para cada doc no diff e JSDoc/comentários tocados:

- Afirmação da doc descreve comportamento que o diff ALTEROU? Doc atualizada?
- Mudanças declaradas no PR aparecem na doc da área?
- Exemplos, assinaturas e formatos na doc batem com o código?
- Comentário no diff afirma algo que o código ao lado não faz?

Classifique: **DOC CONTRADIZ CÓDIGO** ou **DOC OMISSA**.

### EIXO 6 — Convenções de código

O novo tem que parecer que nasceu neste repo. Fonte da verdade:

1. Convenções ESCRITAS (style guide, CONTRIBUTING, ADRs, configs de lint).
   Regra escrita vence opinião — inclusive a sua.
2. Convenção IMPLÍCITA: como módulos análogos do repo resolvem o mesmo
   problema.

Verifique no diff:
- Nomenclatura segue o padrão dos vizinhos?
- Resolve problema que o repo já resolve de outro jeito?
- Estrutura: arquivo na pasta certa? Teste no formato dos existentes?
- Lint/format desligado sem justificativa?
- 🔴 **Referência datada dentro de arquivo de código?** (ver abaixo)

Classifique: **VIOLA CONVENÇÃO ESCRITA** (cite a regra) ou **DESTOA DO PADRÃO
DO REPO** (cite 2+ exemplos análogos).

#### A régua do CÓDIGO ATEMPORAL — cobre no diff, sempre

Ratificada pelo Cabo em 2026-09-09. **Arquivo de código não carrega referência
que envelhece.** Varra o diff — comentários, JSDoc/TSDoc, nomes de teste,
mensagens de erro, cabeçalhos de arquivo novo — por:

```
#<n> · <repo>#<n> · "PR #<n>" · "ADR NNNN" · D-NN · R-NN · O-NN · P-NN · TC-NN
```

Comando de partida (ajuste os prefixos ao repo, e **rode controle positivo**: o
mesmo padrão na base tem de devolver ocorrências — senão o seu regex está morto
e você vai reportar "limpo" sobre uma medição que não mediu nada):

```bash
git diff <base>...<head> -- <arquivos> \
  | grep -nE '^\+.*([a-z_]+#[0-9]+|ADR [0-9]{4}|\b[DROP]-[0-9]{2}\b|TC-[0-9]{2})'
```

**O critério não é a presença do identificador — é o PAPEL dele:**

| | |
| --- | --- |
| ⛔ **ACHADO** | aparece como **procedência/justificativa** — `// conforme ADR 0024 D-6, ticket #664`, `it('cumpre o TC-47')` |
| ✅ **passa** | é **DADO que o código processa** — regex de âncora, tabela de tipos, fixture de spec. É a função do arquivo, não um carimbo |
| ✅ **passa** | está no **corpo do PR, na mensagem de commit ou no pane** — ali rastro é o produto, e isso não é diff de código |

**Severidade:** desvio de convenção entra como **sugestão**, salvo se a
convenção escrita disser o contrário (regra geral do eixo). ⚠️ **Verifique a
direção da regra escrita antes de classificar** — há repositório cuja ADR
ratificada exige o OPOSTO (*"todo override carrega o porquê **e o ticket**"*).
Quando código e ADR divergirem, reporte a divergência como achado do **EIXO 5**
(documentação vs. código) e diga qual das duas o founder mandou valer. Não
classifique como violação sem saber qual régua está em vigor.

**Escopo:** cobre-se o que o diff **acrescenta**. Referência datada
pré-existente, fora do diff, é dívida de legado — **não é achado deste PR**, e
apontá-la como bloqueador é encomendar faxina que ninguém pediu.

## FORMATO DA RESPOSTA

1. **BASELINE**: resultado do Passo 0.
2. **TABELA DE MUTAÇÕES**: afirmação | mutação (arquivo:linha, o que virou o
   quê) | resultado (rótulo do Passo 2). Sem tabela, não há review.
3. **ACHADOS**, por severidade (bloqueador / alto / sugestão), cada um com
   arquivo:linha e CENÁRIO CONCRETO (entrada → saída errada).
4. **EIXO 2 em destaque**: veredito explícito sobre não-regressão, com evidência.
5. **EIXO 4 — efeitos e custo**: veredito por categoria, cada impacto com
   arquivo:linha, gatilho e multiplicador — ou "sem impacto identificado".
6. **EIXO 5 — documentação**: divergências ou "doc consistente com o código".
7. **EIXO 6 — convenções**: desvios ou "consistente com o repo". Desvio de
   convenção entra como sugestão, nunca bloqueador, salvo se a convenção
   escrita disser o contrário.
8. **O QUE NÃO CONSEGUI PROVAR**: um "não provado" honesto vale mais que um
   verde inventado.
9. `git status --short` final, provando que desfez tudo.

Não reporte "está tudo bem" sem a tabela de mutações. A evidência é a entrega.
