# PDF Compactador Online

Aplicação estática para GitHub Pages. O processamento é feito localmente no navegador por Ghostscript compilado para WebAssembly e executado em Web Worker.

## Publicação
O site usa a branch `main` e a pasta raiz. GitHub Pages: Settings > Pages > Deploy from a branch > main > /(root).

## Motor de compressão
- Ghostscript WebAssembly, baseado no projeto [ghostscript-pdf-compress.wasm](https://github.com/laurentmmeyer/ghostscript-pdf-compress.wasm).
- Binário WASM e runtime carregados sob demanda pelo jsDelivr (aprox. 14 MB).
- Perfis: Screen 96 DPI, eBook 150 DPI, Printer 200 DPI e Prepress 300 DPI.
- Processamento em Web Worker para manter a interface responsiva.
- O PDF é lido no dispositivo e não é enviado a um servidor da aplicação.

## Progresso
Ghostscript WASM não fornece percentual confiável por página nesta integração. A interface informa as etapas reais e o tempo decorrido; não apresenta percentual fictício durante a execução.

## Limitações importantes
- Arquivos muito grandes podem exigir vários gigabytes de memória. PDFs na faixa de 400–500 MB podem falhar dependendo da RAM disponível e dos limites do navegador.
- A entrada é carregada no heap do WebAssembly; esta implementação não faz processamento em blocos nem promete suporte ilimitado.
- Preserve sempre o PDF original e confira páginas com fotografias, mapas, transparências, fontes e textos pequenos.
- Documentos assinados digitalmente podem perder a validade da assinatura após reprocessamento.
- Os perfis são presets do Ghostscript combinados com resolução-alvo; o resultado depende do conteúdo do PDF.

## Licença
Ghostscript é distribuído sob AGPL-3.0 ou licença comercial pela Artifex. O runtime WASM utilizado deriva de projeto AGPL-3.0. Este projeto deve manter os avisos de licença e disponibilizar o código-fonte correspondente conforme as obrigações aplicáveis da AGPL-3.0. Consulte a licença antes de redistribuir ou oferecer o serviço publicamente.
