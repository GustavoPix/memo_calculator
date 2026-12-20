# Plano de correções e melhorias

Legenda: P1 = pedido pelo Gustavo (fazer já) · P2 = próximo · P3 = depois.

## P1 — Pedidos atuais (uma branch/PR cada)

| # | Item | Branch sugerida | Como |
|---|------|-----------------|------|
| 1 | Resultado como `0.33333331` | `fix/float-precision` | Formatar com `math.format(r, { precision: 14 })` e/ou `mathjs` com `number: 'BigNumber'`; mostrar o valor limpo, copiar o valor limpo |
| 2 | Desfazer/refazer (Ctrl+Z / Ctrl+Y), até 30 passos | `feat/undo-redo` | Pilha de snapshots do array `lines` (limite 30); Ctrl+Z desfaz, Ctrl+Y / Ctrl+Shift+Z refaz |
| 3 | Aviso (toast) ao usar atalho | `feat/shortcut-toast` | Componente `Toast.vue` que mostra "Copiado", "Linha limpa", "Desfeito"… por ~1,5 s |
| 4 | Variáveis em azul | `feat/variable-highlight` | Camada de destaque atrás do `<input>`; nomes de variáveis em azul da mesma paleta |
| 5 | Primeira linha ativa ao abrir | `fix/focus-first-line` | Focar o input 0 no `mounted` |

## P2 — Correções

- Variável sem valor definido vira `0` silenciosamente; mostrar erro/indicação.
- `calcSetVariable` ignora tudo após o 2º `=` (`a=b=3`).
- `calcSetExpression` troca variável por texto; usar `scope` do mathjs em vez de substituir string.
- `inputEventUp` reavalia a cada tecla solta (inclusive setas); avaliar só quando o texto mudar (`@input`).
- Remover `pressedKeys` frágil (Ctrl preso se a janela perde foco); usar `event.ctrlKey`.
- Suporte a Cmd (macOS) nos atalhos.
- Limpar boilerplate do template (README, CHANGELOG, `HelloWorld.vue`, `demos/`, `vite.config.flat.txt`) e `package.json` (nome, descrição, autor).

## P3 — Melhorias

- Salvar linhas ao fechar e restaurar ao abrir (localStorage).
- Separador de milhar e formatação por idioma (pt-BR).
- Testes (Vitest) para a lógica de cálculo, extraída do componente para `src/utils/calc.ts`.
- Lint/format (ESLint + Prettier) e GitHub Actions de build/typecheck.
- Autocompletar de variáveis.
