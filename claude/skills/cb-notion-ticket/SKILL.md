---
name: cb-notion-ticket
description: O molde de descrição de entrega do Cabo no Notion — as seções fixas (📦 Descrição · 🧪 Ao QA · 🛠️ Ao Code Reviewer · ✅ Conclusão · 📌 Observações · ⚠️ Atenção), o checklist de QA que só desdobra por ambiente quando há alteração e fluxos diferentes em cada um, os Caminhos de navegação que o QA percorre clicando, os links de teste por ambiente, o que exige ação manual em produção, e a assinatura. Mescla o molde com a doutrina de casa do cb-metodo: régua de título com número medido, prova no próprio texto, e a regra de que checkbox marcado é coisa verificada, nunca coisa esperada. Vale para descrição de PR, card do Notion e comunicado de entrega ao QA e ao cliente.
when_to_use: Ativa ao escrever a descrição de qualquer entrega que vá para o Notion ou para o corpo de um PR — quando o trabalho terminou e precisa ser comunicado a QA, code reviewer e stakeholders. Ativa também ao montar card de bug ou de feature no Notion, ao redigir a conclusão de uma entrega com caminhos de navegação, ao decidir se o checklist de QA desdobra por ambiente ou fica em lista única, e sempre que houver ação manual em produção (índice de banco, migração, flag) que precise ser sinalizada antes do deploy.
version: 1.0.0
appliesTo: controller, worker
---

# A descrição de entrega do Cabo — o molde do Notion

Complementa `cb-metodo`, que é a doutrina de casa, e `create-pr`. **Não repete
nenhuma das duas** — registra o molde de comunicação da entrega: o documento que
QA, code reviewer e cliente leem para saber o que mudou e o que conferir.

O molde nasceu de entregas reais e tem público triplo. Cada seção fala com uma
pessoa diferente, e essa é a razão de existirem separadas.

## O molde

```markdown
## 📦 Descrição

<o que o cliente pediu, na língua dele>

## 🧪 Ao QA

Validar se o comportamento, após o ajuste está correto e o restante do fluxo está
certo. **Verificar atentamente**:

- [ ]  <item verificável, clicável>
- [ ]  <item verificável, clicável>

<desdobra em **Main:** / **Med:** SÓ quando a entrega alterou os dois e o que
conferir é diferente em cada um — ver a seção "Ao QA" abaixo>

⚠️ Garantir que todos os fluxos e cenários estejam funcionando conforme esperado.

---

## 🛠️ Ao Code Reviewer

- <o que olhar neste diff especificamente>
- Checar se o código ajustado mantém a legibilidade e facilita futuras
  manutenções, melhorias e correções.
- Avaliar se ficou claro e consistente, além de seguir os padrões definidos no
  sistema
- Sugerir simplificações / ajustes / melhorias que possam tornar o código ainda
  mais modular e claro.

---

## ✅ Conclusão

Bom dia/Boa tarde @Fulano e @Sicrano

Informo que <o que foi entregue, em uma frase, no indicativo>

**Caminho 1**: Menu > Submenu > Tela > [ação]

**Caminho 2:** Menu > Submenu > Tela > [ação]

---

## 📌 Observações

*Nada a observar.*

link de teste - **med dev**

link de teste - **main dev**

<### ⚠️ Atenção — SÓ quando existe ação humana a fazer fora do deploy.
 Não havendo, a seção inteira não entra>

---

*Atenciosamente, Belmante* 🔰
```

## O que cada seção é, e para quem

### 📦 Descrição — fala com o cliente

**Na língua do cliente, não na sua.** "Cliente gostaria que os relatórios presentes
na listagem de eventos existissem nos relatórios gerais" — não "portar o
`ReportService` para o módulo de relatórios gerais".

Para bug, o mesmo princípio: descreve o que o usuário via acontecer, não a causa.
A causa vive na descrição técnica do PR, não aqui.

### 🧪 Ao QA — fala com quem vai clicar

**Os itens são ações clicáveis, não afirmações técnicas.** "Relatórios da listagem
de eventos baixam normalmente" é item de QA. "O `Timestamp` é validado antes do
construtor" não é — ninguém clica nisso.

