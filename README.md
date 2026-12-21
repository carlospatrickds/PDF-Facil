# PDF Compactador Online

Protótipo estático para GitHub Pages. O processamento é feito no navegador com Ghostscript WebAssembly (worker).

## Publicar
1. No repositório, abra Settings > Pages.
2. Em Build and deployment, selecione Deploy from a branch.
3. Escolha a branch main e a pasta /(root).
4. Salve e aguarde a publicação.
5. O endereço esperado será https://carlospatrickds.github.io/compacta-pdf/

## Como a compactação funciona
O Ghostscript (WASM) reescreve o PDF reduzindo a resolução das imagens e recomprimindo-as em JPEG. Os perfis de 72 a 200 DPI forçam a recompressão; o perfil de 300 DPI preserva as imagens quando possível. Se o resultado não ficar menor que o original, o app baixa o original e avisa.

## Recursos
- Progresso real por página e estimativa de tempo restante (lido da saída do Ghostscript).
- Perfil "Personalizado": escolha DPI e qualidade JPEG.
- Cache do motor via service worker (`sw.js`): após o primeiro uso o motor (~14 MB) não é baixado de novo e funciona offline. Requer HTTPS (GitHub Pages já atende) ou localhost.

## Privacidade
O arquivo é lido e processado no dispositivo do visitante; não é enviado para um servidor da aplicação. O motor Ghostscript é carregado de CDN na primeira abertura, portanto é necessária conexão com a internet.
