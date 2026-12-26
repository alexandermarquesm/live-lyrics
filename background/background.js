/**
 * Live Lyrics - Background Service Script
 * Gerencia o estado da música, busca letras na API LRCLIB e sincroniza com as abas.
 */

// Estado global da extensão
let currentState = {
  currentSong: null,
  currentLyrics: null,
  isFetchingLyrics: false,
  settings: {
    widgetVisible: false,
    fontSize: 16,
    autoScroll: true,
    minimized: false
  }
};

// Cache em memória para evitar requisições repetidas da mesma música
const lyricsCache = new Map();
// A identidade detectada não deve ser alterada pela busca manual.
let detectedSongKey = null;
let detectedMetadataKey = null;
let manualSelection = null;
let manualSearchInProgress = false;
let lyricsRequestId = 0;

function songKey(title, artist, site, tabId, mediaId) {
  return JSON.stringify(mediaId ? [site, tabId, mediaId] : [site || 'web', tabId, title, artist]);
}

function startLyricsSearch(title, artist) {
  currentState.isFetchingLyrics = true;
  broadcastToTabs({
    type: 'LYRICS_LOADING',
    payload: { title, artist, tabId: currentState.currentSong?.tabId ?? null }
  });
  return ++lyricsRequestId;
}

function publishLyrics() {
  broadcastToTabs({
    type: 'SONG_CHANGED',
    payload: {
      song: currentState.currentSong,
      lyrics: currentState.currentLyrics,
      settings: currentState.settings
    }
  });
}

// Carrega configurações salvas no browser storage
async function loadStoredSettings() {
  try {
    const data = await browser.storage.local.get('liveLyricsSettings');
    if (data && data.liveLyricsSettings) {
      currentState.settings = { ...currentState.settings, ...data.liveLyricsSettings };
    }
  } catch (err) {
    console.warn('[LiveLyrics] Erro ao carregar configurações salvas:', err);
  }
}
loadStoredSettings();

/**
 * Converte o formato LRC [mm:ss.xx] em uma lista ordenada com segundos
 */
function parseLRC(lrcText) {
  if (!lrcText || typeof lrcText !== 'string') return null;

  const lines = lrcText.split('\n');
  const parsed = [];
  const timeRegex = /\[(\d{2}):(\d{2}(?:\.\d+)?)\]/g;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Linhas podem conter múltiplos marcadores de tempo, ex: [00:12.00][01:20.00] Texto
    const matches = [...trimmed.matchAll(timeRegex)];
    if (matches.length > 0) {
      const text = trimmed.replace(timeRegex, '').trim();
      for (const match of matches) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseFloat(match[2]);
        const totalSeconds = minutes * 60 + seconds;
        parsed.push({
          time: totalSeconds,
          text: text
        });
      }
    }
  }

  // Ordena por tempo cronológico
  parsed.sort((a, b) => a.time - b.time);
  return parsed.length > 0 ? parsed : null;
}

/**
 * Busca a letra na API pública LRCLIB
 */
