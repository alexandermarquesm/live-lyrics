# 🎵 Live Lyrics - Extensão para o Firefox

Uma extensão moderna para o **Mozilla Firefox** que detecta automaticamente a música que você está escutando no navegador (no **YouTube**, **YouTube Music** ou **Spotify Web**) e exibe a letra sincronizada (*estilo karaokê*) em um widget flutuante no canto da tela.

---

## ✨ Recursos

- 🎧 **Detecção Automática**: Funciona instantaneamente no YouTube, YouTube Music e Spotify Web.
- 🎤 **Sincronia em Tempo Real (Karaokê)**: Acompanha o tempo da música e rola a letra destacando o verso que está tocando no momento.
- 🪟 **Widget Flutuante Moderno**: Design escuro translúcido (*glassmorphism*), arrastável para qualquer canto da tela e com memorização de posição.
- ➖ **Modo Minimizado**: Recolha o painel em uma pílula discreta com animação de equalizador quando quiser foco na navegação.
- 🔍 **Busca Manual Integrada**: Caso o vídeo do YouTube tenha um título diferente, você pode ajustar o nome da música e do artista em um clique.
- 🗛 **Ajuste de Fonte**: Aumente ou diminua o tamanho do texto para leitura confortável.
- ⏸ **Ajuste de Sincronia**: Pause apenas a letra enquanto o vídeo continua e retome quando a voz alcançar o trecho exibido. Use **Redefinir** para voltar à sincronia original.
- 🔒 **Totalmente Isolado**: Desenvolvido com **Shadow DOM**, garantindo que nenhum estilo do site visitado quebre o visual do widget e vice-versa.

---

## 🚀 Como Carregar e Testar no Firefox (Passo a Passo)

Como esta é a sua primeira extensão, veja como é simples colocá-la para rodar em modo de desenvolvedor no Firefox:

1. Abra o **Mozilla Firefox**.
2. Na barra de endereços, digite:
   ```text
   about:debugging#/runtime/this-firefox
   ```
   e pressione `Enter`.
3. Na seção **Extensões temporárias**, clique no botão **"Carregar extensão temporária..."** (*Load Temporary Add-on...*).
4. Navegue até a pasta do projeto:
   ```text
   /home/inir/projects/LyricsExtension
   ```
5. Selecione o arquivo **`manifest.json`** e clique em **Abrir**.
6. Pronto! A extensão **"Live Lyrics"** estará ativa no seu navegador! 🎉

---

## 🎶 Testando na Prática

1. Abra uma nova aba no [YouTube](https://www.youtube.com), [YouTube Music](https://music.youtube.com) ou [Spotify Web](https://open.spotify.com).
2. Dê play em qualquer música (ex: *Queen - Bohemian Rhapsody*, *Coldplay - Viva La Vida*, *Adele - Rolling in the Deep*).
3. O widget aparecerá no canto superior direito com a letra e começará a acompanhar o áudio em tempo real!
4. **Dica**: Você pode arrastar o painel pelo cabeçalho para onde quiser, e ele se lembrará da posição mesmo ao trocar de aba!

---

## 📁 Estrutura do Projeto

```
LyricsExtension/
├── manifest.json            # Manifesto WebExtension (Manifest V3 do Firefox)
├── icons/                   # Ícones da extensão (16px a 128px)
├── background/
│   └── background.js        # Gerencia estado global e consulta a API LRCLIB
├── content/
│   ├── detector.js          # Injetado no YouTube/Spotify para ler a música e o tempo
│   ├── overlay.js           # Injeta o widget flutuante via Shadow DOM
│   └── overlay.css          # Estilos com Glassmorphism, animações e tema escuro
└── popup/
    ├── popup.html           # Menu rápido ao clicar no ícone da barra de ferramentas
    ├── popup.css            # Estilos do popup
    └── popup.js             # Lógica de controle e atalhos rápidos
```
