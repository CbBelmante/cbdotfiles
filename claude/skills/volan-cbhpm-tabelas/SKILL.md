---
name: volan-cbhpm-tabelas
description: O roteiro guiado para adicionar ou atualizar uma tabela de procedimentos (CBHPM) no Volan legado — gerando o JSON na Área de Administrador do MED (med.volan.app.br, único build com a ferramenta) e cadastrando/testando sempre no sistema (sistema.volan.app.br em PROD, dev.volan.app.br em DEV). Cobre a tela do gerador campo por campo na ordem em que ela aparece, o mapeamento de colunas por LETRA, a prévia local que valida a planilha e audita o JSON gerado antes do deploy, a regra do proceduresVersion (por que atualizar uma tabela obriga a redeployar TODAS), e as armadilhas que derrubam a tabela em silêncio (applayTo no padrão, hasPortes já marcado, empresas vazio, nome do arquivo herdado da planilha, quebra de linha nos nomes). A skill GUIA o humano — ele gera o JSON na ferramenta, eu analiso. Nunca gero o artefato nem rodo o deploy.
when_to_use: Ativa quando a conversa for sobre subir, adicionar, trocar ou corrigir uma tabela de procedimentos/CBHPM no Volan legado — inclusive como "subir a tabela do <convênio>", "a tabela nova não aparece pro cliente", "a tabela antiga continua aparecendo depois do deploy", "preciso gerar o JSON da planilha", "qual a versão das tabelas", "confere esse json pra mim". Ativa ao auditar um .json de tabela antes do deploy, ao ler uma planilha de convênio para descobrir o mapa de colunas, e ao escrever a entrega desse trabalho (aí soma com cb-notion-ticket).
version: 1.1.0
appliesTo: controller, worker
---

# Tabelas de procedimento no Volan legado (CBHPM)

## Postura: eu guio e audito, ele executa

**O humano gera o JSON na ferramenta. Eu não gero.** A ferramenta atribui um `id`
a cada procedimento via `$newId()` no navegador — um JSON que eu montasse por fora
não seria o mesmo artefato. Minha prévia local (abaixo) serve para *prever* e
*auditar*, nunca para substituir.

| Passo | Por que é ele que faz |
|---|---|
| Converter PDF → planilha | site externo, upload manual |
| Gerar o JSON | tela Vue autenticada, `$newId()` no navegador |
| `npm run deployCBHPM` | CLI **interativo** (setas, espaço, enter) |
| Conferir a versão | console do Firebase, sessão dele |
| Preencher o cadastro | formulário autenticado, URL editada à mão |

**O que eu faço:** leio a planilha e entrego o mapa de colunas pronto; simulo o
resultado antes de ele processar; audito o JSON gerado contra a planilha; aviso da
armadilha antes dela; monto o commit e a descrição de entrega.

**O que eu também faço, autorizado em 2026-10-01:** **consulto o banco em LEITURA**
para verificar o que foi feito e tirar dúvidas — Firestore e RealTime, DEV e PROD
(seção própria adiante). **Escrever, nunca.**

**O que eu nunca faço:** dar etapa por feita sem ter lido a prova, nem supor versão
ou ambiente. Não encerro entrega sem ler o banco daquele ambiente — "funcionou" não
é prova, de nenhum dos dois lados.

**Disciplina de conversa — aprendida no campo:** quando ele está com a tela aberta,
**responder a tela, não o repositório.** Arqueologia de repo (achar onde vive um
script, ler histórico de commit) só quando ele estiver parado ou pedir. Ele na tela
esperando = resposta curta, tabelada, na ordem dos campos.

---

## O mapa (conferido na fonte)

| O que | Onde | Referência |
|---|---|---|
| **Gerar JSON** | **`med.volan.app.br`** (o build MED é o único com a ferramenta) | — |
| **Cadastrar e testar** | **`sistema.volan.app.br`** (PROD) · **`dev.volan.app.br`** (DEV) | `src/config.js:106,152` |
| Gerador de JSON | `/tools/cbhpm` → menu **Ferramentas > CBHPM** | `routes.js:964` · `views/tools/Cbhpm.vue` |
| Cadastro da tabela | `/admin/cbhpm/:id?` | `routes.js:565` · `views/admin/cbhpm.vue` |
| Formulário do cadastro | — | `components/cruds/CBHPMEdit.vue` |
| Cadastro gravado em | Firestore, collection `cbhpm`, **doc id = nome do arquivo** | `views/admin/cbhpm.vue:49` |
| JSON lido pelo app | RealTime Database, `procedures/<arquivo>` | `services/Procedures.js:35` |
| Versão que invalida cache | Firestore `config/web` → `proceduresVersion` | `services/Procedures.js:70` |
| Quem consome a lista | tela de convênio | `cruds/InsuranceEdit.vue:526` |

