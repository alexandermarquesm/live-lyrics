/**
 * Live Lyrics - Content Script de Exibição do Widget Flutuante
 * Interface refinada com Shadow DOM, ícones vetoriais SVG, contraste aprimorado e sincronia em tempo real.
 */

(function () {
  // Evita injeção duplicada na mesma aba
  if (document.getElementById('live-lyrics-root')) return;

  const hostEl = document.createElement('div');
  hostEl.id = 'live-lyrics-root';
  document.body.appendChild(hostEl);

  const shadow = hostEl.attachShadow({ mode: 'open' });

  // Injeta a folha de estilos encapsulada
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = browser.runtime.getURL('content/overlay.css');
  shadow.appendChild(link);

  // Template HTML do Widget e da Pílula com SVGs profissionais e layout arejado
  const container = document.createElement('div');
  container.className = 'live-lyrics-container';
  container.innerHTML = `
    <!-- Widget Principal -->
    <div class="lyrics-widget hidden" id="lyricsWidget">
      <!-- Cabeçalho / Barra Superior -->
      <div class="widget-header" id="widgetHeader">
        <div class="header-track-info">
          <!-- Miniatura da Capa / Vinil estilizado vibrante -->
          <div class="cover-wrapper" id="coverWrapper">
            <div class="cover-placeholder" id="coverPlaceholder">
              <svg class="vinyl-svg" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#38bdf8" stroke-width="2"/>
                <circle cx="12" cy="12" r="6" stroke="rgba(56, 189, 248, 0.6)" stroke-width="1.5"/>
                <circle cx="12" cy="12" r="2.5" fill="#f472b6"/>
              </svg>
            </div>
          </div>

          <div class="track-texts">
            <span class="track-title" id="trackTitle">Nenhuma música detectada</span>
            <span class="track-artist" id="trackArtist">Toque no YouTube ou Spotify</span>
          </div>

          <!-- Equalizador animado -->
          <div class="music-equalizer" id="musicEqualizer">
            <span></span><span></span><span></span>
          </div>
        </div>

        <!-- Botões de Ação do Cabeçalho -->
        <div class="header-actions">
          <button class="action-btn" id="btnSearch" title="Buscar letra manualmente">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
          </button>

          <!-- Pílula de Tamanho de Fonte Limpa e Elegante -->
          <div class="font-pill">
            <button class="font-btn" id="btnFontDec" aria-label="Diminuir fonte">A−</button>
            <span class="font-size-badge" id="fontSizeBadge" aria-label="Tamanho atual">15px</span>
            <button class="font-btn" id="btnFontInc" aria-label="Aumentar fonte">A+</button>
          </div>

          <button class="action-btn" id="btnMinimize" title="Minimizar">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14"/>
            </svg>
          </button>
          <button class="action-btn btn-close" id="btnClose" title="Fechar">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Gaveta de Busca Manual -->
      <div class="manual-search-drawer" id="searchDrawer">
        <div class="search-input-row">
          <div class="search-field">
            <input type="text" id="manualTitle" placeholder="Música ou termo de busca..." />
          </div>
          <div class="search-field">
            <input type="text" id="manualArtist" placeholder="Artista (opcional)..." />
          </div>
          <button class="search-submit-btn" id="btnSubmitSearch">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
            Buscar
          </button>
        </div>
      </div>

      <div class="sync-controls" id="syncControls" hidden>
        <button type="button" class="sync-button" id="btnPauseLyrics" disabled>Pausar letra</button>
        <span class="sync-status" id="syncStatus" aria-live="polite">Sincronia original</span>
        <button type="button" class="sync-reset" id="btnResetSync" disabled>Redefinir</button>
        <button type="button" class="sync-button reading-toggle" id="btnReadingMode" aria-pressed="false" aria-label="Ativar modo leitura" title="Ativar modo leitura">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 7c-2-2-5-3-9-2v14c4-1 7 0 9 2m0-14c2-2 5-3 9-2v14c-4-1-7 0-9 2m0-14v14"/>
          </svg>
        </button>
      </div>

      <!-- Área de Rolagem das Letras -->
      <div class="lyrics-body" id="lyricsBody">
        <div class="state-container" id="emptyState">
          <div class="state-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 18V5l12-2v13"/>
              <circle cx="6" cy="18" r="3"/>
              <circle cx="18" cy="16" r="3"/>
            </svg>
          </div>
          <div class="state-title">Aguardando reprodução</div>
          <div class="state-desc">Abra uma música no YouTube, YouTube Music ou Spotify Web para ver a letra aqui em tempo real.</div>
        </div>
      </div>
      <!-- Badge de Dimensões em Tempo Real (Resize HUD) -->
      <div class="resize-hud" id="resizeHud">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 3h6v6"/>
          <path d="M9 21H3v-6"/>
          <path d="M21 3l-7 7"/>
          <path d="M3 21l7-7"/>
        </svg>
        <span class="resize-dims" id="resizeDims">360 × 500 px</span>
      </div>
    </div>

    <!-- Pílula Minimizado no Canto (Dynamic Island) -->
    <div class="minimized-pill hidden" id="minimizedPill" aria-label="Clique para expandir ou arraste para reposicionar">
      <div class="music-equalizer" id="pillEqualizer">
        <span></span><span></span><span></span>
      </div>
      <span class="pill-text" id="pillText">Live Lyrics</span>
      <div class="pill-expand-icon">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 3 21 3 21 9"></polyline>
          <polyline points="9 21 3 21 3 15"></polyline>
          <line x1="21" y1="3" x2="14" y2="10"></line>
          <line x1="3" y1="21" x2="10" y2="14"></line>
        </svg>
      </div>
    </div>
  `;
  shadow.appendChild(container);

  // Seleção de elementos do DOM dentro do Shadow
  const widget = shadow.getElementById('lyricsWidget');
  const widgetHeader = shadow.getElementById('widgetHeader');
  const minimizedPill = shadow.getElementById('minimizedPill');
  const pillText = shadow.getElementById('pillText');
  const pillEqualizer = shadow.getElementById('pillEqualizer');
  const musicEqualizer = shadow.getElementById('musicEqualizer');
  const trackTitleEl = shadow.getElementById('trackTitle');
  const trackArtistEl = shadow.getElementById('trackArtist');
  const coverPlaceholder = shadow.getElementById('coverPlaceholder');
  const coverWrapper = shadow.getElementById('coverWrapper');
  const lyricsBody = shadow.getElementById('lyricsBody');
  const searchDrawer = shadow.getElementById('searchDrawer');
  const manualTitleInput = shadow.getElementById('manualTitle');
  const manualArtistInput = shadow.getElementById('manualArtist');
  const resizeHud = shadow.getElementById('resizeHud');
  const resizeDims = shadow.getElementById('resizeDims');

  // Botões de ação
  const btnSearch = shadow.getElementById('btnSearch');
  const btnFontDec = shadow.getElementById('btnFontDec');
  const btnFontInc = shadow.getElementById('btnFontInc');
  const fontSizeBadge = shadow.getElementById('fontSizeBadge');
  const btnMinimize = shadow.getElementById('btnMinimize');
  const btnClose = shadow.getElementById('btnClose');
  const btnSubmitSearch = shadow.getElementById('btnSubmitSearch');
  const syncControls = shadow.getElementById('syncControls');
  const btnPauseLyrics = shadow.getElementById('btnPauseLyrics');
  const btnResetSync = shadow.getElementById('btnResetSync');
  const btnReadingMode = shadow.getElementById('btnReadingMode');
  const syncStatus = shadow.getElementById('syncStatus');

  // Estado Local
  let currentLyrics = null;
  let thisTabId = null;
  let playbackTabId = null;
  let activeLineIndex = -1;
  let currentFontSize = 15;
  let isMinimized = false;
  let isVisible = true;
  let userIsScrolling = false;
  let scrollTimeout = null;
  let songKey = null;
  let latestPlaybackTime = null;
  let lyricsOffset = 0;
  let pausedLyricsTime = null;
  let readingMode = false;

  function setReadingMode(enabled) {
    readingMode = enabled;
    btnReadingMode.setAttribute('aria-pressed', String(enabled));
    const label = enabled ? 'Voltar ao acompanhamento' : 'Ativar modo leitura';
    btnReadingMode.setAttribute('aria-label', label);
    btnReadingMode.title = label;
    if (enabled) {
      lyricsBody.querySelectorAll('.lyric-line.active').forEach(el => el.classList.remove('active'));
      activeLineIndex = -1;
      lyricsBody.scrollTo({ top: lyricsBody.scrollTop, behavior: 'instant' });
    } else if (latestPlaybackTime !== null) {
      syncPlaybackTime(latestPlaybackTime);
    }
  }

  btnReadingMode.addEventListener('click', () => {
    const enabled = !readingMode;
    setReadingMode(enabled);
    browser.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: { autoScroll: !enabled }
    }).catch(() => {});
  });

  function updateSyncControls() {
    const paused = pausedLyricsTime !== null;
    btnPauseLyrics.textContent = paused ? 'Retomar letra' : 'Pausar letra';
    btnPauseLyrics.setAttribute('aria-pressed', String(paused));
    btnPauseLyrics.disabled = latestPlaybackTime === null;
    btnResetSync.disabled = !paused && Math.abs(lyricsOffset) < 0.01;
    syncStatus.textContent = paused ? 'Letra pausada' :
      Math.abs(lyricsOffset) < 0.01 ? 'Sincronia original' :
      `Atraso: ${lyricsOffset.toFixed(1)} s`;
  }

  btnPauseLyrics.addEventListener('click', () => {
    if (latestPlaybackTime === null) return;
    if (pausedLyricsTime === null) {
      pausedLyricsTime = latestPlaybackTime - lyricsOffset;
    } else {
      lyricsOffset = latestPlaybackTime - pausedLyricsTime;
      pausedLyricsTime = null;
    }
    updateSyncControls();
  });

  btnResetSync.addEventListener('click', () => {
    lyricsOffset = 0;
    pausedLyricsTime = null;
    updateSyncControls();
    if (latestPlaybackTime !== null) syncPlaybackTime(latestPlaybackTime);
  });

  // Carrega posição e dimensões salvas
  try {
    const savedPos = localStorage.getItem('live_lyrics_widget_pos');
    if (savedPos) {
      const pos = JSON.parse(savedPos);
      if (pos.top && pos.left) {
        widget.style.top = pos.top;
        widget.style.left = pos.left;
        widget.style.right = 'auto';
        widget.style.bottom = 'auto';
      }
    }

    const savedPillPos = localStorage.getItem('live_lyrics_pill_pos');
    if (savedPillPos) {
      const pos = JSON.parse(savedPillPos);
      if (pos.top && pos.left) {
        minimizedPill.style.top = pos.top;
        minimizedPill.style.left = pos.left;
        minimizedPill.style.right = 'auto';
        minimizedPill.style.bottom = 'auto';
      }
    }

    const savedSize = localStorage.getItem('live_lyrics_widget_size');
    if (savedSize) {
      const size = JSON.parse(savedSize);
      if (size.width && size.height) {
        widget.style.width = `${size.width}px`;
        widget.style.height = `${size.height}px`;
      }
    }
  } catch (e) {}

  const savedFontSize = localStorage.getItem('live_lyrics_font_size');
  if (savedFontSize) {
    const parsed = parseInt(savedFontSize, 10);
    if (!isNaN(parsed) && parsed >= 8 && parsed <= 32) {
      currentFontSize = parsed;
    }
  }

  // Previne rolagem automática agressiva enquanto o usuário lê manualmente
  lyricsBody.addEventListener('wheel', () => {
    userIsScrolling = true;
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      userIsScrolling = false;
    }, 2500);
  }, { passive: true });

  /* ================= ARRASTAR E MOVER O WIDGET (POINTER EVENTS) ================= */
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let initialLeft = 0;
  let initialTop = 0;

  widgetHeader.addEventListener('pointerdown', (e) => {
    // Ignora cliques nos botões de ação ou inputs
    if (e.target.closest('.action-btn') || e.target.closest('.font-pill') || e.target.closest('input')) return;
    if (e.button !== 0) return;

    e.preventDefault();
    isDragging = true;
    widget.classList.add('dragging');

    const rect = widget.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    initialLeft = rect.left;
    initialTop = rect.top;

    try {
      widgetHeader.setPointerCapture(e.pointerId);
    } catch (err) {}
  });

  widgetHeader.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    e.preventDefault();

    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;

    let newLeft = initialLeft + deltaX;
    let newTop = initialTop + deltaY;

    // Mantém o widget totalmente dentro da viewport
    const maxLeft = Math.max(0, window.innerWidth - widget.offsetWidth - 8);
    const maxTop = Math.max(0, window.innerHeight - widget.offsetHeight - 8);

    newLeft = Math.max(8, Math.min(maxLeft, newLeft));
    newTop = Math.max(8, Math.min(maxTop, newTop));

    widget.style.left = `${newLeft}px`;
    widget.style.top = `${newTop}px`;
    widget.style.right = 'auto';
    widget.style.bottom = 'auto';
  });

  function stopDragging(e) {
    if (!isDragging) return;
    isDragging = false;
    widget.classList.remove('dragging');

    try {
      if (e && e.pointerId !== undefined) {
        widgetHeader.releasePointerCapture(e.pointerId);
      }
    } catch (err) {}

    localStorage.setItem('live_lyrics_widget_pos', JSON.stringify({
      top: widget.style.top,
      left: widget.style.left
    }));
  }

  widgetHeader.addEventListener('pointerup', stopDragging);
  widgetHeader.addEventListener('pointercancel', stopDragging);

  /* ================= CONTROLE DE TAMANHO DA FONTE ================= */
  function applyFontSize(size, broadcast = false) {
    const newSize = Math.max(8, Math.min(32, Math.round(size)));
    currentFontSize = newSize;

    if (fontSizeBadge) {
      fontSizeBadge.textContent = `${currentFontSize}px`;
    }

    widget.style.setProperty('--lyrics-font-size', `${currentFontSize}px`);
    lyricsBody.style.setProperty('--lyrics-font-size', `${currentFontSize}px`);

    // Injeta/Atualiza regra <style> direta com !important no Shadow DOM
    let fontStyle = shadow.getElementById('live-lyrics-dynamic-font');
    if (!fontStyle) {
      fontStyle = document.createElement('style');
      fontStyle.id = 'live-lyrics-dynamic-font';
      shadow.appendChild(fontStyle);
    }
    fontStyle.textContent = `
      .lyrics-body {
        font-size: ${currentFontSize}px !important;
      }
      .lyric-line, .plain-lyrics {
        font-size: ${currentFontSize}px !important;
        line-height: 1.68 !important;
      }
      .lyric-line.active {
        font-size: ${Math.round(currentFontSize * 1.12)}px !important;
      }
      .font-size-badge {
        color: #38bdf8 !important;
      }
    `;

    // Atualiza diretamente os elementos na tela para repaint imediato
    const lineElements = lyricsBody.querySelectorAll('.lyric-line, .plain-lyrics');
    lineElements.forEach(el => {
      el.style.fontSize = `${currentFontSize}px`;
    });

    try {
      localStorage.setItem('live_lyrics_font_size', currentFontSize.toString());
    } catch (e) {}

    if (broadcast) {
      browser.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        payload: { fontSize: currentFontSize }
      }).catch(() => {});
    }
  }

  // Previne que o arrastar do cabeçalho interfira no clique dos botões
  btnFontInc.addEventListener('pointerdown', (e) => e.stopPropagation());
  btnFontDec.addEventListener('pointerdown', (e) => e.stopPropagation());
  if (fontSizeBadge) {
    fontSizeBadge.addEventListener('pointerdown', (e) => e.stopPropagation());
    fontSizeBadge.addEventListener('click', (e) => {
      e.stopPropagation();
      applyFontSize(15, true); // Redefine para 15px ao clicar no badge
    });
  }

  btnFontInc.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    applyFontSize(currentFontSize + 2, true);
  });

  btnFontDec.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    applyFontSize(currentFontSize - 2, true);
  });

  // Inicializa o tamanho de fonte imediatamente
  applyFontSize(currentFontSize, false);

  /* ================= AÇÕES DOS BOTÕES ================= */
  // Minimizar
  btnMinimize.addEventListener('click', (e) => {
    e.stopPropagation();
    isMinimized = true;
    updateVisibility();
  });

  /* ================= ARRASTAR PÍLULA FLUTUANTE (DYNAMIC ISLAND) ================= */
  let isPillDragging = false;
  let pillStartX = 0;
  let pillStartY = 0;
  let pillInitialLeft = 0;
  let pillInitialTop = 0;
  let pillHasMoved = false;

  minimizedPill.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();

    isPillDragging = true;
    pillHasMoved = false;
    minimizedPill.classList.add('dragging');

    const rect = minimizedPill.getBoundingClientRect();
    pillStartX = e.clientX;
    pillStartY = e.clientY;
    pillInitialLeft = rect.left;
    pillInitialTop = rect.top;

    try {
      minimizedPill.setPointerCapture(e.pointerId);
    } catch (err) {}
  });

  minimizedPill.addEventListener('pointermove', (e) => {
    if (!isPillDragging) return;
    e.preventDefault();

    const deltaX = e.clientX - pillStartX;
    const deltaY = e.clientY - pillStartY;

    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
      pillHasMoved = true;
    }

    let newLeft = pillInitialLeft + deltaX;
    let newTop = pillInitialTop + deltaY;

    const maxLeft = Math.max(8, window.innerWidth - minimizedPill.offsetWidth - 8);
    const maxTop = Math.max(8, window.innerHeight - minimizedPill.offsetHeight - 8);

    newLeft = Math.max(8, Math.min(maxLeft, newLeft));
    newTop = Math.max(8, Math.min(maxTop, newTop));

    minimizedPill.style.left = `${newLeft}px`;
    minimizedPill.style.top = `${newTop}px`;
    minimizedPill.style.right = 'auto';
    minimizedPill.style.bottom = 'auto';
  });

  function stopPillDragging(e) {
    if (!isPillDragging) return;
    isPillDragging = false;
    minimizedPill.classList.remove('dragging');

    try {
      if (e && e.pointerId !== undefined) {
        minimizedPill.releasePointerCapture(e.pointerId);
      }
    } catch (err) {}

    if (pillHasMoved) {
      localStorage.setItem('live_lyrics_pill_pos', JSON.stringify({
        top: minimizedPill.style.top,
        left: minimizedPill.style.left
      }));
    }
  }

  minimizedPill.addEventListener('pointerup', stopPillDragging);
  minimizedPill.addEventListener('pointercancel', stopPillDragging);

  // Expandir ao clicar na pílula flutuante (somente se não foi arrastada)
  minimizedPill.addEventListener('click', () => {
    if (pillHasMoved) {
      pillHasMoved = false;
      return;
    }
    isMinimized = false;
    updateVisibility();
  });

  /* ================= RESIZE HUD & OBSERVER DE DIMENSÕES ================= */
  let resizeTimeout = null;
  let isInitialResize = true;

  if (window.ResizeObserver) {
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const roundedW = Math.round(width);
        const roundedH = Math.round(height);

        // Salva dimensões personalizadas
        try {
          localStorage.setItem('live_lyrics_widget_size', JSON.stringify({
            width: roundedW,
            height: roundedH
          }));
        } catch (err) {}

        // Evita exibir o HUD no primeiro cálculo inicial
        if (isInitialResize) {
          isInitialResize = false;
          return;
        }

        if (resizeDims && resizeHud) {
          resizeDims.textContent = `${roundedW} × ${roundedH} px`;
          resizeHud.classList.add('visible');

          clearTimeout(resizeTimeout);
          resizeTimeout = setTimeout(() => {
            resizeHud.classList.remove('visible');
          }, 1200);
        }
      }
    });

    resizeObserver.observe(widget);
  }

  // Fechar o widget
  btnClose.addEventListener('click', (e) => {
    e.stopPropagation();
    isVisible = false;
    userExplicitlyToggled = false;
    updateVisibility();
    browser.runtime.sendMessage({
      type: 'UPDATE_SETTINGS',
      payload: { widgetVisible: false }
    }).catch(() => {});
  });

  // Alternar Gaveta de Busca Manual
  btnSearch.addEventListener('click', (e) => {
    e.stopPropagation();
    searchDrawer.classList.toggle('open');
    btnSearch.classList.toggle('active');
    if (searchDrawer.classList.contains('open')) {
      manualTitleInput.focus();
    }
  });

  btnSubmitSearch.addEventListener('click', () => {
    const title = manualTitleInput.value.trim();
    const artist = manualArtistInput.value.trim();
    if (title) {
      userExplicitlyToggled = true;
      renderLoading(title, artist);
      browser.runtime.sendMessage({
        type: 'MANUAL_SEARCH',
        payload: { queryTitle: title, queryArtist: artist }
      });
      searchDrawer.classList.remove('open');
      btnSearch.classList.remove('active');
    }
  });

  manualTitleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnSubmitSearch.click();
  });
  manualArtistInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnSubmitSearch.click();
  });

  /* ================= RENDERIZAÇÃO DA INTERFACE ================= */
  let userExplicitlyToggled = false;

  function hasValidLyrics() {
    return currentLyrics && !currentLyrics.notFound && (
      (currentLyrics.lines && currentLyrics.lines.length > 0) ||
      !!currentLyrics.plainLyrics
    );
  }

  function updateVisibility() {
    const hostname = window.location.hostname;
    const supportedSite = hostname === 'youtube.com' || hostname.endsWith('.youtube.com') ||
      hostname === 'open.spotify.com';
    if (!isVisible || !supportedSite || thisTabId === null || thisTabId !== playbackTabId) {
      widget.classList.add('hidden');
      minimizedPill.classList.add('hidden');
      return;
    }

    // Se não há música com letra existente E o usuário não forçou abertura pelo botão da barra:
    // Permanece invisível (NUNCA aparece em vídeos normais do YouTube)
    if (!hasValidLyrics() && !userExplicitlyToggled) {
      widget.classList.add('hidden');
      minimizedPill.classList.add('hidden');
      return;
    }

    if (isMinimized) {
      widget.classList.add('hidden');
      minimizedPill.classList.remove('hidden');
    } else {
      widget.classList.remove('hidden');
      minimizedPill.classList.add('hidden');
    }
  }

  function setPlayingState(isPlaying) {
    if (isPlaying) {
      musicEqualizer.classList.add('playing');
      pillEqualizer.classList.add('playing');
      if (coverPlaceholder) coverPlaceholder.classList.add('playing');
      if (coverWrapper) coverWrapper.classList.add('playing');
    } else {
      musicEqualizer.classList.remove('playing');
      pillEqualizer.classList.remove('playing');
      if (coverPlaceholder) coverPlaceholder.classList.remove('playing');
      if (coverWrapper) coverWrapper.classList.remove('playing');
    }
  }

  function renderLoading(title, artist) {
    syncControls.hidden = true;
    trackTitleEl.textContent = title || 'Buscando...';
    trackArtistEl.textContent = artist || '';
    pillText.textContent = title || 'Live Lyrics';

    lyricsBody.innerHTML = `
      <div class="state-container">
        <div class="loading-shimmer-container">
          <div class="shimmer-bar" style="width: 80%;"></div>
          <div class="shimmer-bar" style="width: 95%;"></div>
          <div class="shimmer-bar" style="width: 65%;"></div>
          <div class="shimmer-bar" style="width: 88%;"></div>
          <div class="shimmer-bar" style="width: 72%;"></div>
        </div>
        <div class="state-title">Localizando letra sincronizada</div>
        <div class="state-desc" id="loadingDescription"></div>
      </div>
    `;
    shadow.getElementById('loadingDescription').textContent =
      `${title || ''}${artist ? ' • ' + artist : ''}`;
  }

  function renderLyrics(lyrics, song) {
    const nextSongKey = song ? JSON.stringify([song.title, song.artist, song.site, song.tabId]) : null;
    if (nextSongKey !== songKey) {
      songKey = nextSongKey;
      lyricsOffset = 0;
      pausedLyricsTime = null;
      latestPlaybackTime = null;
    }
    currentLyrics = lyrics;
    activeLineIndex = -1;
    syncControls.hidden = !(lyrics && lyrics.lines && lyrics.lines.length > 0);
    updateSyncControls();

    if (song) {
      trackTitleEl.textContent = song.title || 'Música Desconhecida';
      trackArtistEl.textContent = song.artist || '';
      pillText.textContent = song.title || 'Live Lyrics';
      manualTitleInput.value = song.title || '';
      manualArtistInput.value = song.artist || '';

      // Capa da música (renderização dinâmica e limpa)
      let coverImg = coverWrapper ? coverWrapper.querySelector('.cover-img') : null;
      if (song.artwork && typeof song.artwork === 'string') {
        if (!coverImg && coverWrapper) {
          coverImg = document.createElement('img');
          coverImg.className = 'cover-img';
          coverImg.alt = '';
          coverImg.width = 34;
          coverImg.height = 34;
          coverImg.style.width = '34px';
          coverImg.style.height = '34px';
          coverImg.style.maxWidth = '34px';
          coverImg.style.maxHeight = '34px';
          coverImg.style.objectFit = 'cover';
          coverImg.style.display = 'none';
          coverWrapper.appendChild(coverImg);
        }
        if (coverImg) {
          coverImg.src = song.artwork;
          coverImg.onload = () => {
            coverImg.style.display = 'block';
            coverPlaceholder.style.display = 'none';
          };
          coverImg.onerror = () => {
            coverImg.remove();
            coverPlaceholder.style.display = 'flex';
          };
        }
      } else {
        if (coverImg) coverImg.remove();
        coverPlaceholder.style.display = 'flex';
      }

      setPlayingState(song.isPlaying);
    }

    if (!lyrics || lyrics.notFound) {
      lyricsBody.innerHTML = `
        <div class="state-container">
          <div class="state-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
              <line x1="8" y1="11" x2="14" y2="11"/>
            </svg>
          </div>
          <div class="state-title">Letra não encontrada</div>
          <div class="state-desc">Não localizamos a letra automaticamente para esta versão no banco de dados.</div>
          <button class="state-action-btn" id="btnStateSearch">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
            Ajustar Título e Buscar
          </button>
        </div>
      `;
      shadow.getElementById('btnStateSearch')?.addEventListener('click', () => {
        searchDrawer.classList.add('open');
        btnSearch.classList.add('active');
        manualTitleInput.focus();
      });
      return;
    }

    // Caso 1: Letras Sincronizadas (Karaokê)
    if (lyrics.lines && lyrics.lines.length > 0) {
      lyricsBody.innerHTML = '';
      lyrics.lines.forEach((line, index) => {
        const div = document.createElement('div');
        const text = (line.text || '').trim();
        const isInstrumental = !text || text === '♪';

        div.className = isInstrumental ? 'lyric-line instrumental' : 'lyric-line';
        div.dataset.index = index.toString();
        div.dataset.time = line.time.toString();

        if (isInstrumental) {
          div.innerHTML = `<span class="instrumental-bar" title="Pausa instrumental"></span>`;
        } else {
          div.textContent = text;
        }

        // Clicar numa linha busca o instante correspondente no vídeo, incluindo o ajuste.
        div.addEventListener('click', () => {
          if (readingMode) return;
          const mediaList = Array.from(document.querySelectorAll('video, audio'));
          const activeMedia = mediaList.find(m => !m.paused && m.currentTime > 0) ||
                              document.querySelector('video.html5-main-video') ||
                              mediaList[0];
          const seekTime = Math.max(0, line.time + lyricsOffset);
          pausedLyricsTime = null;
          updateSyncControls();
          if (activeMedia && typeof line.time === 'number') {
            activeMedia.currentTime = seekTime;
          }

          window.dispatchEvent(new CustomEvent('live-lyrics-seek', {
            detail: { time: seekTime }
          }));

          syncPlaybackTime(seekTime, true);
        });

        lyricsBody.appendChild(div);
      });

      // Se temos tempo atual, sincroniza imediatamente
      if (song && typeof song.currentTime === 'number') {
        syncPlaybackTime(song.currentTime, song.isPlaying);
      }
      return;
    }

    // Caso 2: Letras em Texto Puro
    if (lyrics.plainLyrics) {
      const plainLyrics = document.createElement('div');
      plainLyrics.className = 'plain-lyrics';
      plainLyrics.textContent = lyrics.plainLyrics;
      lyricsBody.replaceChildren(plainLyrics);
      return;
    }

    // Caso 3: Faixa Instrumental
    lyricsBody.innerHTML = `
      <div class="state-container">
        <div class="state-icon-wrapper">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        </div>
        <div class="state-title">Faixa Instrumental</div>
        <div class="state-desc">Esta música não possui letra registrada.</div>
      </div>
    `;
  }

  /* ================= SINCRONIA COM O TEMPO DA MÚSICA (KARAOKÊ) ================= */
  function syncPlaybackTime(currentTime, isPlaying) {
    if (typeof isPlaying === 'boolean') setPlayingState(isPlaying);
    if (typeof currentTime !== 'number' || !Number.isFinite(currentTime)) return;
    latestPlaybackTime = currentTime;
    updateSyncControls();

    if (readingMode) return;
    if (!currentLyrics || !currentLyrics.lines || currentLyrics.lines.length === 0) return;

    const lines = currentLyrics.lines;
    const lyricsTime = pausedLyricsTime !== null ? pausedLyricsTime : currentTime - lyricsOffset;
    let targetIndex = -1;

    // Encontra a linha correspondente ao tempo atual
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= lyricsTime) {
        targetIndex = i;
      } else {
        break;
      }
    }

    if (targetIndex !== activeLineIndex) {
      const allLineEls = lyricsBody.querySelectorAll('.lyric-line');

      if (activeLineIndex >= 0 && allLineEls[activeLineIndex]) {
        allLineEls[activeLineIndex].classList.remove('active');
      }

      activeLineIndex = targetIndex;
      const activeEl = allLineEls[activeLineIndex];

      if (activeEl) {
        activeEl.classList.add('active');

        // Rola suavemente apenas o container das letras com cálculo geométrico preciso
        if (!userIsScrolling) {
          const containerRect = lyricsBody.getBoundingClientRect();
          const elRect = activeEl.getBoundingClientRect();
          const relativeTop = elRect.top - containerRect.top + lyricsBody.scrollTop;
          const targetTop = relativeTop - (lyricsBody.clientHeight / 2) + (elRect.height / 2);
          lyricsBody.scrollTo({
            top: Math.max(0, targetTop),
            behavior: 'smooth'
          });
        }
      }
    }
  }

  /* ================= COMUNICAÇÃO LOCAL & EM SEGUNDO PLANO ================= */
  // Rastreamento direto de mídia na própria aba (YouTube / YouTube Music / Spotify)
  // Garante 100% de acompanhamento e 0ms de atraso
  setInterval(() => {
    if (!currentLyrics || !currentLyrics.lines || currentLyrics.lines.length === 0) return;
    const mediaList = Array.from(document.querySelectorAll('video, audio'));
    if (mediaList.length === 0) return;

    const activeMedia = mediaList.find(m => !m.paused && m.currentTime > 0) ||
                        document.querySelector('video.html5-main-video') ||
                        mediaList[0];

    if (activeMedia && typeof activeMedia.currentTime === 'number' && !isNaN(activeMedia.currentTime)) {
      syncPlaybackTime(activeMedia.currentTime, !activeMedia.paused);
    }
  }, 200);

  // Sincronia instantânea via evento
  window.addEventListener('live-lyrics-local-playback', (e) => {
    const info = e.detail;
    if (!info) return;

    if (currentLyrics && currentLyrics.lines) {
      syncPlaybackTime(info.currentTime, info.isPlaying);
    }
  });

  // Solicita o estado inicial ao carregar a página
  browser.runtime.sendMessage({ type: 'GET_STATE' }).then((state) => {
    if (!state) return;

    thisTabId = state.tabId;
    playbackTabId = state.song?.tabId ?? null;

    if (state.settings) {
      setReadingMode(state.settings.autoScroll === false);
      isVisible = state.settings.widgetVisible !== false;
      isMinimized = !!state.settings.minimized;
      if (state.settings.fontSize) {
        applyFontSize(state.settings.fontSize, false);
      }
    }

    if (state.song) {
      if (state.isFetchingLyrics) {
        renderLoading(state.song.title, state.song.artist);
      } else if (state.lyrics) {
        renderLyrics(state.lyrics, state.song);
      }
    }

    updateVisibility();
  }).catch(() => {});

  // Escuta mensagens transmitidas pelo background
  browser.runtime.onMessage.addListener((message) => {
    if (!message || !message.type) return;

    switch (message.type) {
      case 'SONG_CHANGED': {
        const { song, lyrics, settings } = message.payload;
        playbackTabId = song?.tabId ?? null;
        if (settings && settings.widgetVisible !== undefined) {
          isVisible = settings.widgetVisible;
        }
        renderLyrics(lyrics, song);
        updateVisibility();
        break;
      }

      case 'TOGGLE_OVERLAY_EXPLICIT': {
        const { visible } = message.payload || {};
        isVisible = visible !== undefined ? visible : !isVisible;
        userExplicitlyToggled = isVisible;
        if (isVisible) {
          isMinimized = false;
        }
        updateVisibility();
        break;
      }

      case 'LYRICS_LOADING': {
        const { title, artist, tabId } = message.payload;
        playbackTabId = tabId;
        if (thisTabId === playbackTabId) renderLoading(title, artist);
        updateVisibility();
        break;
      }

      case 'TIME_UPDATE': {
        const { currentTime, isPlaying } = message.payload;
        syncPlaybackTime(currentTime, isPlaying);
        break;
      }

      case 'SETTINGS_UPDATED': {
        const settings = message.payload;
        if (settings.autoScroll !== undefined && readingMode !== !settings.autoScroll) {
          setReadingMode(!settings.autoScroll);
        }
        if (settings.widgetVisible !== undefined) {
          isVisible = settings.widgetVisible;
          if (isVisible) {
            userExplicitlyToggled = true;
          }
        }
        if (settings.minimized !== undefined) {
          isMinimized = settings.minimized;
        }
        if (settings.fontSize && settings.fontSize !== currentFontSize) {
          applyFontSize(settings.fontSize, false);
        }
        updateVisibility();
        break;
      }
    }
  });

  console.log('[LiveLyrics] Overlay pronto e escutando.');
})();
