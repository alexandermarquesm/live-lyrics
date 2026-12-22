/**
 * Live Lyrics - Script do Popup
 */

document.addEventListener('DOMContentLoaded', async () => {
  const toggleVisibility = document.getElementById('toggleVisibility');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  const songTitle = document.getElementById('songTitle');
  const songArtist = document.getElementById('songArtist');
  const btnFocusTab = document.getElementById('btnFocusTab');
  const inputQuickSearch = document.getElementById('inputQuickSearch');
  const btnQuickSearch = document.getElementById('btnQuickSearch');
  const btnFontDec = document.getElementById('btnFontDec');
  const btnFontInc = document.getElementById('btnFontInc');
  const lblFontSize = document.getElementById('lblFontSize');

  let activeTabId = null;
  let currentFontSize = 16;

  // Carrega estado atual do background
  try {
    const state = await browser.runtime.sendMessage({ type: 'GET_STATE' });
    if (state) {
      if (state.settings) {
        toggleVisibility.checked = state.settings.widgetVisible !== false;
        if (state.settings.fontSize) {
          currentFontSize = state.settings.fontSize;
          lblFontSize.textContent = `${currentFontSize}px`;
        }
      }

      if (state.song) {
        updateSongUI(state.song);
      }
    }
  } catch (err) {
    console.error('Erro ao obter estado:', err);
  }

  function updateSongUI(song) {
    if (!song || !song.title) {
      statusIndicator.className = 'status-indicator';
      statusText.textContent = 'Aguardando reprodução';
      songTitle.textContent = 'Nenhuma faixa ativa';
      songArtist.textContent = 'Abra o YouTube ou Spotify';
      btnFocusTab.classList.add('hidden');
      return;
    }

    songTitle.textContent = song.title;
    songArtist.textContent = song.artist || 'Artista desconhecido';

    if (song.isPlaying) {
      statusIndicator.className = 'status-indicator playing';
      statusText.textContent = `Tocando no ${getSiteName(song.site)}`;
    } else {
      statusIndicator.className = 'status-indicator';
      statusText.textContent = `Pausado no ${getSiteName(song.site)}`;
    }

    if (song.tabId) {
      activeTabId = song.tabId;
      btnFocusTab.classList.remove('hidden');
    }
  }

  function getSiteName(site) {
    switch (site) {
      case 'ytmusic': return 'YouTube Music';
      case 'youtube': return 'YouTube';
      case 'spotify': return 'Spotify Web';
      default: return 'Navegador';
    }
  }

  // Alternar visibilidade geral do widget
  toggleVisibility.addEventListener('change', () => {
    browser.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: { widgetVisible: toggleVisibility.checked }
    });
  });

  // Focar na aba onde a música está tocando
  btnFocusTab.addEventListener('click', async () => {
    if (activeTabId) {
      try {
        const tab = await browser.tabs.get(activeTabId);
        if (tab) {
          await browser.tabs.update(activeTabId, { active: true });
          if (tab.windowId) {
            await browser.windows.update(tab.windowId, { focused: true });
          }
        }
      } catch (e) {
        console.warn('Aba não encontrada mais:', e);
      }
    }
  });

  // Busca rápida de letras
  function triggerQuickSearch() {
    const query = inputQuickSearch.value.trim();
    if (query) {
      browser.runtime.sendMessage({
        type: 'MANUAL_SEARCH',
        payload: { queryTitle: query, queryArtist: '' }
      });
      window.close(); // Fecha o popup para o usuário ver o widget na tela
    }
  }

  btnQuickSearch.addEventListener('click', triggerQuickSearch);
  inputQuickSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') triggerQuickSearch();
  });

  // Controles de fonte
  btnFontInc.addEventListener('click', () => {
    if (currentFontSize < 30) {
      currentFontSize += 2;
      lblFontSize.textContent = `${currentFontSize}px`;
      browser.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        payload: { fontSize: currentFontSize }
      });
    }
  });

  btnFontDec.addEventListener('click', () => {
    if (currentFontSize > 8) {
      currentFontSize -= 2;
      lblFontSize.textContent = `${currentFontSize}px`;
      browser.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        payload: { fontSize: currentFontSize }
      });
    }
  });
});
