const code = await Deno.readTextFile(new URL('../content/overlay.js', import.meta.url));
const start = code.indexOf('  function updateVisibility() {');
const end = code.indexOf('  function setPlayingState(', start);
if (start < 0 || end < 0) throw new Error('Função de visibilidade não encontrada');

const checkVisibility = new Function('scenario', `
  const { hostname, thisTabId, playbackTabId, isVisible, isMinimized } = scenario;
  const window = { location: { hostname } };
  const userExplicitlyToggled = true;
  const hasValidLyrics = () => true;
  function element() {
    const classes = new Set();
    return { classes, classList: {
      add: name => classes.add(name),
      remove: name => classes.delete(name)
    }};
  }
  const widget = element();
  const minimizedPill = element();
  ${code.slice(start, end)}
  updateVisibility();
  return { widgetHidden: widget.classes.has('hidden'), pillHidden: minimizedPill.classes.has('hidden') };
`);

function check(condition, message) { if (!condition) throw new Error(message); }
const source = { hostname: 'www.youtube.com', thisTabId: 1, playbackTabId: 1, isVisible: true, isMinimized: false };
check(!checkVisibility(source).widgetHidden, 'painel aparece na aba da música');
check(checkVisibility({ ...source, thisTabId: 2 }).widgetHidden, 'outra aba do YouTube permanece oculta');
check(checkVisibility({ ...source, hostname: 'example.com' }).widgetHidden, 'outros sites permanecem ocultos');
check(checkVisibility({ ...source, thisTabId: null, playbackTabId: null }).widgetHidden, 'aba ainda desconhecida permanece oculta');
check(checkVisibility({ ...source, isVisible: false }).widgetHidden, 'painel fechado permanece oculto');
const minimized = checkVisibility({ ...source, isMinimized: true });
check(minimized.widgetHidden && !minimized.pillHidden, 'minimização funciona na aba da música');
const otherMinimized = checkVisibility({ ...source, thisTabId: 2, isMinimized: true });
check(otherMinimized.widgetHidden && otherMinimized.pillHidden, 'pílula também permanece oculta em outras abas');
console.log('Verificados: aba de reprodução, outras abas, outros sites e modo minimizado.');
