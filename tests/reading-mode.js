const source = await Deno.readTextFile(new URL('../content/overlay.js', import.meta.url));
const modeStart = source.indexOf('  function setReadingMode(');
const modeEnd = source.indexOf('  btnReadingMode.addEventListener(', modeStart);
const syncStart = source.indexOf('  function syncPlaybackTime(');
const syncEnd = source.indexOf('  /* ================= COMUNICAÇÃO LOCAL', syncStart);
if ([modeStart, modeEnd, syncStart, syncEnd].some(index => index < 0)) {
  throw new Error('Funções de acompanhamento não encontradas');
}

new Function(`
  let readingMode = false, latestPlaybackTime = null, activeLineIndex = -1;
  let pausedLyricsTime = null, lyricsOffset = 0, userIsScrolling = false;
  const currentLyrics = { lines: [{ time: 0 }, { time: 5 }, { time: 10 }] };
  const lines = currentLyrics.lines.map(() => {
    const classes = new Set();
    return { classes, classList: { add: value => classes.add(value), remove: value => classes.delete(value) },
      getBoundingClientRect: () => ({ top: 100, height: 20 }) };
  });
  const btnReadingMode = { setAttribute() {}, textContent: '' };
  const scrollCalls = [];
  const lyricsBody = {
    scrollTop: 40, clientHeight: 100,
    querySelectorAll: selector => selector === '.lyric-line.active' ? lines.filter(line => line.classes.has('active')) : lines,
    getBoundingClientRect: () => ({ top: 0 }),
    scrollTo: options => scrollCalls.push(options)
  };
  function setPlayingState() {}
  function updateSyncControls() {}
  ${source.slice(modeStart, modeEnd)}
  ${source.slice(syncStart, syncEnd)}
  function check(condition, message) { if (!condition) throw new Error(message); }
  syncPlaybackTime(5, true);
  check(lines[1].classes.has('active'), 'acompanhamento destaca o verso atual');
  setReadingMode(true);
  check(lines.every(line => !line.classes.has('active')), 'modo leitura remove o destaque');
  const scrollCount = scrollCalls.length;
  syncPlaybackTime(10, true);
  check(lines.every(line => !line.classes.has('active')) && scrollCalls.length === scrollCount,
    'modo leitura não destaca nem rola automaticamente');
  setReadingMode(false);
  check(lines[2].classes.has('active') && scrollCalls.length > scrollCount,
    'retomar acompanha o tempo atual');
`)();
console.log('Verificados: leitura sem destaque ou rolagem e retomada no verso atual.');
