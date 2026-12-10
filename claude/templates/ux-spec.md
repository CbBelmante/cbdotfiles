# UX Spec — [Nome da Feature/Tela]

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-UX-pink?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-1.0-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-PLANEJADO-gray?style=for-the-badge)

</div>

**[1-2 linhas — o que esta tela/feature faz]**

---

## Visão Geral

**Objetivo**: [o que o usuário consegue fazer]
**Personas**: [quem usa]
**Fluxo**: [onde se encaixa na jornada]

---

## Layout

### Wireframe

```
┌─────────────────────────────────────┐
│  Header / Navigation                │
├─────────────────────────────────────┤
│                                     │
│  [Área principal]                   │
│                                     │
├─────────────────────────────────────┤
│  Footer / Actions                   │
└─────────────────────────────────────┘
```

### Breakpoints

| Breakpoint | Largura | Comportamento |
|------------|---------|---------------|
| Mobile | < 768px | [stack vertical] |
| Tablet | 768-1024px | [2 colunas] |
| Desktop | > 1024px | [layout completo] |

---

## Estados dos Componentes

| Estado | Visual | Comportamento |
|--------|--------|---------------|
| Default | [descrição] | [interação] |
| Hover | [descrição] | [interação] |
| Active | [descrição] | [interação] |
| Disabled | [descrição] | [interação] |
| Loading | [descrição] | [interação] |
| Error | [descrição] | [interação] |
| Empty | [descrição] | [interação] |

---

## Fluxo Principal (Happy Path)

1. Usuário [ação] → Sistema [resposta]
2. Usuário [ação] → Sistema [resposta]
3. Resultado: [estado final]

---

## Acessibilidade

- [ ] Navegação por teclado (Tab, Enter, Escape)
- [ ] ARIA labels em elementos interativos
- [ ] Contraste mínimo 4.5:1
- [ ] Focus visible
- [ ] Sem informação apenas por cor

---

## Animações

| Elemento | Trigger | Animação | Duração |
|----------|---------|----------|---------|
| [elemento] | [evento] | [tipo] | [ms] |

Respeitar `prefers-reduced-motion`.

---

*📅 Criado em*: [DD MMM AA]
*📋 Versão*: 1.0
