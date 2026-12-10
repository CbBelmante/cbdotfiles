---
name: music-fit-length
description: Mexer na duração e nos toques de um arquivo de áudio, por amostra. (1) Ajustar a duração de uma música sem mudar o andamento — esticar (ex.: 2:10 para 2:42) ou encurtar, repetindo ou removendo um bloco inteiro de compassos com emenda inaudível; mede BPM e fase da grade por autocorrelação e monta com crossfade de potência constante que não desloca a grade. Não é time-stretch. (2) Extrair um toque isolado (one-shot) de um efeito sonoro e montar variações de N repetições — mapeia cada ataque com pico, cauda, espaço livre depois e limpeza da entrada, e empilha as repetições somando as caudas com ganho único para todo o conjunto. Quatro scripts TypeScript rodados com bun, só precisam de ffmpeg. Independe de editor — a saída é sempre WAV.
when_to_use: Ativa quando a música acabar antes do vídeo, quando precisar encaixar uma trilha num tempo alvo, fazer loop sem emenda audível, encurtar faixa sem cortar seco, ou quando perguntarem o BPM, a grade de compassos ou a estrutura de energia de um arquivo de áudio. Ativa também ao planejar onde inserir material novo numa montagem já sincronizada com a música. E ativa em trabalho de efeito sonoro: separar os toques de um arquivo de SFX, isolar um sino/batida/passo/clique de uma gravação com vários, criar as variações 1x/2x/3x de um toque, descobrir quantos ataques um arquivo tem e onde estão, ou decidir qual toque de uma gravação dá para extrair limpo.
version: 1.1.0
appliesTo: controller
---

# Mexer na duração e nos toques de um áudio

Dois trabalhos, um par de scripts para cada:

| trabalho | scripts | o que faz |
|---|---|---|
| **Duração** | `analyze.ts` + `build.ts` | esticar/encurtar faixa sem mudar o andamento |
| **One-shot** | `hits.ts` + `oneshot.ts` | isolar um toque de um SFX e montar 1x/2x/3x |

Os dois seguem a mesma divisão: um script **mede e recomenda**, o outro **monta**.
O que mede imprime a linha de comando do que monta, já preenchida.

Precisa de `ffmpeg` no PATH e `bun`. A saída é sempre WAV — serve em qualquer editor.

---

# Parte 1 — ajustar a duração de uma música

Esticar ou encurtar uma faixa mantendo o andamento, com emenda que não se ouve.

## Por que não time-stretch

Esticar 2:10 para 2:42 são +24% de duração. Em time-stretch isso deixa a música
24% mais lenta, e isso se ouve na hora. A saída honesta é **repetir um trecho**
(ou **remover** um, para encurtar).

---

## Uso

```bash
cd skills/music-fit-length/scripts

# 1. medir e escolher o ponto de emenda
bun run analyze.ts "faixa.mp3"

# 2. montar (o analyze imprime esta linha pronta)
bun run build.ts "faixa.mp3" saida.wav --p1 20.27 --p2 52.27

# encurtar: mesma sintaxe, com --cut
bun run build.ts "faixa.mp3" curta.wav --p1 20.27 --p2 52.27 --cut
```

Opções do `analyze.ts`: `--block-bars 16` (tamanho do bloco, em compassos),
`--beats-per-bar 4`, `--top 12`.
Opções do `build.ts`: `--fade 0.2` (crossfade em segundos), `--cut`.

---

## Como funciona

### 1. Achar a grade rítmica

Decodifica em **mono 8 kHz** de propósito: para ritmo, velocidade importa mais que
fidelidade. Depois, três etapas:

- **Envelope de energia** — RMS em janelas de 10 ms.
- **Fluxo de ataque** — diferença *positiva* entre janelas consecutivas. Onde a
  energia sobe há um ataque; queda não interessa.
- **Autocorrelação** do fluxo entre 60 e 180 BPM. O atraso que mais casa é o
  período da batida. Depois varre a fase, maximizando o fluxo sobre a grade.

### 2. Escolher o bloco

O bloco repetido precisa ser **múltiplo de compasso**, senão a música tropeça.
Prefira **múltiplos de 8 compassos**: 8 compassos é a unidade de frase na maior
parte da música popular e de trilha, e respeitá-la é o que separa uma emenda
"certa no papel" de uma que soa natural.

### 3. Escolher onde emendar

