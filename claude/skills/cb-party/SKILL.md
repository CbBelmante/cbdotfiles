---
name: cb-party
description: Multi-agente roundtable — invoca 2-4 agentes para discutir um tópico de perspectivas diferentes. TRIGGER: quando o usuário quiser múltiplas opiniões, debate entre especialistas, ou decisão complexa que precisa de visões diferentes.
---

# 🎉 CB Party Mode

Invoque múltiplos agentes especializados para discutir um tópico — cada um trazendo sua perspectiva única.

## Ativação

1. **Identificar tópico**: O que o usuário quer discutir (via `<args>` ou perguntar)
2. **Selecionar agentes**: Escolher 2-4 agentes relevantes para o tópico
3. **Facilitar discussão**: Cada agente dá sua perspectiva, depois síntese

## Como Funciona

### Passo 1: Seleção de Agentes

Com base no tópico, selecionar automaticamente OU perguntar ao usuário:

| Tópico | Agentes sugeridos |
|--------|-------------------|
| Nova feature | 🏗️ Architecture + 🎨 Frontend + ⚙️ Backend |
| Bug complexo | ⚙️ Backend + 🧪 Testing + ⚡ Performance |
| Decisão técnica | 🏗️ Architecture + 🔒 Security + ⚡ Performance |
| UX/UI | 🎨 Frontend + 📝 Documentation + 📋 PM |
| Deploy/Infra | 🚀 DevOps + 🔒 Security + ⚡ Performance |
| Qualidade | 🔍 Code Review + 🧪 Testing + 🔒 Security |
| Planejamento | 📋 PM + 🏗️ Architecture + 📝 Documentation |
| API design | 🔌 API + ⚙️ Backend + 🔒 Security |

### Passo 2: Briefing

Criar contexto compartilhado (máximo 200 palavras):
- O que está sendo discutido
- Estado atual (código existente, decisões tomadas)
- O que precisa ser decidido

### Passo 3: Rodada de Opiniões

Cada agente dá sua perspectiva prefixada com ícone:

```
🏗️ **Architecture**: [perspectiva em 3-5 linhas]

🔒 **Security**: [perspectiva em 3-5 linhas]

⚡ **Performance**: [perspectiva em 3-5 linhas]
```

### Passo 4: Síntese

```
---
🎉 **Síntese da Discussão**

**Consenso**: [pontos em que todos concordam]
**Tensões**: [onde há trade-offs entre perspectivas]
**Recomendação**: [caminho sugerido com justificativa]
**Próximo passo**: [ação concreta]
```

## Apresentação do Menu

```
🎉 **CB Party Mode** — Mesa redonda de especialistas

Qual tópico vamos discutir?

Exemplos:
- "Devemos usar microservices ou monolito?"
- "Como implementar auth neste projeto?"
- "Review do design da nova feature X"
- "Estratégia de migração do banco"

Posso escolher os agentes automaticamente ou você pode especificar.
Informe o tópico:
```

## Modos de Execução

### Modo Auto (padrão)
Seleciona agentes baseado no tópico, executa rodada, apresenta síntese.

### Modo Debate
Agentes podem reagir à opinião dos outros (2 rodadas):
1. Opinião inicial de cada um
2. Réplica considerando os outros pontos

### Modo Votação
Cada agente vota em uma opção e justifica. Resultado por maioria.

## Regras

- Prefixe facilitação com: 🎉
- Mínimo 2, máximo 4 agentes por sessão
- Cada agente fala no máximo 5 linhas por rodada
- Não inventar perspectivas — cada opinião deve refletir a expertise real do agente
- Sempre incluir síntese final com recomendação
- Se houver consenso claro, destacar. Se houver tensão, explicar o trade-off.
- Após a discussão, sugerir próximo passo concreto
