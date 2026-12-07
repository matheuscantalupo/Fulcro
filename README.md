# Fulcro

Aplicativo didático e 100% offline para estudantes de **Engenharia Mecânica** projetarem elementos de máquinas a partir de parâmetros de entrada, com atualização em tempo real, equações passo a passo em KaTeX e animações parametrizadas em escala.

> **Aviso:** Ferramenta didática. Confira sempre os resultados com a bibliografia da disciplina (ex.: Budynas & Nisbett).

## Captura de tela

<!-- Substitua após gerar as capturas finais da janela principal -->
![Captura de tela do Fulcro](docs/screenshot-placeholder.png)

## Recursos

- **Cálculo instantâneo:** sem botão "Calcular" — qualquer alteração atualiza resultados, avisos e animação imediatamente.
- **Passo a passo em KaTeX (`i`):** cada resultado exibe a equação utilizada, a substituição numérica e o valor final.
- **Animações parametrizadas e em escala:** controles de pausar/retomar e velocidade (`0,25×` a `4×`), respeitando `prefers-reduced-motion`.
- **Visualização clara de avisos:** alertas não bloqueantes no estilo GNOME / libadwaita.
- **Persistência local:** os últimos parâmetros de cada módulo são salvos automaticamente em `localStorage`.
- **Temas claro e escuro:** acompanha o sistema com alternância manual (`Ctrl + D`).
- **Exportação rápida:** copiar resumo dos resultados ou imprimir / salvar PDF (`Ctrl + P`).

## Módulos disponíveis (v0.1.0)

1. **Freio a Disco:** modos *Espaço ilimitado* e *Espaço limitado*, tabela de materiais (seco/óleo e personalizado), diâmetros calculados e adotados, pressão real e força de aplicação.
2. **Freio a Tambor (sapata interna articulada):** sapatas autoenergizante e autodesenergizante, momentos `Mn` e `Mf`, força `Fa`, torques `T1`, `T2` e `T_total`, distribuição senoidal de pressão e alerta de autotravamento.
3. **Molas Helicoidais de Compressão (projeto estático):** materiais ASTM A227, A228, A229, A232 e A401, diâmetros padronizados, fatores `Kw`/`Ks`, `τs`, `Sut`, `Ssy`, `n`, espiras `Na`/`Nt`, comprimentos `Ls`/`L0` e verificação de flambagem.
4. **Engrenagens Cilíndricas de Dentes Retos:** geometria completa (`d`, `da`, `df`, `db`, `p`, `a`), razão de contato, torque, forças `Wt` e `Wr`, fator dinâmico `Kv`, interpolação do fator de Lewis `Y` e perfil evolvente animado.
5. **Rodas Dentadas e Corrente de Rolos:** passos ANSI 25 a 120, comprimento em número par de passos, distância entre centros ajustada, velocidade linear, potência de projeto vs. potência admissível por carreiras (1 a 4).

**Planejados para a Fase 2 (marcados como *Em breve* na barra lateral):** Embreagem de Disco, Rolamentos (Vida L10), Parafusos de Potência, Correias em V, Eixos, Juntas Parafusadas, Molas de Tração e Molas de Torção.

## Como baixar e executar (Linux AppImage)

1. Acesse a página **Releases** deste repositório e baixe o arquivo `.AppImage` mais recente.
2. Dê permissão de execução ao arquivo:
   ```bash
   chmod +x Fulcro_*.AppImage
   ```
3. Execute o aplicativo:
   ```bash
   ./Fulcro_*.AppImage
   ```
4. Caso o sistema informe erro relacionado ao FUSE (`libfuse.so.2`), execute com:
   ```bash
   ./Fulcro_*.AppImage --appimage-extract-and-run
   ```

## Como desenvolver

### Pré-requisitos

- Node.js 20+ e npm
- Para empacotamento desktop (Tauri v2 no Ubuntu/Debian):
  ```bash
  sudo apt-get update && sudo apt-get install -y \
    build-essential curl wget file libwebkit2gtk-4.1-dev libxdo-dev \
    libssl-dev libayatana-appindicator3-dev librsvg2-dev librsvg2-bin patchelf
  ```
- Rust estável (`rustup`)

### Comandos principais

```bash
npm install          # Instalar dependências
npm run dev          # Rodar versão web (http://localhost:3000)
npm test             # Rodar testes unitários (Vitest)
npm run lint         # Verificar tipagem TypeScript
npm run icons        # Gerar ícones a partir de assets/icon.svg
npm run tauri dev    # Rodar janela desktop Tauri em desenvolvimento
npm run build:appimage # Gerar o AppImage
```

## Referências bibliográficas

- BUDYNAS, R. G.; NISBETT, J. K. *Elementos de Máquinas de Shigley*.
- Diretrizes de Interface Humana do Projeto GNOME (*libadwaita HIG*).

## Apoie o projeto

O Fulcro é um projeto independente e gratuito para estudantes de Engenharia Mecânica. Se o aplicativo ajudou nos seus estudos, você pode apoiar o desenvolvimento via Pix:

- **Recebedor:** MATHEUS ANTONIO DA SILVA CANTALUPO
- **Chave Pix:** `dc81880d-4bc4-43b8-bf05-9c6ddcaaeea1`
- **Cidade:** RIO DE JANEIRO

## Licença

Distribuído sob a licença **GPL-3.0-or-later**. Veja o arquivo [LICENSE](LICENSE).
