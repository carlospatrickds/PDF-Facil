# PDF Fácil Compactador — PWA

O site pode ser instalado pelo navegador, abre em janela própria e funciona com ou sem internet.

## Configuração
- Nome: PDF Fácil Compactador
- Nome curto: PDF Fácil
- Cor do tema: `#002b66`
- Exibição: `standalone`
- Endereço (CNAME): https://pdf-facil.calculojus.app.br/

## Como funciona com e sem internet
- **Com internet:** cada página, CSS e JS é conferido no servidor ao abrir. O usuário recebe a versão publicada mais recente e a cópia offline é renovada em seguida.
- **Sem internet:** é usada a última cópia guardada no aparelho.
- **Internet travada:** se o servidor não responder em 5 segundos, é usada a cópia guardada.
- **App já aberto:** a versão nova entra quando o usuário troca de página, recarrega ou reabre o app.

O que fica guardado:
- Na primeira visita: todas as páginas e as bibliotecas leves (cerca de 2 MB).
- Depois de instalar: também o motor de compactação (cerca de 14 MB) e o OpenCV (usado na câmera). Sem instalar, eles são guardados na primeira vez que a ferramenta é usada.

## Publicar uma nova versão
1. Envie os arquivos alterados ao GitHub, como sempre. Não é preciso mexer no `sw.js`.
2. Se criar uma página ou arquivo novo, inclua o nome na lista `SITE_FILES` do `sw.js`.
3. Se trocar a versão de uma biblioteca externa, atualize o endereço em `LIB_FILES` do `sw.js`.

## Instalar no computador (Chrome ou Edge)
1. Abra https://pdf-facil.calculojus.app.br/ com internet.
2. Clique em **Instalar**, no topo, e confirme. Em janelas estreitas (até 900 px), o botão fica dentro do menu ☰.
3. Deixe o app aberto com internet por cerca de um minuto, para guardar o que é usado offline.

Se o botão não aparecer, use o ícone de instalação na barra de endereço ou o menu do navegador.

## Instalar no Android (Chrome)
1. Abra o site com internet.
2. Toque no menu ☰ e em **Instalar**. Confirme.
3. Abra o app uma vez com internet e aguarde cerca de um minuto.

Se a opção não aparecer, abra o menu ⋮ do Chrome e escolha **Instalar app** ou **Adicionar à tela inicial**.

## Instalar no iPhone e iPad (Safari)
O Safari não oferece a instalação por botão; por isso ele não aparece.
1. Abra o site no Safari.
2. Toque em **Compartilhar** e em **Adicionar à Tela de Início**.
3. Abra o app pelo ícone uma vez, com internet, e aguarde cerca de um minuto.

## Ícones
O desenho original está em `assets/logo.svg`. Os quatro PNG de `assets/icons` foram gerados a partir dele. No topo do site, o mesmo desenho aparece na cor de cada ferramenta.