Para cada par `(p1, p2)` com `p2 = p1 + bloco`, compara por correlação
normalizada os **2 segundos que ANTECEDEM cada ponto**.

O detalhe que importa: compara o que vem **antes**, não o que vem depois. A emenda
salta de `p2` **de volta** para `p1`, então o que precisa combinar é a música que
desemboca em cada um dos dois pontos.

Confira também as energias nos dois pontos. Similaridade alta com energias muito
diferentes indica trecho parecido em forma, mas não em intensidade.

### 4. Montar sem perder o alinhamento

O ingênuo é cortar em `p2` e colar `p1` com crossfade. Mas crossfade **encurta** o
material, e a grade de compassos se desloca.

A montagem correta:

```
saída = X[0 .. p2]
      + crossfade( X[p2 .. p2+L] , X[p1 .. p1+L] )
      + X[p1+L .. p2]
      + X[p2 .. fim]
```

O crossfade usa como material de **saída** o trecho que vinha depois de `p2` —
justamente o que seria descartado. Assim não consome tempo de ninguém:

```
comprimento final = N + (p2 − p1)      exato
```

Curvas de **potência constante** (`cos`/`sin`), 200 ms por padrão.

E repare na última linha: o bloco repetido termina na amostra `p2`, e a próxima é
`X[p2]`. A **segunda emenda é matematicamente perfeita** — é o som continuando de
onde saiu. Só a primeira precisa de crossfade.

---

## Conferir o resultado, não o processo

Rode o `analyze.ts` **no arquivo gerado**:

- **BPM e fase** devem ser idênticos aos do original.
- **Duração** deve ser `original ± bloco`, exata. O `build.ts` avisa se não for.
- Opcional: maior salto entre amostras vizinhas na emenda. Abaixo de ~8000 (em
  16-bit) não é clique audível.

Uma confirmação vem de graça: ao detectar acentos na faixa estendida, os do bloco
original reaparecem com força **idêntica** deslocados do tamanho do bloco. O loop
se denuncia sozinho.

### Caso de referência

`Seven Seas` (Alexander Nakarada), 130,75 s → 162,75 s:
120,0 BPM, fase 0,270 s, melhor par **20,27 → 52,27** (similaridade 0,793,
energias 10898 vs 11157). Resultado manteve 120,0 BPM e fase 0,270, batidas
260 → 324 (+64 = exatos 16 compassos).

---

## O que o método NÃO garante

Ele garante que a emenda é **tecnicamente** invisível: sem clique, sem buraco, sem
perder o compasso. Não garante que seja **musicalmente** boa — se a melodia voltar
num ponto que soa como déjà-vu estranho, só ouvido pega.

**Sempre peça para a pessoa ouvir o ponto da emenda**, informando o timecode exato
(o `build.ts` imprime). Guarde a lista de candidatos: se ela não gostar, gerar a
alternativa leva um minuto.

---

## Encaixar na timeline depois

Esticar no **meio** da faixa desloca tudo que já estava sincronizado depois do
ponto de inserção. Duas consequências:

1. É preciso fazer **ripple do mesmo tamanho no vídeo**, para os cortes seguirem
   casados com os mesmos momentos da música — movendo vídeo **e** áudio juntos.
2. Isso abre um buraco do tamanho do bloco, que é exatamente o espaço novo para
   preencher com material.

Esticar **antes do fade final** preserva tudo que já está sincronizado e só
acrescenta cauda, sem abrir buraco no miolo.

São trabalhos bem diferentes: **pergunte qual dos dois antes de mexer.**

Para executar o ripple dentro dos apps Craft, veja a skill `artcraft-control`.

---

---

# Parte 2 — one-shot de efeito sonoro

Gravação de SFX quase nunca vem com um toque limpo e sozinho. Vem com uma
série deles, sobrepostos. O trabalho é achar qual dá para recortar inteiro e
depois montar as variações.

## Uso

```bash
cd skills/music-fit-length/scripts

# 1. mapear os ataques e ver quais são extraíveis
bun run hits.ts "sfx.mp3"

# 2. montar o conjunto (o hits imprime esta linha pronta)
bun run oneshot.ts "sfx.mp3" sino --at 14.8762 --tail 2.5 --times 1,2,3
```

