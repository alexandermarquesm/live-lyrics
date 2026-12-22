# Preparação para publicação na Mozilla

1. Teste a extensão no Firefox e no Zen: detecção de músicas, busca manual, troca de vídeo, sincronia, troca de abas e exibição de letras sem marcação de tempo.
2. Revise a [política de privacidade](PRIVACY.md), especialmente a descrição dos serviços externos e o contato. Publique-a em um endereço acessível ou informe seu texto na listagem da Mozilla. Se usar o GitHub para hospedá-la, envie o arquivo ao repositório primeiro.
3. Execute `python3 scripts/build.py` e use o ZIP criado em `dist/`. O pacote não é assinado e ainda não pode ser instalado como uma extensão permanente.
4. Entre no [Firefox Add-on Developer Hub](https://addons.mozilla.org/developers/), envie uma nova extensão, escolha a listagem na loja e selecione o ZIP.
5. Preencha descrição, categoria, contato de suporte e política de privacidade. Explique que a extensão envia título, artista e duração ao LRCLIB para buscar letras e que usa acesso aos sites para mostrar o painel em outras abas. Confira as declarações de dados durante o envio.
6. Corrija eventuais problemas apontados pela validação e envie a versão. A assinatura e a publicação dependem da Mozilla.

Em atualizações futuras, aumente `version` em `manifest.json`, gere um novo pacote e envie-o na página da extensão existente. Preserve o ID da extensão para que as instalações sejam reconhecidas como atualizações.

Referências: [envio de extensões](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/) e [declaração de dados](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/).