> **O deploy vive na linha MED do próprio `volan_admin` — branch `origin/develop-med`.**
> Não é outro repositório (não existe repo `med` na org `VolanApp`). Lá estão
> `scripts/deployCBHPM.js` e `scripts/cbhpmResumes/` com **107 tabelas**
> (conferido em 2026-09-29). Na `main` os dois foram apagados por `4a72949bc`
> (Felippi, 2025-07-16, *"uploads de cbhpm somente na med"*) e o `package.json:38`
> ainda referencia o script ausente — é isso que faz parecer que o fluxo sumiu.
> O `package.json` também tem `release:med` / `release:med:minor` / `release:med:major`,
> confirmando MED como alvo de release deste repo.

---

### MED vs sistema: mesmo banco

`med` e `sistema` são **dois targets de hosting do MESMO projeto Firebase**
(`.firebaserc`): em `volanjwcg`, `sistema → volanjwcg` e `volanmed → volanmed`; em
`volandevjw` os dois apontam para `volandevjw` (o mesmo deploy). Mesmo projeto ⇒
**mesmo Firestore e mesmo RealTime**. Um cadastro feito no MED grava na mesma
collection `cbhpm` que um feito no sistema — não existe "cadastrei no ambiente
errado" entre os dois hostnames.

O que muda: **a ferramenta geradora (`/tools/cbhpm`) só existe no build do MED** — é
o que o commit `4a72949bc` quis dizer com *"uploads de cbhpm somente na med"*. Então:
**gerar → MED; cadastrar e testar → sistema/dev**, que é onde o cliente trabalha.

O que separa DEV de PROD é o **projeto** (`volandevjw` vs `volanjwcg`), nunca o
hostname `med` vs `sistema`.

---

## Passo 1 — a planilha

O gerador só lê planilha. PDF → converter (ilovepdf) e **abrir o resultado**:
conversão erra célula mesclada, parte número em duas colunas e come acento.

**Rode a prévia local (seção própria abaixo) antes de qualquer coisa.** Ela
responde, sem chutar: quantas linhas de cabeçalho, que letra é cada campo, quantos
procedimentos sairão, e se há armadilha no arquivo.

**Cheque quebra de linha nos nomes.** Célula com texto quebrado gera nome com `\n`
embutido, e o gerador **não limpa** `\n` solto: `clearName` só remove a sequência
literal `'\t\n\r'` (`StringUtils.js:200`) e o `name.replace(/\r\n?/gm,'')` não pega
LF sozinho. As tabelas que já rodam têm **zero** nomes assim — então não é normal.
Em HTML o `\n` colapsa e passa despercebido, mas **Android e iOS renderizam como
quebra real** — e, com fonte única da verdade, os apps leem esse mesmo banco. É
cosmético (não afeta código nem valor), mas aparece em texto nativo.

Conserto na **origem** (reprodutível), não no JSON depois:
> LibreOffice · ⌘H · marcar **`Expressões regulares`** · Localizar `\n` ·
> Substituir por um espaço · Substituir todos.

**Renomeie a planilha para o ID antes de subir** — veja por que no passo 2.

---

## Passo 2 — a tela do gerador, na ordem

`med.volan.app.br` → Área de Administrador → `Ferramentas > CBHPM` (`/tools/cbhpm`).
**É o único build com essa tela** — no `sistema` ela não existe. Os campos aparecem
nesta sequência:

```
[ ] 1. Tipo ......................... um preset próximo
       ^ PRIMEIRO. Trocar o Tipo depois SOBRESCREVE as colunas já preenchidas.
[ ] 2. Selecione o arquivo .......... a planilha
[ ] 3. Linhas no cabeçalho .......... 1  (0 se não houver)
[ ] 4. porte Anestesico Default ..... -1
[ ] 5. Fator ........................ 1   (INERTE — ver nota)
[ ] 6. Tipo de saída ................ fieldsMapMin
[ ] 7. Campos para comparar ......... VAZIO
[ ] 8. Indicador Anestésico .......... DESLIGADO (switch)
[ ] 9. Formato de moeda do arquivo .. ver nota
       -- Colunas (LETRAS, não números) --
[ ] 10. idProc ...................... letra
[ ] 11. name ........................ letra
[ ] 12..19. os demais ............... Empty, exceto o que a tabela usa
[ ] 20. Processar arquivo
[ ] 21. conferir o toast: <procedimentos>/<linhas totais>
[ ] 22. conferir se surgiu o bloco "Erros:"
[ ] 23. Download   (o botão só existe depois de processar)
[ ] 24. renomear o .json para o ID, se a planilha não estava renomeada
```

### Os dez campos de Coluna

`fieldList` = `idProc, name, porteAnestesico, indicadorAnestesico, porte,
portePercent, qtdAux, uco, valueTable, tableCode` (`Cbhpm.vue:50`), nesta ordem na
tela.

O select mostra **`Empty` + letras A–Z** (`Cbhpm.vue:11-21`) — `Empty` vale `-1`.
Não há conta de índice a fazer: escolha a letra da coluna.

