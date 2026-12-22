/**
 * Live Lyrics - Content Script de Detecção de Música
 * Injetado no YouTube, YouTube Music e Spotify Web para detectar a reprodução em tempo real.
 */

(function () {
  let lastSentState = {
    title: '',
    artist: '',
    mediaId: '',
    currentTime: 0,
    isPlaying: false
  };

  /**
   * Limpa títulos de vídeos do YouTube removendo tags como (Official Video), [4K], etc.
   */
  function cleanTitleAndArtist(rawTitle, rawArtist, isMusicService = false) {
    if (!rawTitle) return { title: '', artist: rawArtist || '' };

    // Se já é Spotify ou YouTube Music, os dados já vêm separados e limpos
    if (isMusicService && rawArtist) {
      return {
        title: rawTitle.trim(),
        artist: rawArtist.trim()
      };
    }

    let title = rawTitle;
    let artist = rawArtist || '';

    // Remove clichês comuns do YouTube
    const noiseRegex = /\s*[\(\[](?:official\s*(?:music\s*)?video|video\s*oficial|clipe\s*oficial|music\s*video|official\s*audio|audio\s*oficial|lyrics?|remastered|remaster|4k|hd|hq|live|ao\s*vivo|visualizer|letra|legendado)[\)\]]/gi;
    title = title.replace(noiseRegex, '').trim();

    // Se o título está no formato "Artista - Música"
    if (title.includes(' - ')) {
      const parts = title.split(' - ');
      if (parts.length >= 2) {
        artist = parts[0].trim();
        title = parts.slice(1).join(' - ').trim();
      }
    }

    // Remove citações como "feat. ...", "ft. ..." do final do título se houver
    title = title.replace(/\s*[\(\[]?(?:ft\.?|feat\.?)\s+[^)\]]+[\)\]]?/gi, '').trim();

    // Remove aspas excedentes
    title = title.replace(/^["']|["']$/g, '').trim();
    artist = artist.replace(/^["']|["']$/g, '').trim();

    return { title, artist };
  }

  /**
   * Converte strings de tempo como "03:45" para segundos
   */
  function parseTimeString(timeStr) {
    if (!timeStr) return 0;
    const parts = timeStr.trim().split(':').map(Number);
    if (parts.length === 2) {
      return (parts[0] || 0) * 60 + (parts[1] || 0);
    } else if (parts.length === 3) {
      return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
    }
    return 0;
  }

  /**
   * Extrai dados de reprodução do YouTube Music
   */
  function extractYTMusic() {
    const video = document.querySelector('video');
    const titleEl = document.querySelector('.title.ytmusic-player-bar');
    const bylineEl = document.querySelector('.byline.ytmusic-player-bar');
    const artistLink = bylineEl ? bylineEl.querySelector('a') : null;
    const artworkEl = document.querySelector('.image.ytmusic-player-bar') || document.querySelector('img.ytmusic-player-bar');

    if (!titleEl || !titleEl.textContent.trim()) return null;

    const rawTitle = titleEl.textContent.trim();
    // Pega o primeiro link do artista ou corta pelo separador de ponto
    const rawArtist = artistLink ? artistLink.textContent.trim() : (bylineEl ? bylineEl.textContent.split('•')[0].trim() : '');

    const { title, artist } = cleanTitleAndArtist(rawTitle, rawArtist, true);

    return {
      site: 'ytmusic',
      title,
      artist,
      duration: video ? video.duration : 0,
      currentTime: video ? video.currentTime : 0,
      isPlaying: video ? !video.paused && video.currentTime > 0 : false,
      artwork: artworkEl ? artworkEl.src : ''
    };
  }

  /**
   * Extrai dados de reprodução do YouTube padrão
   */
  function extractYouTube() {
    const videos = Array.from(document.querySelectorAll('video'));
    const video = videos.find(v => !v.paused && v.currentTime > 0) ||
                  document.querySelector('video.html5-main-video') ||
                  videos[0];
    if (!video) return null;

    let rawTitle = '';
    const titleEl = document.querySelector('h1.ytd-watch-metadata yt-formatted-string') ||
                    document.querySelector('#title h1 yt-formatted-string');
    if (titleEl) {
      rawTitle = titleEl.textContent.trim();
    } else {
      rawTitle = document.title.replace(/\s*-\s*YouTube$/, '').trim();
    }

    if (!rawTitle) return null;

    let rawArtist = '';
    const channelEl = document.querySelector('#channel-name a') || document.querySelector('ytd-channel-name a');
    if (channelEl) {
      rawArtist = channelEl.textContent.trim();
    }

    const { title, artist } = cleanTitleAndArtist(rawTitle, rawArtist, false);

    // Extrai a thumbnail real do vídeo no YouTube
    let artwork = '';
    let mediaId = '';
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const videoId = urlParams.get('v');
      if (videoId) {
        mediaId = videoId;
        artwork = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      } else {
        const ogImage = document.querySelector('meta[property="og:image"]');
        if (ogImage && ogImage.content) artwork = ogImage.content;
      }
    } catch (e) {}

    return {
      site: 'youtube',
      mediaId,
      title,
      artist,
      duration: video.duration || 0,
      currentTime: video.currentTime || 0,
      isPlaying: !video.paused && !video.ended && video.currentTime > 0,
      artwork
    };
  }

  /**
   * Extrai dados de reprodução do Spotify Web
   */
  function extractSpotify() {
    const titleEl = document.querySelector('[data-testid="context-item-info-title"] a') ||
                    document.querySelector('[data-testid="context-item-info-title"]') ||
                    document.querySelector('[data-testid="track-info-name"]');
    if (!titleEl || !titleEl.textContent.trim()) return null;

    const rawTitle = titleEl.textContent.trim();

    const artistEl = document.querySelector('[data-testid="context-item-info-subartists"] a') ||
                     document.querySelector('[data-testid="context-item-info-subartists"]') ||
                     document.querySelector('[data-testid="track-info-artists"]');
    const rawArtist = artistEl ? artistEl.textContent.trim() : '';

    const artworkEl = document.querySelector('[data-testid="cover-art-image"]');
    const playBtn = document.querySelector('[data-testid="control-button-playpause"]');
    const isPlaying = playBtn ?
      (playBtn.getAttribute('aria-label')?.toLowerCase().includes('pausar') ||
       playBtn.getAttribute('aria-label')?.toLowerCase().includes('pause')) : false;

    // Tempo de reprodução
    const posEl = document.querySelector('[data-testid="playback-position"]');
    const durEl = document.querySelector('[data-testid="playback-duration"]');
    const currentTime = posEl ? parseTimeString(posEl.textContent) : 0;
    const duration = durEl ? parseTimeString(durEl.textContent) : 0;

    const { title, artist } = cleanTitleAndArtist(rawTitle, rawArtist, true);

    return {
      site: 'spotify',
      title,
      artist,
      duration,
      currentTime,
      isPlaying,
      artwork: artworkEl ? artworkEl.src : ''
    };
  }

  /**
   * Executa a inspeção dependendo da URL atual
   */
  function detectNowPlaying() {
    const url = window.location.href;

    if (url.includes('music.youtube.com')) {
      return extractYTMusic();
    } else if (url.includes('youtube.com')) {
      return extractYouTube();
    } else if (url.includes('spotify.com')) {
      return extractSpotify();
    }

    return null;
  }

  /**
   * Verifica e envia atualizações para o background script
   */
  function checkAndUpdate() {
    const info = detectNowPlaying();
    if (!info || !info.title) return;

    // Notifica diretamente a página local para 0ms de latência
    window.dispatchEvent(new CustomEvent('live-lyrics-local-playback', { detail: info }));

    const songChanged = info.title !== lastSentState.title || info.artist !== lastSentState.artist ||
      (info.mediaId || '') !== lastSentState.mediaId;
    const playChanged = info.isPlaying !== lastSentState.isPlaying;
    const timeChanged = Math.abs(info.currentTime - lastSentState.currentTime) >= 0.25;

    if (songChanged || playChanged || (info.isPlaying && timeChanged)) {
      lastSentState = {
        title: info.title,
        artist: info.artist,
        mediaId: info.mediaId || '',
        currentTime: info.currentTime,
        isPlaying: info.isPlaying
      };

      browser.runtime.sendMessage({
        type: 'PLAYBACK_UPDATE',
        payload: info
      }).catch(() => {
        // Contexto pode estar recarregando
      });
    }
  }

  // Intervalo regular de 350ms para acompanhamento suave da letra
  setInterval(checkAndUpdate, 350);

  // Escuta eventos diretos do elemento de mídia se houver
  function attachMediaListeners() {
    const media = document.querySelector('video, audio');
    if (media && !media.dataset.lyricsAttached) {
      media.dataset.lyricsAttached = 'true';
      ['play', 'pause', 'seeked', 'timeupdate', 'ratechange'].forEach(evt => {
        media.addEventListener(evt, checkAndUpdate);
      });
    }
  }

  // Permite clicar na letra para avançar a música para aquele momento
  window.addEventListener('live-lyrics-seek', (e) => {
    const time = e.detail?.time;
    if (typeof time === 'number' && !isNaN(time)) {
      const media = document.querySelector('video, audio');
      if (media) {
        media.currentTime = time;
      }
    }
  });

  setInterval(attachMediaListeners, 1500);
  attachMediaListeners();

  console.log('[LiveLyrics] Detector ativo na aba:', window.location.hostname);
})();
