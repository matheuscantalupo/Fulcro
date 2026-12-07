# Registro de Alterações (Changelog)

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.
O formato segue o padrão [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [SemVer](https://semver.org/lang/pt-BR/).

## [0.1.0] - 2026-12-07

### Adicionado
- Interface inspirada no GNOME HIG / libadwaita com temas claro e escuro, navegação lateral responsiva e painel "Passo a passo" em KaTeX.
- Módulo **Freio a Disco** (modos espaço ilimitado e espaço limitado, tabela de materiais seco/óleo e personalizado, animação térmica e de pressão).
- Módulo **Freio a Tambor** (sapata interna articulada autoenergizante e autodesenergizante, distribuição senoidal de pressão e alerta de autotravamento).
- Módulo **Molas Helicoidais de Compressão** (projeto estático com materiais ASTM, verificação de flambagem, hélice animada e curva força × deflexão).
- Módulo **Engrenagens Cilíndricas de Dentes Retos** (perfil evolvente real, razão de contato, flexão de Lewis e vetores `Wt`/`Wr`).
- Módulo **Rodas Dentadas e Corrente de Rolos** (passos ANSI 25–120, número par de passos, distância entre centros ajustada e corrente animada na trajetória exata).
- Registro dos módulos planejados para a Fase 2 como "Em breve".
- Diálogo "Sobre o Fulcro" e modal "Apoie o Fulcro" com geração local de QR Code e payload Pix estático (BR Code EMV + CRC16-CCITT).
- Empacotamento Tauri v2 para Linux (AppImage) e fluxos de CI/CD no GitHub Actions.