**O desdobramento por ambiente só existe quando a entrega alterou os dois.** Ele
serve para dizer *o que conferir em cada ambiente* — não para carimbar rótulo. Se
a alteração foi numa linha só, a lista é **única, sem cabeçalho de ambiente**: não
existe o que conferir do outro lado, e um bloco "não se aplica" só faz o QA parar
para ler algo que não vai fazer.

O cabeçalho entra quando **os fluxos a validar diferem entre os ambientes** — porque
as duas linhas divergem em versão, em arquivo e em comportamento, e um item que
passa numa pode falhar na outra:

```markdown
**Main:**

- [ ]  <o que conferir aqui>

**Med:**

- [ ]  <o que conferir aqui, que pode não ser o mesmo>
```

Quando a entrega tocou as duas e os fluxos são **idênticos**, uma lista só resolve —
basta dizer numa linha que vale para os dois ambientes. O critério é sempre: *o QA
tem trabalho diferente a fazer em cada um?* Se não tem, não desdobra.

Em qual linha a entrega foi feita é informação de `📌 Observações`, não do checklist.

**Checkbox marcado é coisa que você verificou, não coisa que você espera.** Esta é
a regra que mais custa quando é quebrada: marcar `[x]` no que "deve funcionar"
transfere para o QA a certeza que você não tinha. Se rodou e passou, marca. Se não
rodou, deixa `[ ]` e diz na Observação que não deu para verificar, e por quê.

### 🛠️ Ao Code Reviewer — fala com quem lê o diff

Os três bullets genéricos (legibilidade, consistência, simplificações) são o piso
e ficam sempre. **O primeiro bullet é o que muda a cada entrega**: aponta o que
neste diff merece olho.

Quando a entrega tem uma **mudança de resultado de negócio** — algo que altera
valor cobrado, classificação, cálculo — ela vira o primeiro bullet, em caixa alta,
com o antes/depois medido e a saída de reversão isolada. O reviewer não deve
descobrir isso lendo o diff.

### ✅ Conclusão — fala com o stakeholder

Saudação com **@menção nominal** de quem pediu. Uma frase no indicativo dizendo o
que passou a existir.

**Os Caminhos são a parte que ninguém adivinha.** Numerados, com `>` entre os
níveis do menu e a ação final entre colchetes:

```
**Caminho 1**: Faturamento > Eventos > Relatórios > [baixar]
```

São a rota que o QA e o cliente percorrem clicando. Um caminho errado custa mais
caro que a ausência dele — **confira no produto antes de escrever**.

### 📌 Observações e ⚠️ Atenção — falam com quem opera

As duas seções seguem regras opostas, e é de propósito.

`📌 Observações` **fica sempre.** Quando não há pendência, é `*Nada a observar.*` —
que é informação: alguém olhou e não achou nada. Some com a seção e o leitor não
sabe se foi conferido ou esquecido.

`### ⚠️ Atenção` **só existe quando há algo.** É para o que **exige ação humana além
de subir o front**. Não havendo nada disso, a seção **não entra** — nem como "nada a
fazer".

O que entra, na prática:

- **Deploy de cloud functions** — o front sobe sozinho, as functions não. Se a
  entrega mexeu em `functions/`, alguém precisa rodar o deploy, e o documento tem
  de dizer **quais** functions.
- **Índice novo no Firestore** — a query passa a existir no código antes de o índice
  existir no banco; sem ele a tela quebra em produção com erro de índice ausente.
- **Regras de segurança do Firestore** — mudança de leitura/escrita que não vai
  junto com o bundle do front.
- **Migração ou backfill de dados** — inclusive o script a rodar e em que ordem.
- **Flag a ligar na empresa ou no convênio** para a entrega aparecer.
- **Variável de ambiente / secret** novos.
- **Ordem de deploy entre as linhas** quando uma depende da outra.

**A heurística que evita o esquecimento:** olhe o diff antes de decidir. Tocou
`functions/`? Provavelmente precisa de deploy de functions — confirme se aquele
arquivo é de fato empacotado nas functions ou se é código compartilhado que só o
front consome. Tocou query nova com `where` + `orderBy`? Provavelmente precisa de
índice. Não deduza pelo título do ticket; deduza pelo diff.

