---
name: build-check
description: Verificar se o build do projeto passa sem erros. Usar após implementar mudanças. TRIGGER: sempre que terminar de implementar código, antes de commitar, ou quando o usuário pedir para verificar o build.
user-invocable: true
allowed-tools: Bash, Read
---

# Build Check

1. Consulte @../../CLAUDE.md e @../../README.md para descobrir o framework e o comando de build do projeto (ex: `npx nuxi build`, `npm run build`, etc.)

2. Consulte `package.json` para scripts disponíveis se necessário

3. Execute o comando de build

4. Se falhar, analise os erros e reporte:
   - Arquivo e linha do erro
   - Tipo do erro (TypeScript, import, template, etc.)
   - Sugestão de correção

5. Se passar, confirme sucesso