async function fetchLyrics(title, artist, duration = null) {
  if (!title) return null;

  const cacheKey = `${artist || ''} - ${title}`.toLowerCase().trim();
  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey);
  }

  try {
    let result = null;

    // 1ª Tentativa: Busca exata via /api/get
    const getParams = new URLSearchParams();
    getParams.set('track_name', title);
    if (artist) getParams.set('artist_name', artist);
    if (duration && duration > 0) getParams.set('duration', Math.round(duration).toString());

    try {
      const getRes = await fetch(`https://lrclib.net/api/get?${getParams.toString()}`);
      if (getRes.ok) {
        result = await getRes.json();
      }
    } catch (e) {
      // Ignora e tenta a busca fuzzy
    }

    // 2ª Tentativa: Busca por texto (fuzzy) via /api/search
    if (!result || (!result.plainLyrics && !result.syncedLyrics)) {
      const query = artist ? `${artist} ${title}` : title;
      const searchRes = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
      if (searchRes.ok) {
        const items = await searchRes.json();
        if (Array.isArray(items) && items.length > 0) {
          // Prefere o item que possui letras sincronizadas
          result = items.find(item => item.syncedLyrics) || items[0];
        }
      }
    }

    // 3ª Tentativa: Apenas o título caso o nome do artista estivesse poluído
    if (!result || (!result.plainLyrics && !result.syncedLyrics)) {
      const searchRes = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(title)}`);
      if (searchRes.ok) {
        const items = await searchRes.json();
        if (Array.isArray(items) && items.length > 0) {
          result = items.find(item => item.syncedLyrics) || items[0];
        }
      }
    }

    if (result && (result.plainLyrics || result.syncedLyrics)) {
      const parsedLines = parseLRC(result.syncedLyrics);
      const lyricsData = {
        id: result.id,
        trackName: result.trackName || title,
        artistName: result.artistName || artist,
        albumName: result.albumName || '',
        plainLyrics: result.plainLyrics || '',
        syncedLyrics: result.syncedLyrics || '',
        lines: parsedLines,
        isSynced: !!parsedLines,
        notFound: false
      };

      lyricsCache.set(cacheKey, lyricsData);
      return lyricsData;
    } else {
      const emptyData = { notFound: true, trackName: title, artistName: artist };
      lyricsCache.set(cacheKey, emptyData);
      return emptyData;
    }
  } catch (err) {
    console.error('[LiveLyrics] Erro ao buscar letra na API:', err);
    return { notFound: true, error: err.message };
  }
}

/**
 * Envia mensagem para todas as abas abertas
 */
async function broadcastToTabs(message) {
  try {
    const tabs = await browser.tabs.query({});
    for (const tab of tabs) {
      if (tab.id) {
        browser.tabs.sendMessage(tab.id, message).catch(() => {
          // Normal para abas especiais ou abas sem o content script
        });
      }
    }
  } catch (err) {
    console.warn('[LiveLyrics] Erro no broadcast:', err);
  }
}

/**
 * Ouvinte de mensagens das abas (content scripts e popup)
 */
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return;

  switch (message.type) {
    case 'PLAYBACK_UPDATE': {
      const { title, artist, duration, currentTime, isPlaying, artwork, site, mediaId } = message.payload;
      const tabId = sender.tab ? sender.tab.id : null;
      const nextSongKey = songKey(title, artist, site, tabId, mediaId);
      const isNewSong = nextSongKey !== detectedSongKey;
      const nextMetadataKey = JSON.stringify([title, artist]);
      const metadataChanged = nextMetadataKey !== detectedMetadataKey;

      if (isNewSong) {
        detectedSongKey = nextSongKey;
        manualSelection = null;
        manualSearchInProgress = false;
      }
      detectedMetadataKey = nextMetadataKey;
      // O YouTube pode trocar o ID do vídeo antes de atualizar o título na página.
      // Quando os dados chegam, refaz a busca automática sem sobrescrever uma escolha manual.
      const shouldFetchLyrics = isNewSong || (metadataChanged && !manualSelection && !manualSearchInProgress);
      if (shouldFetchLyrics) {
        currentState.currentLyrics = null;
      }

      currentState.currentSong = {
        title: manualSelection ? manualSelection.title : title,
        artist: manualSelection ? manualSelection.artist : artist,
        duration: duration || (currentState.currentSong ? currentState.currentSong.duration : 0),
        currentTime: currentTime || 0,
        isPlaying: !!isPlaying,
        artwork: artwork || (currentState.currentSong ? currentState.currentSong.artwork : ''),
        site: site || 'web',
        tabId,
        updatedAt: Date.now()
      };

      if (shouldFetchLyrics) {
        // Busca para a nova música ou para metadados que acabaram de ser atualizados.
        const requestId = startLyricsSearch(title, artist);
        fetchLyrics(title, artist, duration).then((lyrics) => {
          if (requestId !== lyricsRequestId || detectedSongKey !== nextSongKey) return;
          currentState.isFetchingLyrics = false;
          currentState.currentLyrics = lyrics;

          // Atualiza o badge do ícone na barra do navegador (Pin)
          const hasLyrics = lyrics && !lyrics.notFound && ((lyrics.lines && lyrics.lines.length > 0) || !!lyrics.plainLyrics);
          if (hasLyrics) {
            browser.action.setBadgeText({ text: '♪' }).catch(() => {});
            browser.action.setBadgeBackgroundColor({ color: '#38bdf8' }).catch(() => {});
            browser.action.setTitle({ title: `Live Lyrics: ${title}${artist ? ' - ' + artist : ''} (Clique para abrir)` }).catch(() => {});
          } else {
            browser.action.setBadgeText({ text: '' }).catch(() => {});
            browser.action.setTitle({ title: 'Live Lyrics (Vídeo sem letra detectada)' }).catch(() => {});
          }

          publishLyrics();
        });
      } else {
        // Apenas progresso de tempo ou play/pause
        broadcastToTabs({
          type: 'TIME_UPDATE',
          payload: {
            currentTime: currentState.currentSong.currentTime,
            isPlaying: currentState.currentSong.isPlaying
          }
        });
      }

      sendResponse({ success: true });
      break;
    }

    case 'GET_STATE': {
      sendResponse({
        song: currentState.currentSong,
        lyrics: currentState.currentLyrics,
        isFetchingLyrics: currentState.isFetchingLyrics,
        settings: currentState.settings,
        tabId: sender.tab?.id ?? null
      });
      break;
    }

    case 'MANUAL_SEARCH': {
      const { queryTitle, queryArtist } = message.payload;
      const searchSongKey = detectedSongKey;
      manualSearchInProgress = true;
      const requestId = startLyricsSearch(queryTitle, queryArtist);
      fetchLyrics(queryTitle, queryArtist, null).then((lyrics) => {
        if (requestId !== lyricsRequestId || detectedSongKey !== searchSongKey) return;
        manualSearchInProgress = false;
        currentState.isFetchingLyrics = false;
        const foundLyrics = lyrics && !lyrics.notFound &&
          ((lyrics.lines && lyrics.lines.length > 0) || lyrics.plainLyrics);
        if (foundLyrics) {
          manualSelection = {
            title: lyrics.trackName || queryTitle,
            artist: lyrics.artistName || queryArtist
          };
          currentState.currentLyrics = lyrics;
          if (currentState.currentSong) {
            currentState.currentSong.title = manualSelection.title;
            currentState.currentSong.artist = manualSelection.artist;
          }
        } else if (!currentState.currentLyrics || currentState.currentLyrics.notFound) {
          currentState.currentLyrics = lyrics;
        }
        publishLyrics();
      });
      sendResponse({ success: true });
      break;
    }

    case 'UPDATE_SETTINGS': {
      currentState.settings = { ...currentState.settings, ...message.payload };
      browser.storage.local.set({ liveLyricsSettings: currentState.settings });
      broadcastToTabs({
        type: 'SETTINGS_UPDATED',
        payload: currentState.settings
      });
      sendResponse({ success: true });
      break;
    }

    case 'TOGGLE_WIDGET': {
      currentState.settings.widgetVisible = !currentState.settings.widgetVisible;
      browser.storage.local.set({ liveLyricsSettings: currentState.settings });
      broadcastToTabs({
        type: 'SETTINGS_UPDATED',
        payload: currentState.settings
      });
      sendResponse({ visible: currentState.settings.widgetVisible });
      break;
    }
  }

  return true; // Suporte assíncrono para sendResponse
});

/**
 * Clique no ícone da extensão fixado na barra de ferramentas do navegador (Pin)
 * Permite abrir/fechar as letras instantaneamente sob demanda
 */
browser.action.onClicked.addListener(async (tab) => {
  currentState.settings.widgetVisible = !currentState.settings.widgetVisible;
  try {
    await browser.storage.local.set({ liveLyricsSettings: currentState.settings });
  } catch (e) {}

  broadcastToTabs({
    type: 'SETTINGS_UPDATED',
    payload: currentState.settings
  });

  if (tab && tab.id) {
    browser.tabs.sendMessage(tab.id, {
      type: 'TOGGLE_OVERLAY_EXPLICIT',
      payload: {
        visible: currentState.settings.widgetVisible
      }
    }).catch(() => {});
  }
});

