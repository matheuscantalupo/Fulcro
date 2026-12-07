# Contribuindo com o Fulcro

Obrigado pelo interesse em melhorar o **Fulcro**!

## Como contribuir

1. Faça um *fork* do repositório e crie uma *branch* a partir de `main`:
   ```bash
   git checkout -b feat/meu-novo-modulo
   ```
2. Instale as dependências e verifique o ambiente:
   ```bash
   npm install
   npm test
   npm run lint
   ```
3. Ao adicionar um novo elemento de máquina:
   - Separe as fórmulas puras em `src/modules/<elemento>/calc.ts`.
   - Adicione testes unitários em `src/modules/<elemento>/calc.test.ts` com valores de referência bibliográfica.
   - Registre o módulo em `src/modules/registry.ts`.
   - Mantenha o código 100% cliente e compatível com uso offline.
4. Garanta que `npm run lint`, `npm test` e `npm run build` passem antes de abrir o Pull Request.