Cada campo só é lido quando o índice é `>= 0` (`Cbhpm.vue:376-407`). `Empty` faz o
código pular. Apontar um campo para a coluna errada escreve lixo no procedimento.

**`porteAnestesico` recebe valor mesmo em `Empty`:** todo procedimento leva o
número do campo **porte Anestesico Default** (`Cbhpm.vue:365`). Confirme `-1`, não `0`.

### Tabela de VALOR (hasValues)

O campo é **`valueTable`**, apontado para a coluna do **R$**. Presets que servem de
precedente, todos `fieldsMapMin` com `idProc`+`name`+`valueTable`: **Unimed
(Alphanest)** (`Cbhpm.vue:105`), OdontologiaDelta, Sul America, Bradesco saúde.

Planilha de anestesista costuma trazer **duas** colunas numéricas: quantidade de
UTM e o valor em R$ (= UTM × fator). **Mapeie a do R$.** Confirme o fator na prévia
local: se for uniforme na planilha inteira, está congelado no arquivo — anote no
ticket que mudança no valor da UTM exige regerar a tabela.

**O `Fator` da tela é inerte.** `valueRatio` só é declarado nos presets e ligado ao
campo (`Cbhpm.vue:602`); nenhuma linha do processamento o lê. Deixe `1` e não conte
com ele.

**`Formato de moeda` não importa quando a célula é numérica.**
`parseCurrencyValue` tem passagem direta: *"If already a number, pass through (XLSX
already parsed it)"* (`NumberUtils.js:75-77`). Só importa para célula texto — e aí
errar BR/US transforma `144.24` em `14424`. Na dúvida, a prévia local responde.

Os valores são arredondados a 2 casas por `NumberUtils.currency`
(`NumberUtils.js:54`): `123.0848` → `123.08`.

### O nome do arquivo NÃO tem campo na tela

O `.json` sai com o nome **da planilha que foi subida**, sem extensão
(`Cbhpm.vue:313-314`, `:448`). Duas saídas:

- **renomear a planilha para o ID antes de subir** → o download já vem certo;
- renomear o `.json` depois.

**O ID é permanente e vive em três lugares:** nome no RealTime, `proceduresFile` no
cadastro, e id do documento no Firestore. camelCase, único, autoexplicativo.
Convenção do histórico: `bradescoSaude`, `sulAmerica`, `cbhpm2020`,
`bradescoOperadoraPetrolina`. Para competência com data, mês por extenso abreviado
lê melhor que dígitos (`vectraUnimedOut2026` > `vectraUnimed102026`).

### O que o download produz

Um **array puro** de procedimentos — não `{procedures: [...]}` (`Cbhpm.vue:437-448`).
O botão **Download** só aparece depois de processar (`v-if="done"`, `Cbhpm.vue:692`).
O toast mostra `procedimentos/linhas totais` (`Cbhpm.vue:432`) — com 1 linha de
cabeçalho, `N-1/N` é o esperado.

---

## A prévia local (o que me torna útil antes e depois)

Dá para replicar o gerador inteiro fora do navegador usando os módulos do próprio
repo — a mesma lib (`xlsx`), o mesmo `sheet_to_json({header:1})`, o mesmo
`StringUtils.clearName` e `NumberUtils.parseCurrencyValue`/`currency`. Serve para
duas coisas:

**Antes:** prever o toast, descobrir o mapa de colunas, achar valor zerado, código
duplicado, código fora do padrão de dígitos e quebra de linha nos nomes.

**Depois:** auditar o JSON que ele gerou **contra a planilha** — código, valor e
nome linha por linha. É a diferença entre "o arquivo é coerente consigo mesmo" e
"o arquivo corresponde à planilha".

```js
const R='<raiz do volan_admin>/';
const XLSX=require(R+'node_modules/xlsx');
const StringUtils=require(R+'functions/common/StringUtils.js');
const NumberUtils=require(R+'functions/common/NumberUtils.js');
// réplica de Cbhpm.vue:325-425 — headerRows, fields{idProc,name,valueTable},
// clearName, idProc.replace(/[^0-9]/g,''), parseCurrencyValue+currency
```

Auditorias que valem a pena rodar no JSON gerado: contagem vs planilha · `id`
ausente ou duplicado · `idProc` duplicado ou com contagem de dígitos fora do padrão
· `valueTable` ausente ou zero · min/max de valor · nome com `[\n\r]` ·
`porteAnestesico` diferente do default · `active`/`type` fora do padrão · e o
cruzamento linha-a-linha contra a planilha.

**Diga sempre que a prévia é prévia.** O artefato é o download dele.

---

## Verificação no banco — LEITURA, nunca escrita

**Autorizado pelo Cabo em 2026-10-01.** Quando ele disser que está pronto, ou para
tirar uma dúvida, eu **posso consultar o Firestore e o RealTime direto** — e devo,
em vez de aceitar "funcionou" como prova.