Opções do `hits.ts`: `--rise 9` (subida em dB que conta como ataque),
`--floor -42` (piso de ruído), `--gap 0.12` (mínimo entre duas batidas),
`--group 0.6` (silêncio que separa uma badalada da seguinte),
`--tail -40` (quantos dB abaixo do pico a cauda termina).

Opções do `oneshot.ts`: `--tail 1.0` (comprimento do recorte),
`--times 1,2,3`, `--interval 0.4` (espaçamento entre ataques), `--pre 0.015`
(ar antes do ataque), `--fade-in 0.003`, `--fade-out 0.05`.

---

## Como funciona

### 1. Achar os ataques

Envelope RMS em janelas de 5 ms, na taxa cheia — timing de transiente precisa
de resolução, ao contrário do ritmo da Parte 1. Um ataque é uma **subida** de
`--rise` dB sobre as janelas anteriores, acima do piso, com debounce de
`--gap`.

Cada disparo é então **recuado até o vale que o antecede**. O detector dispara
no meio da subida, porque o envelope é uma média e atrasa. Sem esse recuo o
recorte come o ataque — justamente a parte que dá identidade ao som.

### 2. Escolher a unidade ANTES de medir

**Esta é a decisão que manda em todo o resto, e é a que se erra.**

Sino sacudido não dá uma batida só: dá uma rajada delas, e o ouvido escuta a
rajada inteira como **um** toque — uma *badalada*. Aí existem duas unidades
possíveis no mesmo arquivo:

| unidade | o que é | quando serve |
|---|---|---|
| **badalada** | o gesto inteiro, com suas N batidas | "o som do sino"; é quase sempre esta |
| **batida** | um ataque avulso dentro do gesto | sino percutido uma vez só, limpo |

O `hits.ts` reporta as duas: **BADALADAS** primeiro, por ser a unidade usual, e
a tabela de ATAQUES depois, para quando a batida avulsa é o que se quer. Duas
batidas caem na mesma badalada quando o intervalo entre elas é menor que
`--group`.

Não adivinhe qual o outro lado quer: "sino 1x" quase sempre significa **uma
badalada**, não uma batida. Se houver dúvida, pergunte apontando um timecode
do arquivo — é a forma mais rápida de alinhar, e o `hits.ts` já imprime os
timecodes de todas as badaladas.

### 3. As quatro medidas que decidem

Para cada ataque o `hits.ts` mede:

- **pico** (dBFS) — quão forte é o toque.
- **cauda** (s) — do ataque até o envelope cair `--tail` dB abaixo do **pico
  do próprio toque**. Medir a partir do pico, não do ataque: no ataque o
  envelope ainda está no vale e cruzaria o limiar na hora, dando cauda zero.
- **livre** (s) — espaço até o ataque seguinte. Se for menor que a cauda, o
  recorte traz o toque vizinho dentro.
- **antes** (dB) — nível nos 100 ms que ANTECEDEM o ataque, relativo ao pico
  do toque. É a medida que falta na maioria das ferramentas: um toque pode ter
  todo o espaço do mundo depois e ainda assim ser sujo, porque **nasce em cima
  da cauda do anterior**.

`limpo = sim` exige as três condições: cauda real, cauda que cabe, e entrada
silenciosa. Arquivo sem nenhum `limpo` não é falha do detector — é a verdade
sobre a gravação, e o script diz isso e oferece o melhor compromisso.

Para **badalada** valem as análogas: `duração` é o gesto todo (da primeira
batida até a cauda morrer depois da última), `silêncio depois` é o que sobra
até a badalada seguinte, e `antes` diz se ela nasce do silêncio. Uma badalada
pode ser extraível inteira mesmo quando nenhuma batida dela é — foi o caso do
arquivo de referência abaixo.

### 4. Montar as repetições

As cópias **se somam com sobreposição**, não se concatenam. Sino repetido soa
assim: quando o segundo toque entra, a cauda do primeiro ainda está tocando.
Concatenar daria um resultado com buraco entre os toques, que não existe no
instrumento real.

O recorte leva fade de entrada curtíssimo (tira o degrau da primeira amostra,
e se igualado ao `--pre` ainda abafa resíduo na entrada) e fade de saída na
cauda truncada, senão o corte estala.

### 5. Ganho único para o conjunto

Somar camadas aumenta o pico, então o alvo é −1 dBFS. O detalhe que importa:
o ganho é calculado na variação **mais alta** e aplicado **igual a todas**.

