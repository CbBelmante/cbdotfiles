---
name: artcraft-control
description: Como dirigir os apps da família Craft (FilmCraft, EffectCraft, ArtCraft) pelo terminal — o CLI que mora dentro do AppImage e precisa ser extraído, o canal de controle que exige porta E token de 64 hex (sem o token ele se desabilita em silêncio), os dois modos (headless e --bridge no app aberto), a unidade de ticks (254016000000 = 1 s), a pegadinha de setParam usar tempo de TIMELINE enquanto setInterpolation usa mediaTime, o fato de keyframes andarem com o clipe mas marcadores NÃO andarem em ripple, como fazer ripple em lote sem desalinhar trilhas, e a disciplina de verificar por frame exportado em vez de confiar no "ok" do comando. Vale para edição de vídeo, cor, áudio e export dirigidos por agente.
when_to_use: Ativa quando a tarefa envolver FilmCraft, EffectCraft, ArtCraft ou qualquer app .AppImage da Storyteller — abrir, inspecionar ou editar projeto, aplicar efeito ou keyframe, mover clipes, criar texto ou gráfico, exportar, acompanhar fila de export, ou diagnosticar timeline que "bugou". Ativa também ao precisar inspecionar um .fcproj em disco sem abrir o app, e quando o usuário perguntar onde fica um efeito ou painel na interface.
version: 1.0.0
appliesTo: controller
---

# Dirigir os apps Craft pelo terminal

Os apps da Storyteller (FilmCraft para vídeo, EffectCraft para motion, ArtCraft)
são feitos para serem dirigidos por agente: **cada item de menu, botão e slider é
um comando** com id, parâmetros tipados e estado de habilitado. A UI, o CLI, um
canal JSON sobre TCP e um servidor MCP despacham **os mesmos comandos**.

No FilmCraft 0.20.1 são **718 comandos**. Vale conferir o número na versão da vez
com `commands | wc -l`, porque eles crescem a cada release.

---

## 1. O CLI mora dentro do AppImage

Não existe `filmcraft-cli` no PATH. Ele está dentro do AppImage, que é um ELF com
um squashfs grudado no fim. Para extrair **sem executar o binário**:

```bash
A=~/Applications/filmcraft-0.20.1-linux-x86_64.AppImage

# offset do squashfs = fim do ELF (e_shoff + e_shnum * e_shentsize)
python3 -I - "$A" <<'EOF'
import struct,sys
d=open(sys.argv[1],'rb').read(64)
assert d[:4]==b'\x7fELF'
print(struct.unpack_from('<Q',d,0x28)[0] + struct.unpack_from('<H',d,0x3a)[0]*struct.unpack_from('<H',d,0x3c)[0])
EOF

unsquashfs -o <OFFSET> -d /tmp/fc -q "$A" '/usr/bin/filmcraft-cli'
chmod +x /tmp/fc/usr/bin/filmcraft-cli
```

Os caminhos no filtro do `unsquashfs` são **absolutos dentro da imagem**
(`/usr/bin/...`), não `squashfs-root/usr/bin/...`.

> `grep` direto no AppImage **não serve** para descobrir se um recurso existe: o
> payload é squashfs comprimido, as strings não aparecem em claro. Zero ocorrência
> ali não prova nada. Extraia e leia o `README.md` em
> `/usr/share/doc/<app>/README.md` — ele documenta formatos, limitações e o que
> ainda não existe.

---

## 2. O canal de controle precisa de DUAS coisas

Esta é a armadilha que mais custa tempo. Subir o app com `--control PORT` **não
basta**. É preciso também um token de 64 caracteres hex, igual nos dois lados:

```bash
FILMCRAFT_CONTROL_TOKEN=<64 hex> \
  ~/Applications/filmcraft-0.20.1-linux-x86_64.AppImage --control 7777 &
```

Sem o token o servidor **se desabilita em silêncio**. A porta não abre, `ss` não
mostra listener, e o erro só aparece no log:

