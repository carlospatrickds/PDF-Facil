# PDF Compactador Online

Protótipo estático para GitHub Pages. O processamento é feito no navegador com pdf-lib.

## Publicar
1. No repositório, abra Settings > Pages.
2. Em Build and deployment, selecione Deploy from a branch.
3. Escolha a branch main e a pasta /(root).
4. Salve e aguarde a publicação.
5. O endereço esperado será https://carlospatrickds.github.io/compacta-pdf/

## Estado atual
Esta é uma primeira interface funcional de upload, leitura/regravação e download. A biblioteca pdf-lib pode regravar a estrutura e remover metadados básicos, mas NÃO faz redução de resolução nem recompressão das imagens incorporadas. Por isso, os perfis DPI exibidos na tela ainda não alteram a resolução das imagens. O tamanho final pode diminuir pouco, permanecer semelhante ou até aumentar.

O próximo passo técnico é integrar um mecanismo real de processamento de imagens em JavaScript/WebAssembly, sem rasterizar páginas inteiras, e testar PDFs grandes. Navegadores podem precisar de bastante memória para arquivos de centenas de MB.

## Privacidade
O arquivo é lido e processado no dispositivo do visitante; não é enviado para um servidor da aplicação. A biblioteca pdf-lib é carregada de CDN, portanto a primeira abertura requer conexão com a internet.
