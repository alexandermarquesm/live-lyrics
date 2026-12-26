# 🎵 Live Lyrics

Extensão para Firefox e Zen Browser que exibe letras de músicas em um painel flutuante enquanto você ouve no YouTube, YouTube Music ou Spotify Web. As letras são buscadas no [LRCLIB](https://lrclib.net/).

## Recursos

- Detecta músicas em reprodução nos serviços compatíveis.
- Destaca os versos e acompanha a reprodução quando há letra sincronizada disponível.
- Permite pausar e retomar a letra para ajustar a sincronia com a voz.
- Oferece modo de leitura sem rolagem ou destaque automático dos versos.
- Oferece busca manual por música e artista.
- Permite mover, redimensionar e minimizar o painel, além de ajustar o tamanho da fonte.
- Exibe o painel na aba em que a música foi detectada.
- Exibe letras sem sincronização quando essa é a versão disponível.

## Instalação temporária

1. Clone ou baixe este repositório e descompacte-o, se necessário:

   ```bash
   git clone https://github.com/alexandermarquesm/live-lyrics.git
   ```

2. No Firefox ou Zen Browser, acesse `about:debugging#/runtime/this-firefox`.
3. Em **Extensões temporárias**, clique em **Carregar extensão temporária**.
4. Selecione o arquivo `manifest.json` na pasta do projeto.

A extensão permanece instalada até o navegador ser fechado. Para usá-la novamente, repita os passos de carregamento. Após alterar os arquivos da extensão, clique em **Recarregar** na mesma página e atualize as abas em que deseja usá-la.

## Como usar

1. Abra o YouTube, YouTube Music ou Spotify Web e reproduza uma música.
2. Quando uma letra for encontrada, abra o painel pelo ícone da extensão, se ele não aparecer automaticamente.
3. Use o botão de busca no painel para procurar outra letra pelo título ou artista.
4. Se a letra estiver adiantada, clique em **Pausar letra** e depois em **Retomar letra** quando a voz alcançar o trecho exibido. Use **Redefinir** para voltar à sincronia original.

Os controles de sincronia aparecem para letras com marcação de tempo. A disponibilidade e a precisão das letras dependem do LRCLIB e da identificação da música.

## Permissões

A extensão solicita acesso às abas, ao armazenamento do navegador e aos sites visitados. O painel é exibido na aba de reprodução, embora a extensão ainda execute seu script de painel em outras páginas e compartilhe atualizações entre abas. A consulta ao LRCLIB usa o título e, quando disponível, o artista e a duração da música para buscar a letra.

Consulte a [política de privacidade](PRIVACY.md) para saber mais sobre os dados utilizados e os serviços externos.

## Publicação

Para preparar um pacote ZIP para envio à Mozilla, execute `python3 scripts/build.py`. O arquivo será criado em `dist/`. Consulte [PUBLICACAO.md](PUBLICACAO.md) para conhecer os passos de revisão e envio.

## Estrutura

```text
live-lyrics/
├── manifest.json       # Configuração e permissões da extensão
├── background/         # Estado da reprodução e busca de letras no LRCLIB
├── content/            # Detecção de mídia e painel flutuante
├── icons/              # Ícones da extensão
└── popup/              # Arquivos da interface de popup
```

## Licença

Este projeto está disponível sob a [licença MIT](LICENSE).