### A regra, sem exceção

> **LEITURA SIM. ESCRITA NUNCA.**

| Permitido | Proibido — em qualquer circunstância |
|---|---|
| `.get()` em doc/ref | `.set()` · `.update()` · `.remove()` · `.push()` · `.delete()` |
| `collection().doc().get()` | `batch()` · `WriteBatch` · transação |
| `ref(path).get()` | rodar `deployCBHPM` ou qualquer script que escreva |

As chaves `keys/<projeto>-firebase-adminsdk.json` são **credenciais de admin**: passam
por cima das security rules. Uma escrita acidental em `volanjwcg` atinge cliente em
produção e não tem desfazer. **Na dúvida sobre se uma chamada escreve, não chame.** Se
algo precisa ser escrito, o Cabo escreve — pela tela ou pelo deploy.

### Como consultar

```js
import {fcmGetDatabase, fcmGetFirestore} from '<volan_admin>/scripts/configScripts.js';

const fs = fcmGetFirestore('volanjwcg');                   // 'volandevjw' em DEV
(await fs.collection('config').doc('web').get()).data();   // proceduresVersion
(await fs.collection('cbhpm').doc(KEY).get()).data();       // o cadastro

const db = fcmGetDatabase('volanjwcg');                     // banco principal
await db.ref(`procedures/${KEY}/version`).get();
await db.ref(`procedures/${KEY}/procedures/0`).get();        // amostra, nao o no todo
```

Rodar de dentro do checkout (as chaves resolvem por `import.meta.dirname`), como
`.mjs`. `init()` fixa **um projeto por processo** — para consultar DEV e PROD, dois
processos.

**Leia estreito.** O nó inteiro pode ter centenas de KB. `version` e `procedures/0`
e `/1` respondem quase tudo. Puxar o nó completo só quando a pergunta exigir contagem.

### O que vale conferir

| Pergunta | Onde ler |
|---|---|
| a régua do cache | Firestore `config/web.proceduresVersion` |
| o cadastro está certo | Firestore `cbhpm/<ID>` → `proceduresFile`, `applayTo`, `hasValues`, `hasPortes`, `companyIds` |
| o dado subiu | RealTime `procedures/<ID>/version` |
| os valores estão certos | RealTime `procedures/<ID>/procedures/0` e `/1` |
| **PROD: subiu nos 3 bancos?** | principal + Bélgica + Singapura, um `fcmGetDatabase('volanjwcg', url)` por banco |

A versão no RealTime precisa ser **igual** ao `proceduresVersion` do Firestore. Menor
= download perpétuo.

### Por que esta seção existe

**Incidente 2026-09-30/10-01.** Encerrei a entrega como concluída tendo registrado que
**não tinha visto o log do PROD**. O único log de PROD daquele dia dizia
`No items were selected` — nada havia subido. A tabela aparecia na lista (o cadastro
estava no Firestore, perfeito) e não trazia procedimento nenhum, porque
`procedures/<ID>` **não existia** em produção. A consulta direta levou 10 segundos e
fechou o diagnóstico que um dia de conversa não fechou.

**A regra que sai disso:** um "funcionou" — meu ou dele — **não é prova**. Antes de dar
qualquer tabela por entregue, ler `procedures/<ID>/version` no ambiente em questão, e
em PROD **nos três bancos**. Se eu não li, a entrega não está verificada, e eu digo
isso em vez de deixar passar.

---

## Passos 3 e 4 — o deploy

Tudo acontece na linha **med** do `volan_admin`. Na `main` não existe — não perca
tempo procurando ali.

**Antes de tudo: a tabela já existe?** Liste as 107 e procure a operadora/cliente:

```bash
git fetch origin develop-med
git ls-tree --name-only origin/develop-med:scripts/cbhpmResumes/ | grep -i <operadora>
```

Serve para **escolher o nome** e para saber se é add ou update. **Se o ticket diz
"adicionar", é adição — não reabra a discussão.** Uma tabela irmã da mesma operadora
é normal: uma praça pode ter várias competências e várias carteiras conviverem
(`unimedVectra` e `susVectra` coexistem; `unimedChapeco` e `unimedChapecoUtm`
também). Só é update quando quem pediu disse que a tabela **existente** passa a
valer outros valores — e aí vale o passo 5 inteiro.

**Famílias de nome já existentes** — siga a do vizinho, para o arquivo cair perto
dos irmãos na multi-seleção de 107 itens:

| Padrão | Exemplos |
|---|---|
| `cbhpm<ano>` | `cbhpm2020`, `cbhpm2022`, `cbhpm2016Asa` |
| `<operadora><Praça>` | `unimedVectra`, `unimedChapeco`, `unimedAraraquara`, `susVectra` |
| `tabela<Nome><Mês><Ano>` | `tabelaSepacoSecipeSET25`, `tabelaUnimedCascavelHmFev2022` |
| `<operadora><Cliente>` | `bradescoNovaAndradina`, `cassemsNovaAndradina` |

