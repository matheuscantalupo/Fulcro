# Fulcro

Aplicativo didático e 100% offline para estudantes de **Engenharia Mecânica** projetarem elementos de máquinas a partir de parâmetros de entrada, com atualização em tempo real, equações passo a passo em KaTeX e animações parametrizadas em escala.

> **Aviso:** Ferramenta didática. Confira sempre os resultados com a bibliografia da disciplina (ex.: Budynas & Nisbett).

## Capturas de tela

| Freio a Disco (tema claro) | Molas Helicoidais — Fadiga (tema escuro) |
| :---: | :---: |
| ![Interface principal do Fulcro no módulo Freio a Disco em tema claro](docs/screenshots/freio-a-disco-claro.png) | ![Módulo de Molas de Compressão em modo dinâmico de fadiga no tema escuro](docs/screenshots/molas-fadiga-escuro.png) |
| **Engrenagens Cilíndricas de Dentes Retos** | **Passo a passo em KaTeX** |
| ![Engrenamento evolvente animado em escala com vetores de força Wt e Wr](docs/screenshots/engrenagens-retas.png) | ![Modal de cálculo passo a passo exibindo equações em KaTeX](docs/screenshots/passo-a-passo-katex.png) |

## Recursos

- **Cálculo instantâneo:** sem botão "Calcular" — qualquer alteração atualiza resultados, avisos e animação imediatamente.
- **Notação de livro didático:** todos os rótulos, resultados, alertas e diagramas SVG exibem subscritos e sobrescritos reais (ex.: $F_{\text{máx}}$, $p_{\text{real}}$, $L_{10h}$, $W_t$).
- **Passo a passo em KaTeX (`i`):** cada resultado exibe a equação utilizada, a substituição numérica e o valor final.
- **Animações parametrizadas e em escala:** controles de pausar/retomar e velocidade (`0,25×` a `4×`), respeitando `prefers-reduced-motion`.
- **Visualização clara de avisos:** alertas não bloqueantes no estilo GNOME / libadwaita.
- **Persistência local:** os últimos parâmetros de cada módulo são salvos automaticamente em `localStorage`.
- **Temas claro e escuro:** acompanha o sistema com alternância manual (`Ctrl + D`).
- **Exportação rápida:** copiar resumo dos resultados ou imprimir / salvar PDF (`Ctrl + P`).

## Módulos disponíveis (v0.3.0 — 13 módulos)

### Freios e Embreagens
1. **Freio a Disco:** modos *Espaço ilimitado* e *Espaço limitado*, tabela de materiais (seco/óleo e personalizado), diâmetros calculados e adotados ($D_i$ e $D_o$), pressão real ($p_{\text{real}}$) e força de aplicação.
2. **Freio a Tambor (sapata interna articulada):** sapatas autoenergizante e autodesenergizante, momentos $M_n$ e $M_f$, força $F_a$, torques $T_1$, $T_2$ e $T_{\text{total}}$, distribuição senoidal de pressão e alerta de autotravamento.
3. **Embreagem de Disco:** critérios de desgaste uniforme e pressão uniforme, raio médio de atrito ($r_m$), força axial requerida, pressão atuante, fator de segurança e perfil radial $p(r)$.

### Elementos Elásticos
4. **Molas Helicoidais de Compressão:** projeto estático e **projeto dinâmico (fadiga)** com materiais ASTM A227–A401, critérios de Goodman, Gerber e Sines, Zimmerli com/sem jateamento, frequência natural (*surging*), flambagem e diagrama de fadiga $\tau_m \times \tau_a$.
5. **Molas Helicoidais de Tração:** pré-tensão inicial ($F_i$) automática ou manual, rigidez com espiras equivalentes, tensões críticas de flexão ($\sigma_A$) e torção ($\tau_B$) nos ganchos.
6. **Molas Helicoidais de Torção:** rigidez angular $k'$, deflexão máxima em graus e voltas, tensão de flexão na fibra interna e verificação de folga no mandril.

### Transmissões
7. **Engrenagens Cilíndricas de Dentes Retos:** geometria completa, razão de contato, torque, forças $W_t$ e $W_r$, fator dinâmico $K_v$, fator de Lewis $Y$ e perfil evolvente animado.
8. **Rodas Dentadas e Corrente de Rolos:** passos ANSI 25 a 120, comprimento em número par de passos, distância entre centros ajustada, velocidade linear e potência admissível por carreiras (1 a 4).
9. **Correias em V:** seções clássicas A–E, velocidade linear, comprimento primitivo ($L_p$), tensão centrífuga $F_c$, trações $F_1$ e $F_2$ e força resultante nos eixos.

### Apoios e Eixos
10. **Rolamentos (Vida $L_{10}$):** esferas e rolos, carga radial equivalente $P$, vida nominal $L_{10h}$, fator de confiabilidade Weibull $a_1$ (ISO 281) e capacidade dinâmica requerida $C_{\text{req}}$.
11. **Eixos:** dimensionamento e verificação sob flexo-torção alternada e média pelos critérios **DE-Goodman**, **DE-Gerber** e escoamento de Langer ($n_y$).

### Parafusos e Juntas
12. **Parafusos de Potência:** perfis quadrado, Acme e trapezoidal, torques para levantar ($T_R$) e abaixar ($T_L$), condição de autotravamento, eficiência e tensão equivalente de von Mises no núcleo.
13. **Juntas Parafusadas:** bitolas métricas M6–M24 e classes ISO 4.6–12.9, rigidez do parafuso $k_b$ e dos membros $k_m$ (cone de 30°), pré-carga ($F_i$), fatores $n_p$, $n_L$ e $n_0$ contra separação.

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

- Node.js 22+ e npm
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