A razão da assimetria é o custo do erro em cada direção. `⚠️ Atenção` é o bloco que
para o deploy; se ele aparece em toda entrega dizendo "nada a fazer", vira ruído, e
quando aparecer de verdade ninguém lê. Um bloco que grita sempre não grita nunca.

Informação operacional que **não exige ação** — ferramenta de diagnóstico
disponível, flag que pode ser ligada se precisar, comportamento a acompanhar — vai
em `📌 Observações`, não em `⚠️ Atenção`. O critério é: *alguém precisa fazer alguma
coisa, ou é só bom saber?*

Links de teste por ambiente (**med dev**, **main dev**) entram sempre que houver.
Print entra quando a mudança é visual ou quando a ação manual precisa ser mostrada.

## O título — a régua do cb-metodo vale inteira

A hierarquia de tags e o título em duas partes com **número medido na segunda**
estão em `cb-metodo`, seção "A régua de título". Não se repete aqui, mas se aplica:
título sem número na parte 2 é sintoma de recon que não aconteceu.

## Onde a doutrina de casa entra no molde

**A prova vai no texto, não na promessa.** O mesmo princípio da régua de título
vale para o corpo: número medido, arquivo:linha, saída de comando. "Corrigido o
loop" é promessa; "o Vue cortava na volta 101 (`MAX_UPDATE_COUNT = 100`)" é prova.

**A verdade desconfortável entra na Observação.** O que não foi testado, o que
ficou fora do corte, o que depende de confirmação na tela real — tudo isso vai
escrito. Omitir custa mais caro que a má notícia, e o QA descobre de qualquer
forma, só que depois do deploy.

**Contraprova por mutação, quando houver guarda.** Se a entrega adiciona uma
proteção, o documento diz que ela foi quebrada de propósito e que o teste ficou
vermelho. Verde sozinho só prova que não estourou exceção.

**Escopo declarado.** O que ficou de fora vira linha explícita, com o motivo —
candidato a ticket próprio, não dívida silenciosa.

## O que NÃO fazer

- **Não marcar checkbox do que não rodou.** É a falha mais cara do molde.
- **Não escrever a Descrição em linguagem técnica.** Ela é do cliente.
- **Não misturar QA com code review.** Quem clica não lê diff; quem lê diff não
  clica. Item trocado de seção é item ignorado pelos dois.
- **Não apagar `📌 Observações` por não ter nada.** `*Nada a observar.*` é
  informação: alguém olhou e não achou pendência.
- **Não inventar Caminho.** Confira no produto.
- **Não enterrar ação manual no meio do texto.** Se precisa de índice novo no
  banco, isso é `### ⚠️ Atenção`.
- **Não escrever `⚠️ Atenção` para dizer que não há nada a fazer.** A seção só
  existe quando existe ação — o contrário a transforma em ruído e a mata para
  quando importar.
- **Não deixar o reviewer descobrir sozinho** uma mudança que altera valor
  cobrado ou classificação.

## Assinatura

`*Atenciosamente, Belmante* 🔰` — fecha sempre, depois de um `---`.

## Onde salvar, e o que devolver no terminal

**Sempre grave em `~/Downloads/`.** Nunca no scratchpad da sessão: o scratchpad
morre com a sessão, e este documento é para copiar e colar no Notion, muitas vezes
horas depois. Nome do arquivo:

```
~/Downloads/notion-<ticket>-<slug-curto>.md
```

`<ticket>` é o número (`1187`), `<slug-curto>` são duas ou três palavras do assunto
em kebab-case (`campos-hora-evento`). Exemplo:

```
~/Downloads/notion-1187-campos-hora-evento.md
```

**Devolva o path com `~/`, não expandido.** O Cabo copia direto do terminal, e
`/Users/cbbelmante/...` é ruído — `~/Downloads/notion-1187-campos-hora-evento.md`
é o que ele cola. Mesmo princípio dos paths de doc em `cb-metodo`.

O path vai **sozinho, num bloco de código**, para o clique de cópia pegar só ele:

````markdown
```
~/Downloads/notion-1187-campos-hora-evento.md
```
````

Um arquivo por entrega. Reescrever o mesmo path numa correção é o certo — não criar
`-v2`, que espalha versões pela pasta e deixa dúvida sobre qual é a boa.