Normalizar cada arquivo por conta própria faria o 1x sair tão alto quanto o
3x — e aí o conjunto perde a relação entre as partes, que é exatamente o que
se espera dele ao montar na timeline.

---

## Conferir o resultado, não o processo

Rode o `hits.ts` **nos arquivos gerados**. É contraprova de graça:

- **Confira na unidade em que você trabalhou.** Se o recorte foi badalada,
  `saida_1x.wav` tem de dar **1 badalada**, o `_2x` **2**, o `_3x` **3** — e a
  contagem de batidas tem de ser múltipla da do 1x (7 → 14 → 21). Se o recorte
  foi batida avulsa, a conta é na tabela de ataques: 1 → 2 → 3.
- Se o 3x acusar menos camadas que o esperado, duas colaram de mais perto que o
  detector resolve — aumente `--interval`.
- Primeira e última amostra devem ser **0** (os fades funcionaram).
- Nenhuma amostra no teto de ±32767.

Sobre salto entre amostras vizinhas: aqui o limiar de ~8000 da Parte 1 **não
vale**. Ataque de sino é transiente de verdade e salta bem mais que isso. O
que importa é **onde** está o maior salto: se é no ataque (primeiras dezenas
de ms), é o som; se é numa borda ou num ponto de emenda, é defeito.

### Caso de referência

`Hand bell ringing sound effect` (43,35 s, mp3 44,1 kHz — o "96 kHz" do nome
é só marketing): **3 badaladas**, de 7, 11 e 11 batidas, com 29 ataques no
total entre 5,57 s e 15,55 s.

| # | início | batidas | gesto | pico | silêncio depois | antes |
|---|---|---|---|---|---|---|
| 1 | 5,542 s | 7 | 2,150 s | −0,1 dBFS | 1,921 s | −69,5 dB |
| 2 | 9,613 s | 11 | 2,774 s | −0,9 dBFS | 0,444 s | −85,8 dB |
| 3 | 12,831 s | 11 | 2,464 s | 0,0 dBFS | 28,056 s | −45,1 dB |

As três nascem do silêncio: **qualquer uma serve como 1x**. A badalada 1 foi a
escolhida (é a que a pessoa apontou, "do segundo 5 ao 7").

Cauda: 2,150 s no limiar padrão de −40 dB, mas **2,714 s até −70 dB** — e há
1,9 s de silêncio depois, então cabe pegar o decaimento inteiro. Vale medir com
`--tail -60`/`-70` sempre que houver folga; o padrão de −40 dB corta cauda que
ainda se ouve.

Intervalo de 3,3 s entre badaladas, que é o ritmo do próprio arquivo (3,218 s
entre a badalada 2 e a 3) — copiar a cadência da gravação é o palpite mais
seguro para soar natural.

```bash
bun run oneshot.ts "Hand bell....mp3" sino \
  --at 5.542 --tail 2.72 --pre 0.02 --interval 3.3 --times 1,2,3
```

Saída: 2,740 / 6,040 / 9,340 s, todas a −1,0 dBFS, conferidas em 1/2/3
badaladas e 7/14/21 batidas.

**A lição deste arquivo:** nenhuma *batida* avulsa dele é extraível limpa — são
sinos sacudidos, as batidas se sobrepõem do começo ao fim. Na primeira tentativa
isso me levou a entregar um recorte de batida única, ruim, quando a unidade
pedida era a badalada, que é trivialmente limpa. **Erre a unidade e todo o resto
da medição fica certo e inútil.**

## O que o método NÃO garante

Que o recorte é **tecnicamente** limpo: sem estalo nas bordas, sem clipe, sem
toque vizinho dentro, e com os níveis coerentes entre as variações.

Não garante que o toque escolhido seja o que a pessoa quer ouvir — gravação de
SFX tem toques com timbres e intensidades diferentes, e qual deles é "o" som
é escolha dela. **Sempre mande ouvir o 1x e o 3x**: o 1x define o som, o 3x
mostra se a soma das caudas embarrou. A lista do `hits.ts` fica guardada: se
ela não gostar, trocar o `--at` e gerar de novo leva um minuto.

---

## Saída em WAV, não MP3

Se a origem for MP3, re-encodar MP3 sobre MP3 perde qualidade à toa, e todo NLE
prefere PCM. O `build.ts` grava WAV 44,1 kHz 16-bit estéreo direto, sem passar
pelo ffmpeg na volta.