```
WARN filmcraft::control_server: control server disabled:
FILMCRAFT_CONTROL_TOKEN must contain 64 random hex characters
```

Log em `~/.local/share/<app>/Logs/<app>.log`. Confirme a subida antes de tentar
conectar — procure `control server listening on 127.0.0.1:PORT`.

Do lado do CLI, exporte o mesmo token e use `--bridge 127.0.0.1:7777`.

**Antes de pedir pro usuário reiniciar o app, cheque `pgrep -af` e o `cmdline` em
`/proc/<pid>/cmdline`** — dá pra ver se ele já subiu com `--control` e com qual porta.

---

## 3. Dois modos

| modo | como | para quê |
|---|---|---|
| headless | `--project a.fcproj` ou `--demo` | montar/exportar sem abrir janela |
| bridge | `--bridge 127.0.0.1:PORT` | mexer no app **aberto**, com o usuário vendo |

`render --seconds S --out f.png` só funciona **headless**. No bridge dá erro e a
alternativa é o comando `file.exportFrame` (veja §6).

---

## 4. Subcomandos que resolvem quase tudo

```
exec <id> '<json>'      um comando, resultado em JSON
run script.jsonl        lote, uma linha {"id","params"} por comando
  --keep-going          continua após falha e reporta linha a linha
commands [filtro]       lista comandos (id, label, atalho, params)
describe <id>           um comando em detalhe, com estado de habilitado
inspect [project|sequence]   árvore do projeto / sequência ativa em JSON
import <arquivo>...     importa mídia
export <saida> --preset ... --range entire
probe <media>           info de mídia
mcp                     servidor MCP no stdio
--compact               JSON de uma linha (bom para log)
```

`inspect project` devolve o objeto do projeto **direto**, não embrulhado em
`{"project": ...}`. Já `inspect` sem argumento devolve `{"project":…, "sequence":…}`.

Para lote, prefira `run` com um `.jsonl`: é um passo de undo só e o relatório diz
qual linha falhou.

---

## 5. Unidades e conversões

**Tick = 1/254016000000 de segundo.** Portanto:

```
1 s                 = 254016000000
1 frame @ 23,976    =  10594584000
1 compasso @120 BPM =  508032000000   (2 s)
```

Sempre calcule ticks em `python3` e passe o inteiro. Não arredonde para segundos.

Ao colocar um clipe, o app **encaixa no frame**: pedir 146,0 s pode resultar em
145,979 s. Depois de `timeline.place`, **releia a posição real** com `inspect`
antes de calcular keyframes em cima dela.

---

## 6. Keyframes — a pegadinha dos dois relógios

| comando | unidade de tempo |
|---|---|
| `effects.setParam` | tempo de **TIMELINE** (absoluto) |
| `graphics.set` | tempo de **TIMELINE** (absoluto) |
| `effects.setInterpolation` | **mediaTime** (relativo ao início do clipe) |
| `effects.deleteKeyframe` / `moveKeyframe` | **mediaTime** |

Misturar os dois gera `invalid parameters: no keyframe at that time`. Para
converter: `mediaTime = tempo_timeline − start_do_clipe`.

Receita de fade com suavização:

```jsonc
{"id":"effects.setParam","params":{"clip":N,"effect":"opacity","param":"opacity",
  "value":0,"time":<ticks timeline>,"keyframe":true}}
{"id":"effects.setParam","params":{"clip":N,"effect":"opacity","param":"opacity",
  "value":100,"time":<ticks timeline>,"keyframe":true}}
{"id":"effects.setInterpolation","params":{"clip":N,"effect":"opacity",
  "param":"opacity","mediaTime":<ticks relativos>,"interpolation":"easeOut"}}
```

Interpolações: `linear|bezier|autoBezier|continuousBezier|hold|easeIn|easeOut`.
Convenção: `easeOut` no keyframe de partida (sai devagar), `easeIn` no de chegada
(desacelera ao chegar).

