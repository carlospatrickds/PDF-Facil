# PDF Compactador Fácil — PWA

O site foi preparado para instalação pelo navegador, sem service worker e sem suporte offline. A instalação abre o site em uma janela própria e continua buscando a versão publicada no endereço oficial.

## Configuração
- Nome: PDF Compactador Fácil
- Nome curto: PDF Fácil
- Cor do tema: `#002b66`
- Exibição: `standalone`
- Escopo e início: raiz do site (`./`)
- Endereço configurado pelo CNAME: https://pdf-facil.calculojus.app.br/

## Instalar no computador (Chrome/Edge)
1. Publique os arquivos no GitHub Pages e abra https://pdf-facil.calculojus.app.br/ em uma conexão HTTPS.
2. Aguarde o navegador oferecer a instalação. Quando o evento de instalação estiver disponível, o botão **Instalar** aparecerá no cabeçalho.
3. Clique em **Instalar** e confirme.
4. O PDF Fácil será aberto em uma janela própria. Depois da instalação, o botão deixa de aparecer.

Se o botão não aparecer, abra o menu do Chrome e procure a opção **Instalar PDF Compactador Fácil** ou **Instalar página como app**, caso o navegador a ofereça.

## Instalar no Android
1. Abra o site no Chrome.
2. Quando o botão **Instalar** aparecer, toque nele e confirme.
3. Se o botão não aparecer, abra o menu ⋮ e escolha **Instalar app** ou **Adicionar à tela inicial**, conforme a versão do navegador.

## iPhone e iPad
O Safari no iOS não dispara o evento `beforeinstallprompt`. Por isso, o botão automático não aparece. Para adicionar manualmente:
1. Abra o site no Safari.
2. Toque em **Compartilhar**.
3. Escolha **Adicionar à Tela de Início**.

## Observações técnicas
- Não há service worker, cache offline ou funcionamento sem conexão.
- O código remove registros antigos de service worker que possam ter ficado de versões anteriores.
- O botão automático depende do evento `beforeinstallprompt`, oferecido por navegadores compatíveis quando os critérios de instalação forem atendidos.
- O ícone `assets/logo.png` não existia no ZIP de origem. Os quatro ícones foram criados a partir do conceito visual do documento PDF com setas de compressão, usando a cor do tema solicitada.
- A instalação e a exibição efetiva do botão no domínio público dependem da publicação HTTPS e do reconhecimento do manifesto pelo navegador.