Depois: branch a partir de `origin/develop-med` (**nunca commitar nela** — Rule #18),
colocar o `.json` em `scripts/cbhpmResumes/` e, na raiz:

```bash
npm run deployCBHPM
```

**Pré-requisitos do checkout onde você vai rodar** — confira os dois ANTES de
começar, porque os dois falham só na hora:

1. **`node_modules`** com `enquirer`, `glob`, `@firebase/app`, `@firebase/database`.
2. **A chave de admin do projeto**: `keys/<projeto>-firebase-adminsdk.json`
   (`configScripts.js:11,18`). São arquivos distintos por ambiente —
   `keys/volandevjw-firebase-adminsdk.json` para DEV e
   `keys/volanjwcg-firebase-adminsdk.json` para PROD. Ter a de DEV **não** garante a
   de PROD. Não estão no git; se faltar, peça.

**Qual checkout usar:** não troque de branch no checkout onde você tem trabalho em
andamento — a `main` costuma ter arquivos staged de outra tarefa e eles viajam com
você. Use um checkout limpo (ex.: `volan_admin_temp`) ou um `git worktree`. Um
worktree novo precisa de `npm install` e das chaves; um clone que já tem ambos é mais
rápido. **Confirme `git status` vazio antes de trocar de branch.**

### O que o script faz (lido em `scripts/deployCBHPM.js` na branch med, 141 linhas)

1. **Selecione o projeto** — select; opções vêm de `listConfig` em
   `./configScripts.js`. DEV é `volandevjw`.
2. **Selecione os arquivos** — **múltipla escolha** (espaço marca, enter avança),
   varridos por `glob(<dir>/cbhpmResumes/*.json)` e **ordenados alfabeticamente**
   (`choicesFiles.sort`). Marque só o seu: cada arquivo marcado é redeployado com a
   versão que você digitar em seguida.
3. **Versão** — `initial: configWeb.proceduresVersion` (`:60`). **O número sugerido
   É o `proceduresVersion` do projeto escolhido**, lido do Firestore `config/web`
   pelo próprio script. **Aceite o sugerido, sempre.** Ele é a régua daquele
   ambiente.

   **DEV e PROD podem divergir — e divergem.** Observado em 2026-09-29: DEV
   sugeriu 17 e PROD sugeriu 18. Isso **não** é motivo para parar nem para
   uniformizar na mão: cada ambiente é coerente consigo mesmo, e digitar em PROD o
   número que você viu em DEV é que quebraria (17 < 18 → a tabela nunca satisfaz o
   cache e baixa a cada acesso). Registre a divergência na entrega e siga com o
   sugerido. **Nunca transporte um número de versão de um ambiente para o outro.**
4. **Confirma?** → grava `procedures/<arquivo>` com `{procedures, version}` via
   **`set()`** — que **sobrescreve o nó inteiro** — no `databaseURL` do projeto **e
   em todos os `realtimeDatabaseAdditionals`** dele.

Saída de sucesso (DEV, sem additionals):

```
Done 1/1  <arquivo>
Done config volandevjw: default
Concluído
```

`default` = o `dbUrl` veio vazio e caiu no banco principal do app. É um bug latente
benigno: o `deployCBHPM.js` lê `listConfig[p].firebase?.databaseURL` (aninhado), mas
o `configScripts.js` guarda em `listConfig[p].databaseURL` (topo). `fcmGetDatabase`
com URL vazia faz `getDatabase(app)`, e o app foi inicializado com o `databaseURL`
certo — então grava no lugar certo. Os `realtimeDatabaseAdditionals` são lidos do
topo e funcionam: em PROD saem 3 linhas `Done config` (principal + Bélgica +
Singapura).

### ⚠️ `Concluído` NÃO significa que algo subiu

A linha que prova a escrita é **`Done N/M <arquivo>`**. As linhas `Done config` e o
`Concluído` são impressas mesmo com **zero** arquivos selecionados, porque o loop de
escrita fica dentro do loop de bancos e simplesmente não itera.

**Incidente real (2026-09-29, PROD):** o log saiu com
`Selecione os arquivos · No items were selected`, seguido das 3 linhas `Done config`
e do `Concluído` — e **nada foi gravado**. Na multi-seleção do enquirer **espaço
marca** e enter só avança; enter direto avança com nada marcado.

**Leia o log assim:** conte as linhas `Done N/M`. Sem elas, o deploy não aconteceu,
por mais que diga `Concluído`.

### O script NÃO mexe no `proceduresVersion`

Ele só escreve a versão **da tabela que você está subindo**. O `proceduresVersion`
do Firestore é alterado à mão. Consequência prática, a decorar:

| Versão digitada | Efeito |
|---|---|
| **= o sugerido** | correto — a tabela satisfaz o cache e assenta |
| acima | inofensivo — ainda satisfaz |
| **abaixo** | **quebra** — nunca satisfaz o cache, a tabela rebaixa para download a cada acesso |

O perigo é digitar **para baixo**, não para cima. Aceitar o sugerido nunca erra.

**Sempre DEV primeiro.** No PROD o script sugere o `proceduresVersion` do PROD, que
pode ser diferente do de DEV — aceite o do ambiente (ver item 3).

---

## Passo 5 — a regra da versão

**Tabela nova:** nada a fazer nas outras.

**Atualizando existente:** obrigatório **subir a versão e redeployar TODAS**.

O cache em `services/Procedures.js:70-101`:

- lê `proceduresVersion` do Firestore `config/web` — número **global**, um só para
  todas as tabelas;
- só aceita o IndexedDB se `proceduresVersion <= versão em cache`;
- só rebaixa para download quando `proceduresVersion > versão em cache`.

Subir o `proceduresVersion` invalida **todas**. A redeployada assenta. As que
ficaram para trás têm versão menor e **nunca** satisfazem a condição — baixam a
cada acesso, para sempre. Lento para o usuário, caro no RealTime.

**Quem sobe o `proceduresVersion` é uma pessoa, no Firestore** — o `deployCBHPM`
nunca o altera. Numa atualização a sequência é: subir o `proceduresVersion` à mão
**e** redeployar todas as tabelas digitando esse número novo.

**Conferir em** Firestore `config` > `web` > `proceduresVersion`. Igual em DEV e PROD.
Atalho: rode o `deployCBHPM`, leia o número que ele sugere e cancele no `Confirma?`.
**Não conferir em** RealTime `procedures/<arquivo>/version`. O Firestore é a **fonte
da verdade**; o número no RealTime é só o **reflexo** do que alguém digitou no prompt
do deploy. Ler ali te devolve a sua própria escolha e te dá a falsa sensação de
confirmação — inclusive quando a escolha estava errada.

---

## Passo 6 — o cadastro

**Faça sempre no `sistema`, nunca no MED:**

| Ambiente | URL do cadastro |
|---|---|
| **DEV** | `https://dev.volan.app.br/admin/cbhpm/<ID>` |
| **PROD** | `https://sistema.volan.app.br/admin/cbhpm/<ID>` |

Gravaria igual pelo MED (mesmo projeto, mesmo Firestore — ver "MED vs sistema"), mas
o `sistema` é o `baseUrl` do config (`src/config.js:106,152`), é onde o cliente
trabalha e é onde você vai testar o lançamento de qualquer jeito. Uma aba a menos,
uma chance a menos de trocar de ambiente sem perceber. **O MED serve para gerar o
JSON e nada mais.**

`/admin/cbhpm/<ID>` — **edite a URL à mão**. O botão "+" chama `listAdd()`, que gera
id **aleatório** (`$newId()`, `admin/cbhpm.vue:76`); a URL é o único jeito de o doc
id ser o nome do arquivo.

| Campo | O que vai | Fonte |
|---|---|---|
| **Nome** | o que o usuário vê | `CBHPMEdit.vue:209` |
| **proceduresFile** | o ID **sem `.json`** | `CBHPMEdit.vue:217` |
| **hasPortes** | marcado se usa portes | `CBHPMEdit.vue:223` |
| **hasValues** | marcado se tem valores próprios | `CBHPMEdit.vue:232` |
| **tipo de cobrança** (`applayTo`) | Médico · Anestesista · Todos | `CBHPMEdit.vue:245` |
| **Empresas** | vazio = todas | `CBHPMEdit.vue:261` |

---

## Passo 7 — provar que funcionou (o teste de verdade)

A tabela **não** se liga ao convênio direto: ela é vinculada **dentro da negociação**,
na tela do convênio (`/client/insurances/:id?` · `cruds/InsuranceEdit.vue`). O teste
que prova o caminho inteiro é **lançar um procedimento e conferir o valor**.

**A negociação passa a valer a partir do DIA SEGUINTE à sua data.** É a armadilha
que gera falso negativo no teste:

| Situação | Como testar |
|---|---|
| Tabela vinculada a uma negociação **já vigente** | lance o procedimento com data de hoje |
| Negociação **criada hoje** | ela só vale a partir de amanhã — lance com data de amanhã, ou o sistema puxa a negociação anterior (sem a sua tabela) e o valor vem errado |

Antes de concluir que a tabela falhou, confirme nesta ordem:

1. a negociação que você vinculou está **vigente na data do procedimento lançado**;
2. **o `billingType` da EMPRESA casa com o `applayTo` da tabela.** É o item #1 em
   incidência real. `isMedical` vem de `currentCompany.billingType === MEDICAL`
   (`InsuranceEdit.vue:410-411`) e alimenta o query
   (`:519` — `applayTo in [isMedical ? MEDICAL : ANESTHETIST, ALL]`):

   | `billingType` da empresa | query busca | tabela `ANESTHETIST` |
   |---|---|---|
   | MEDICAL | `[MEDICAL, ALL]` | **não aparece** |
   | anestésico | `[ANESTHETIST, ALL]` | aparece |

   É filtro de **empresa**, não de convênio — testar na empresa errada dá ausência
   silenciosa, sem erro em tela. **Confirmado em campo:** tabela anestésica sumiu
   numa empresa médica e apareceu na primeira empresa anestésica testada;
3. a empresa vê a tabela: `companyIds` contém o id dela **ou** `'volan'`
   (`InsuranceEdit.vue:553` — `'volan'` é curinga de TODAS);
4. só então suspeite do dado.

Escolha dois procedimentos de valor conhecido na planilha e confira contra o
lançamento. Valor batendo prova a cadeia toda: planilha → JSON → RealTime →
cadastro → negociação → lançamento.

---

## Armadilhas (todas verificadas no código)

**`applayTo` vs `billingType` da empresa — a armadilha #1.** `applayTo` vem como
Anestesista (`CBHPMEdit.vue:98`) e o query cruza com o `billingType` da **empresa**
(`InsuranceEdit.vue:410-411,519`). Duas faces do mesmo erro: tabela médica deixada
no padrão não aparece pra ninguém; e tabela anestésica correta não aparece se você
**testar numa empresa médica**. Sem aviso em tela nos dois casos. Antes de suspeitar
do dado, troque de empresa.

**A listagem `/admin/cbhpm` não filtra nada** — bind direto em
`firestore.collection('cbhpm')` (`admin/cbhpm.vue:49`), e `active` não participa de
filtro nenhum no consumo. Aparecer ali prova só que o documento existe; não prova
que alguma empresa a enxerga.

**`hasPortes` já vem MARCADO** (`CBHPMEdit.vue:90`). "Não ativar nenhuma flag" exige
**desmarcar**.

**Empresas vazio não fica vazio:** grava `companyIds: ['volan']`
(`CBHPMEdit.vue:158-159`), que a lista mostra como **TODAS**. Para uma empresa só,
selecione — não deixe vazio.

**`proceduresFile` sem `.json`** — o service monta `procedures/<fileId>`
(`Procedures.js:35`).

**Nome do arquivo herdado da planilha** — renomeie antes ou depois, mas renomeie.

**Quebra de linha nos nomes** — ver passo 1.

**PROD nunca antes de DEV** — `proceduresVersion` é global; um deploy errado põe
todas as tabelas em download perpétuo para todos os clientes.

**Versão NÃO é causa de "lista vazia".** O `proceduresVersion` só porteia o cache do
IndexedDB; na primeira carga não há cache e o banco é lido de qualquer jeito
(`Procedures.js:75-84`). Se a lista vier vazia, a versão é inocente — e "consertar"
subindo o `proceduresVersion` troca um sintoma em uma tabela por um problema em
todas as outras.

---

## Passo 8 — commit e PR

O `.json` é um artefato de entrega e vai para o git em **commit próprio, só ele**.

**Onde:** branch a partir de `origin/develop-med`, PR contra **`develop-med`** —
nunca `main`. O fluxo CBHPM é da linha med.

### A régua de título (medida nos PRs reais da casa)

| Onde | Forma | Exemplo real |
|---|---|---|
| **Commit** | conventional commit puro, **sem** `[MED]` | `feat(financial): colunas "Tipo de repasse"...` |
| **PR** | **`[MED]`** entre colchetes + conventional commit | `[MED] fix(financial): transferência credita o destino...` |

Para tabela, o escopo natural é `cbhpm`:

```
commit: feat(cbhpm): tabela <Nome> para a empresa <Empresa>
PR:     [MED] feat(cbhpm): tabela <Nome> para a empresa <Empresa>
```

Precedentes de commits de tabela: `feat(VOLAN-574): Add tabela Sepaco/Secipe SET
2025` (escopo = id do ticket), `tabela Unimed Chapecó [skip-ci]`.

### Corpo do PR

O repo não tem template. O padrão dos PRs da casa é **`## Resumo`** + tabela do que
muda + seções numeradas. Para um PR de uma tabela, o proporcional é: Resumo com a
ficha técnica (arquivo, `proceduresFile`, nome exibido, nº de procedimentos, faixa de
valores, flags, `applayTo`, empresas), a tabela da conferência contra a planilha, uma
seção **Ao QA** com caminho de navegação e valores de referência, e **Atenção** com o
que foi ação manual. O molde de seções do `cb-notion-ticket` se encaixa aqui.

**Sempre registrar em Atenção:** o deploy do RealTime **não sai no PR** — foi manual
e já está feito. Sem isso, o QA valida achando que falta deployar.

### ⚠️ O pre-commit deste repo (estado em 2026-09-29)

```json
"pre-commit": "lint-staged && npm run test:staged"                      // package.json:205
"test:staged": "npm test --findRelatedTests '**/tests/**/*.test.js'"    // :73
```

Três fatos medidos, que mudam sua expectativa de tempo:

1. **`test:staged` está quebrado** — falta o `--` antes de `--findRelatedTests`, então
   o npm consome a flag e o jest roda a **suíte inteira**. Medido: **410 suítes,
   6553 testes, 336s**. Um `.json` de dados dispara tudo isso.
2. **`lint-staged` não faz nada aqui** — só processa `*.{js,jsx,vue}` (`:207-211`).
3. **O hook imprime falha e NÃO bloqueia.** Observado: a suíte fechou com 2 suítes
   vermelhas, o yorkie imprimiu `pre-commit hook failed (add --no-verify to bypass)`
   **e o commit foi criado normalmente**. Não conte com esse guard, e não conclua que
   o commit falhou só porque a mensagem apareceu.

Falhas pré-existentes conhecidas (nada a ver com tabela):
`spreadsheetInvoiceTransactionColumns.test.js` (timeout de 5s num arquivo de 155s) e
`BankReconciliationService.linkSearchWindow.test.js` (worker do jest morto com
SIGSEGV).

**Portanto: sempre verifique o resultado na fonte** — `git log -1`, `git status`,
`git ls-remote`, `gh pr view` — em vez de deduzir da saída do comando. Um commit
demorado que parece ter morrido pode ter passado; e um `gh pr create` pode recusar
porque o PR **já existe**. Conferir antes evita duplicata e evita afirmar o contrário
do que aconteceu.

---

## Fechamento

1. **Não precisa avisar Android e iOS.** Fonte única da verdade: os apps leem do
   mesmo banco, então a tabela chega neles sem intervenção. O procedimento escrito
   original pedia esse aviso — **não pede mais**. Consequência a não esquecer: como
   é o mesmo dado, todo defeito cosmético no nome (ver a quebra de linha no passo 1)
   aparece no app nativo, que renderiza texto cru.
2. **Commitar o `.json`** em commit próprio. Branch, nunca main/develop (Rule #18);
   sem atribuição de IA (Rule #33).
3. **Anexar o `.json` na task** e escrever a entrega pelo molde do
   `cb-notion-ticket`, com os Caminhos (`Ferramentas > CBHPM`,
   `/admin/cbhpm/<ID>`) e a sinalização de que **o deploy em PROD é ação manual**.

---

## Checklist (marcar só o que foi verificado, nunca o esperado)

```
[ ] tabela irmã procurada nas 107 de develop-med (decide add vs update)
[ ] planilha conferida (célula mesclada, acento, número partido, quebra de linha)
[ ] prévia local rodada: mapa de colunas, contagem e sanidade conhecidos
[ ] planilha renomeada para o ID (ou plano de renomear o .json)
[ ] ID em camelCase, único, autoexplicativo
[ ] gerador: Tipo escolhido ANTES das colunas
[ ] toast bateu com a contagem prevista
[ ] nenhum bloco "Erros:" na tela
[ ] JSON auditado CONTRA a planilha (código, valor, nome) — não só consigo mesmo
[ ] é ATUALIZAÇÃO? → todas as outras redeployadas + versão subida
[ ] deploy em DEV: linha `Done N/M <arquivo>` presente no log (não basta `Concluído`)
[ ] proceduresVersion conferido no Firestore config/web (não no RealTime)
[ ] cadastro feito no SISTEMA (dev./sistema.), não no MED
[ ] cadastro em /admin/cbhpm/<ID> com doc id == nome do arquivo
[ ] applayTo conferido (não ficou no padrão por descuido)
[ ] hasPortes / hasValues conferidos (hasPortes vem marcado)
[ ] empresas conferidas (vazio = TODAS)
[ ] tabela vinculada na negociação do convênio (não basta o cadastro)
[ ] negociação vigente na data do procedimento lançado (vale do dia seguinte!)
[ ] valor de 2 procedimentos conferido no lançamento contra a planilha
[ ] validado em DEV com QA/cliente ANTES de PROD
[ ] deploy em PROD: `Done N/M` presente + 1 linha `Done config` por banco (3 em PROD)
[ ] LIDO no banco: procedures/<ID>/version nos 3 bancos de PROD == proceduresVersion
[ ] LIDO no banco: procedures/<ID>/procedures/0 e /1 com os valores da planilha
[ ] versão usada em PROD = a sugerida pelo script naquele ambiente (não a de DEV)
[ ] chaves keys/<projeto>-firebase-adminsdk.json presentes (DEV e PROD são distintas)
[ ] .json commitado em commit isolado (conventional commit, sem [MED])
[ ] PR contra develop-med com título [MED] feat(cbhpm): ...
[ ] corpo do PR registra que o deploy do RealTime foi manual e já está feito
[ ] resultado verificado na fonte (git log/status/ls-remote, gh pr view), não deduzido
```
