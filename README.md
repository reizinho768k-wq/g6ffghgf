# Proxy Site — versão web (Happ Proxy)

Converte o projeto APK em `C:\Users\erick\Downloads\PROXY VPN\PROJETO PROXY` para um site no GitHub que funciona com o Happ Proxy (HappProxy APK).

O site é o painel de controle e gerador de configuração. O Happ Proxy APK faz o túnel real. Ao clicar em "Install Config", o site abre o Happ Proxy e importa a configuração automaticamente (deep link), com fallback de download de arquivo `.hpc`.

## Estrutura

- `site/` — front-end estático (GitHub Pages)
- `server/` — API Node.js/Express (config, status, connect/disconnect, download `.hpc`)
- `deploy/` — instruções de deploy

## Como o fluxo funciona

1. Usuário acessa o site (GitHub Pages).
2. Ajusta servidor/porta/UUID/SNI/caminho em "Configurações" (salvo na API e no navegador).
3. Clica em **Install Config** (roxo, igual ao HappProxy).
4. Site gera o JSON da configuração, tenta abrir `happproxy://install-config?config=...` (abre o APK Happ Proxy e importa automaticamente).
5. Se o Happ Proxy não estiver instalado, o site baixa `config.hpc` e mostra botões Google Play / App Store (mesmo visual das fotos 2 e 3).
6. No Happ Proxy, o usuário conecta e o túnel VLESS sobe com as configurações do site.
7. No site, "Conectar" alterna status, ping e tempo ativo.

## Variáveis do Happ Proxy (ajustar se o pacote/esquema for diferente)

No `site/app.js` edite:
- `HAPP_SCHEME` — esquema do deep link (padrão `happproxy`)
- `HAPP_PACKAGE` — nome do pacote do APK Happ Proxy (padrão `com.happroxy.app`)

## Deploy

Front: `site/` no GitHub Pages.
Back: `server/` em Render/Railway/VPS. Defina `API_BASE_URL` no `site/app.js` apontando para o back-end.

## Segurança física

Nada aqui mexe com corpo, tensão, fumaça ou arestas. Apenas rede e configuração de proxy.
