---
name: theme-check
description: Verificar se há cores hardcodadas no código que deveriam usar variáveis do tema. TRIGGER: após implementar componentes com CSS, antes de commitar mudanças visuais, ou quando o usuário pedir para verificar cores.
user-invocable: true
allowed-tools: Bash, Read, Grep, Glob
---

# Theme Check

1. Consulte @../../CLAUDE.md e @../../README.md para descobrir:
   - Sistema de tema do projeto (arquivo fonte, prefixo de variáveis CSS)
   - Arquivo de definição do tema (ex: `config/theme.ts`, `theme.css`, etc.)

2. Leia o arquivo de definição do tema para conhecer as variáveis disponíveis

3. Busque cores hardcodadas em arquivos de componentes e estilos:
   - Padrões: `#xxx`, `#xxxxxx`, `rgb(`, `rgba(`, `hsl(`
   - Em arquivos: `**/*.vue`, `**/*.css`, `**/*.scss`, `**/*.ts`

4. Ignore exceções legítimas:
   - Arquivo fonte do tema (source of truth)
   - Arquivos gerados automaticamente
   - Valores dentro de `rgba()` que referenciam variáveis CSS
   - Cores em SVGs inline
   - Badges em markdown

5. Para cada violação, sugira a variável CSS correspondente consultando o arquivo de definição do tema