**Escala de imagem parada não é 100.** Um PNG 1760×903 em quadro 1920×1080 entra
com `scale` ≈ 37,75 — esse é o tamanho nativo dele. Crescer até 100 estoura.
Leia o valor atual antes de animar.

---

## 7. Ripple sem desalinhar (e o que NÃO acompanha)

Não existe "inserir gap". Para abrir espaço, mova explicitamente **todos** os
clipes a partir do ponto, em um único `timeline.move`:

```jsonc
{"moves":[{"clip":id,"track":<id da trilha>,"time":<start + gap>}, ...],
 "linked":false}
```

Regras que evitam estrago:

- Liste **vídeo E áudio**. Se mover só vídeo, a música sai de sincronia.
- Use `linked:false` e liste cada clipe explicitamente, para nada mover duas vezes.
- Detecte **clipes que atravessam** o ponto de corte (`start < corte < fim`) e
  decida caso a caso: eles não podem simplesmente andar.
- O resultado traz `moved` e `overwritten`. **`overwritten` tem que vir vazio.**

### O que anda e o que não anda

| elemento | acompanha o clipe? |
|---|---|
| keyframes de efeito | **sim** — andam junto, a animação se preserva |
| marcadores de sequência | **NÃO** — pertencem à sequência, ficam parados |

Por isso, **depois de todo ripple, reposicione os marcadores**. Marcador defasado
é pior que marcador nenhum, porque engana. Foi assim que 11 marcadores foram parar
dentro de uma propaganda que eles nunca marcaram.

Se a timeline "bugou", quase sempre não é bug: é ripple que pegou umas trilhas e
não outras. Diagnostique localizando os clipes **pelo id** com `inspect` — eles
contam onde foram parar.

---

## 8. A armadilha do fade sobre o nada

Um clipe que entra em fade **por cima de uma região onde o conteúdo de baixo já
acabou** dissolve sobre preto, não sobre a imagem. O resultado é um flash escuro
no meio da transição — e ele não aparece em nenhum log, só no olho.

Antes de aplicar fade de entrada, confira que existe algo **opaco** embaixo
durante toda a rampa. Se não existir, estenda o clipe de baixo ou ponha um fundo
sólido numa trilha inferior.

Mesma regra para o fade de saída: o clipe de baixo precisa durar **mais** que o
de cima.

---

## 9. Verificar de verdade

Um `"ok":true` diz que o comando foi aceito, não que a imagem ficou certa.

**Ver o frame:**

```bash
filmcraft-cli --bridge ... exec file.exportFrame \
  '{"path":"/tmp/f.png","format":"png","target":"program","sequence":<id>,
    "time":<ticks>,"import":false}'
```

Depois abra o PNG e **olhe**. Para varrer uma transição, exporte vários tempos e
monte uma folha de contato com `magick montage`.

**Medir o que o olho não cola:**

```bash
# brilho medio: queda inesperada = flash escuro
magick f.png -colorspace Gray -format '%[fx:int(mean*100)]' info:

# quanto conteudo ha no quadro: 0% = quadro vazio (buraco entre clipes)
magick f.png -colorspace Gray -threshold 92% -format '%[fx:(1-mean)*100]' info:
```

Não escreva decodificador de PNG na mão para medir brilho — filtros de linha
quebram a conta e o número sai errado. Use o ImageMagick.

---

## 10. Export

Antes de concluir que "exportou", leia a fila:

```bash
filmcraft-cli --bridge ... exec export.queue.list
```

Confira **`range`**. Se houver In/Out marcados na timeline e o preset estiver em
"In to Out", o export sai com **1 frame** e termina em 0,2 s dizendo `done`. O
sintoma é um .mp4 de ~20 KB. Correção: `Cmd+Shift+X` (Clear In and Out) ou
`--range entire`.

Para acompanhar sem ficar consultando em laço, rode um watcher em background que
sai quando o status vira `done|failed|cancelled`.

