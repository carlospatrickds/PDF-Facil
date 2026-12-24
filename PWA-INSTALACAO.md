# PDF Compactador Fácil — PWA com modo offline

## Comportamento
- Online: as páginas HTML são obtidas da publicação atual; arquivos estáticos usam cache com atualização em segundo plano. Bibliotecas externas são armazenadas quando carregadas pela primeira vez.
- Offline: o aplicativo abre a última versão armazenada e reutiliza bibliotecas externas previamente acessadas.
- A instalação e o cache exigem HTTPS (GitHub Pages atende a esse requisito).

## Primeira utilização
Abra cada ferramenta ao menos uma vez com internet para que suas páginas, scripts e bibliotecas sejam armazenados. Para garantir melhor cobertura, visite Compactar, Juntar, Dividir, Editar, Imagens para PDF e QR Code e Links, incluindo o scanner inteligente se for utilizá-lo.

## Atualizações
Ao voltar a ficar online, o navegador busca os arquivos atuais. Arquivos locais podem ser servidos do cache enquanto a cópia atualizada é baixada; navegações seguintes usam a versão atual. O cache antigo é limpo quando uma nova versão do Service Worker é ativada.

## Limitações importantes
- O modo offline não consegue fornecer arquivos externos que nunca tenham sido carregados anteriormente.
- O motor Ghostscript/WASM e o OpenCV são dependências externas; precisam ser carregados uma vez online e podem depender de recursos auxiliares próprios. O funcionamento integral offline dessas duas ferramentas ainda precisa ser validado em navegador real.
- Links externos, WhatsApp e recursos online obviamente exigem conexão.
- O cache offline não armazena PDFs pessoais nem arquivos que o usuário selecionar ou gerar.
