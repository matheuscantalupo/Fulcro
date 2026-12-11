# Registro de Alterações (Changelog)

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.
O formato segue o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [SemVer](https://semver.org/lang/pt-BR/).

## [0.3.0] - 2026-12-11

### Melhorado
- **Notação tipográfica de fórmulas em toda a interface:** todos os símbolos com subscritos e sobrescritos (como $F_{\text{máx}}$, $p_{\text{real}}$, $D_i$, $D_o$, $L_{10h}$, $W_t$, $W_r$, $k_b$, $k_m$, $n_p$, $n_0$, entre outros) agora são renderizados com subscritos e sobrescritos reais de livro didático em rótulos, cartões de resultados, alertas, títulos do passo a passo, barra lateral e diagramas SVG animados nos 13 módulos.

## [0.2.0] - 2026-12-11

### Adicionado
- **Projeto dinâmico de molas de compressão (fadiga):** critérios de Goodman modificado, Gerber e Sines, limite de resistência à torção de Zimmerli (com e sem jateamento *shot-peened*), fator de segurança ao escoamento de Langer, frequência natural (*surging*) e diagrama animado $\tau_m \times \tau_a$.
- **Todos os 8 módulos da Fase 2 agora ativos na barra lateral por categoria:**
  - **Embreagem de Disco** (desgaste uniforme e pressão uniforme, gráfico radial de pressão $p(r)$).
  - **Rolamentos (Vida L10)** (esferas/rolos, carga equivalente $P$, vida $L_{10h}$ e fator de confiabilidade Weibull $a_1$).
  - **Parafusos de Potência** (roscas quadrada, Acme e trapezoidal, torque de levantamento/abaixamento, autotravamento e von Mises no núcleo).
  - **Correias em V** (seções A–E, tensão centrífuga $F_c$, ramos $F_1$/$F_2$, força nos eixos e comprimento $L_p$).
  - **Eixos** (dimensionamento e verificação por DE-Goodman, DE-Gerber e Langer sob flexo-torção).
  - **Juntas Parafusadas** (rigidez do parafuso $k_b$ e cone de 30° dos membros $k_m$, pré-carga, separação e sobrecarga).
  - **Molas de Tração** (pré-tensão inicial $F_i$ e tensões críticas nos ganchos — flexão na seção A e torção em B).
  - **Molas de Torção** (rigidez angular $k'$, deflexão $\theta$, tensão na fibra interna e folga no mandril).
- **AppImage Linux:** barra de título integrada no estilo GNOME/libadwaita com botões de minimizar, maximizar/restaurar e fechar garantidos após instalação, redimensionamento por bordas/cantos e categoria `Education;Science;Engineering;` no menu de aplicativos com metadados AppStream.

## [0.1.0] - 2026-12-07

### Adicionado
- Interface inspirada no GNOME HIG / libadwaita com temas claro e escuro, navegação lateral responsiva e painel "Passo a passo" em KaTeX.
- Módulo **Freio a Disco** (modos espaço ilimitado e espaço limitado, tabela de materiais seco/óleo e personalizado, animação térmica e de pressão).
- Módulo **Freio a Tambor** (sapata interna articulada autoenergizante e autodesenergizante, momentos `Mn` e `Mf`, força `Fa`, torques e alerta de autotravamento).
- Módulo **Molas Helicoidais de Compressão** (projeto estático com materiais ASTM, verificação de flambagem, hélice animada e curva força × deflexão).
- Módulo **Engrenagens Cilíndricas de Dentes Retos** (perfil evolvente real, razão de contato, flexão de Lewis e vetores `Wt`/`Wr`).
- Módulo **Rodas Dentadas e Corrente de Rolos** (passos ANSI 25–120, número par de passos, distância entre centros ajustada e corrente animada).
- Diálogo "Sobre o Fulcro" e modal "Apoie o Fulcro" com geração local de QR Code e payload Pix estático (BR Code EMV + CRC16-CCITT).
- Empacotamento Tauri v2 para Linux (AppImage) e fluxos de CI/CD no GitHub Actions.