Depois do fim, **confira o arquivo** com `ffprobe`: duração, `nb_frames`, e se a
trilha de áudio existe.

No Linux o render de cor e o encode ainda rodam em CPU; H.264 por NVENC é opt-in
em Export ▸ Hardware encoding. Uma sequência de ~3 min em 1080p leva ~5 min.

---

## 11. O `.fcproj` é JSON legível

Dá para inspecionar **sem abrir o app** e sem risco:

```bash
python3 -I -c "import json;d=json.load(open('x.fcproj'));print(d['format'],d['schema_version'])"
```

Estrutura: `project.root` (árvore de bins), `project.items` (dicionário id →
item). Cada item tem `kind`, que pode ser:

- `{"Media": {"media": {"File": {"path": "..."}}}}` — arquivo em disco
- `{"Media": {"media": {"Generator": {"Demo": "OceanSunset"}}}}` — sintético do
  demo, **não ocupa disco**
- `{"Media": {"media": {"Generator": {"ColorMatte": {"color":[1,1,1,1]}}}}}`
- `{"Sequence": {...}}` — com `video_tracks` / `audio_tracks`

Caminhos são gravados **resolvidos** (symlink já expandido). Em máquina com
`~/Outros-Arquivos -> /mnt/outros-arquivos`, o projeto grava `/mnt/...`.

---

## 12. Disciplina de trabalho

1. **`inspect` antes de agir.** O usuário edita enquanto você conversa; a timeline
   de dois minutos atrás não existe mais. Releia sempre.
2. **`file.save` + `file.saveCopy` antes de cirurgia.** Qualquer ripple, troca de
   mídia ou exclusão em lote merece uma cópia nomeada
   (`... - ANTES de <o que vai fazer>.fcproj`).
3. **Comece pelo `saveAs`** quando partir de um projeto demo: o original fica
   intacto como rede de segurança.
4. **`edit.removeUnused`** remove só mídia que nenhuma sequência usa — é seguro por
   construção. Mas sequências vazias seguram mídia: apague-as antes.
5. **Verifique e mostre.** Entregue número (duração, keyframes, brilho) e frame.

---

## 13. Limitações que não adianta tentar contornar

- **`.prproj` não abre.** O README lista como lacuna conhecida. A ponte é FCP7 XML,
  AAF ou OTIO — todos exportados *pelo Premiere*, que não roda em Linux.
  Formatos que entram: FCP7 XML (xmeml), FCPXML 1.9–1.11, OpenTimelineIO,
  CMX 3600 EDL, AAF, OMF 2.0.
- **Sem plugins** VST3 / AU / OpenFX.
- O app é **alpha**; o próprio README estima "ready for real work" em ~56% e avisa
  que Linux recebe menos teste que macOS.

---

## 14. Onde ficam as coisas na interface

Quando o usuário perguntar "onde está X", responda com o caminho **e** o atalho.
Para descobrir:

```bash
filmcraft-cli --bridge ... exec shortcuts.list '{"query":"effect"}'
```

O resultado traz `menu` (ex.: `["Window","Workspaces"]`) e `shortcuts`.

Exemplo real: o painel de efeitos é **Window ▸ Workspaces ▸ Effects**
(`Alt+Shift+4`), e o Gaussian Blur fica em **Blur & Sharpen**. Cuidado para não
indicar o homônimo em `Video Effects`, que é o **(Legacy)**; a pasta `Obsolete`
também tem 18 efeitos velhos.

Liste efeitos com `effects.list '{"kind":"Video"}'` — cada item traz `id`, `name`
e `folder`, e é o `folder` que vira o caminho na tela.

---

## Skills relacionadas

- **`music-fit-length`** — esticar ou encurtar a trilha sem mudar o andamento,
  quando a música acabar antes do vídeo. Vive fora desta skill de propósito: o
  método não depende dos apps Craft, serve em qualquer editor. Depois de esticar
  no meio da faixa, volte aqui para a seção **§7 Ripple sem desalinhar**.
