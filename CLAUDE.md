# Memo Calc

Calculadora "linha a linha" (estilo bloco de notas): cada linha é uma expressão, com variáveis (`a=2`) reutilizáveis nas linhas seguintes. Desktop com Electron + Vue 3 + Vite + TypeScript; cálculos com `mathjs`.

## Comandos

- `npm install` — instala dependências
- `npm run dev` — roda o app em desenvolvimento (Vite + Electron)
- `npm run build` — checa tipos (`vue-tsc`), builda e empacota (`electron-builder`)

Não há testes automatizados nem linter configurados (ver `docs/PLANO.md`).

## Estrutura

- `electron/main`, `electron/preload` — processo principal e preload do Electron
- `src/App.vue` — troca entre as páginas (Calculadora / Setup)
- `src/views/Calculator.vue` — **núcleo do app**: linhas, avaliação, variáveis, atalhos
- `src/views/Setup.vue` + `src/views/setup/*` — telas About, HowToUse, Shortcuts
- `src/components/menus/MainMenu.vue` — menu superior
- `src/assets/scss` — estilos globais e fontes (Ubuntu Mono)

## Como a calculadora funciona

- Cada linha é `{ text, result, variable?, usedVariable?, expression? }`.
- `prepareLineContext(i)` reavalia a linha e propaga para as linhas seguintes que usam a variável.
- Linha `nome=expr` define a variável `nome`; vale para as linhas abaixo dela. `$nome=expr`, `$nome 10` e `$nome10` também definem, e toda variável (com ou sem `$`) aparece como tag (parsing em `src/utils/variables.ts`).
- Sempre existe uma linha vazia no fim; duas vazias seguidas são colapsadas.

## Convenções

- Idioma: respostas e docs em português; código e nomes de variáveis em inglês.
- Estilo do código existente: Options API (`defineComponent`), tabs, SCSS scoped.
- Mantenha as telas `Shortcuts.vue` e `HowToUse.vue` atualizadas ao criar/alterar atalhos ou recursos.
- Mudanças simples e objetivas; evite dependências novas sem necessidade.

## Fluxo de Git (regra do Gustavo, vale para todos os projetos)

1. Nunca commitar direto na `master`. Sempre criar uma branch nova e abrir PR para `master`.
2. O nome da branch começa com um prefixo de tipo: `feat/`, `fix/`, `chore/`, `infra/`, `docs/`, `refactor/` etc. Ex.: `feat/undo-redo`.
3. Um assunto por branch/PR; descrição do PR curta e em português.

## Cuidados

- Antes de rodar código/comandos que alterem algo, perguntar ao Gustavo (preferência dele).
- Explicações simples, objetivas e didáticas, com visuais quando ajudar.

## Release

1. PR mudando a versão: `npm version X.Y.Z --no-git-tag-version`.
2. Após o merge, na `master`: `git tag vX.Y.Z; git push origin vX.Y.Z`.
3. A action `.github/workflows/release.yml` gera os instaladores (Windows e Linux) e cria a release. Não há auto-update.
