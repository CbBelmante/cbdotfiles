# Runbook — [Nome do Procedimento]

<div align="center">

![Tipo](https://img.shields.io/badge/Tipo-RUNBOOK-red?style=for-the-badge)
![Versão](https://img.shields.io/badge/Versão-1.0-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-COMPLETO-green?style=for-the-badge)

</div>

**[1-2 linhas — quando e por que usar este runbook]**

---

## Pré-requisitos

- [ ] [ferramenta/acesso necessário]
- [ ] [permissão necessária]
- [ ] [estado esperado do sistema]

---

## Deploy

### 1. [Passo]
```bash
[comando]
```
**Resultado esperado:** [o que deve acontecer]

### 2. [Passo]
```bash
[comando]
```
**Resultado esperado:** [o que deve acontecer]

---

## Rollback

### 1. [Passo de reversão]
```bash
[comando]
```

### 2. [Verificar]
```bash
[comando de verificação]
```
**Resultado esperado:** [sistema voltou ao estado anterior]

---

## Verificação

- [ ] Health check: `[endpoint/comando]`
- [ ] Smoke test: [testar funcionalidade principal]
- [ ] Logs: [verificar se não há erros]

---

## Troubleshooting

### Problema: [Sintoma]
**Causa provável:** [o que pode ter causado]
**Solução:**
```bash
[comando de correção]
```
**Prevenção:** [como evitar no futuro]

### Problema: [Sintoma 2]
**Causa provável:** [causa]
**Solução:** [passos]
**Prevenção:** [como evitar]

---

## Monitoramento

| Métrica | Normal | Alerta | Crítico |
|---------|--------|--------|---------|
| [métrica] | [range] | [threshold] | [threshold] |

**Dashboard:** [link se existir]
**Alertas configurados:** [listar]

---

## Contatos

| Papel | Nome | Contato |
|-------|------|---------|
| Owner | [nome] | [como contatar] |
| Backup | [nome] | [como contatar] |

---

*📅 Criado em*: [DD MMM AA]
*📅 Última execução*: [DD MMM AA]
*📋 Versão*: 1.0
