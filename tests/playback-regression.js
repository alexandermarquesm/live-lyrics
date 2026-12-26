const code = await Deno.readTextFile(new URL('../background/background.js', import.meta.url));
let listener;
const broadcasts = [];
const pending = [];
const browser = {
  storage: { local: { get: async () => ({}), set: async () => {} } },
  tabs: { query: async () => [{id: 1}], sendMessage: async (_, msg) => { broadcasts.push(msg); } },
  action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {}, setTitle: async () => {}, onClicked: {addListener() {}} },
  runtime: { onMessage: {addListener(fn) {listener = fn;}} }
};
const fetch = (url) => new Promise(resolve => pending.push({url, resolve}));
new Function('browser', 'fetch', code)(browser, fetch);
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const reply = (request, data) => request.resolve({ok: true, json: async () => data});
const track = (title) => ({trackName: title, artistName: 'Artista certo', plainLyrics: 'letra', syncedLyrics: '[00:01.00] letra'});
const send = (type, payload) => { let response; listener({type, payload}, {tab:{id: 1}}, value => response = value); return response; };
const play = (title, time = 1, mediaId = 'video-1') => send('PLAYBACK_UPDATE', {title, artist:'Canal', site:'youtube', mediaId, currentTime:time, isPlaying:true});
const state = () => send('GET_STATE');
const check = (condition, message) => {if (!condition) throw Error(message);};
play('Título do vídeo');
await flush();
check(state().tabId === 1, 'estado identifica a aba que solicitou');
check(broadcasts.some(message => message.type === 'LYRICS_LOADING' && message.payload.tabId === 1),
  'busca informa a aba de reprodução');
send('MANUAL_SEARCH', {queryTitle:'Música certa', queryArtist:'Artista certo'});
check(pending.length === 2, 'buscas iniciadas');
reply(pending[1], track('Música certa'));
await flush();
check(state().song.title === 'Música certa' && state().lyrics.trackName === 'Música certa', 'resultado manual');
reply(pending[0], track('Resultado antigo'));
await flush();
play('Título atualizado do vídeo', 2);
await flush();
check(pending.length === 2 && state().song.title === 'Música certa' && state().lyrics.trackName === 'Música certa', 'detecção e busca antiga não substituem seleção');
send('MANUAL_SEARCH', {queryTitle:'Inexistente', queryArtist:''});
reply(pending[2], {}); await flush();
reply(pending[3], []); await flush();
reply(pending[4], []); await flush();
check(state().lyrics.trackName === 'Música certa' && !state().isFetchingLyrics, 'busca sem resultado preserva letra');
play('Outro vídeo', 1, 'video-2');
check(state().lyrics === null, 'nova música limpa letra anterior');
reply(pending[5], track('Outra música'));
await flush();
check(state().lyrics.trackName === 'Outra música' && state().song.title === 'Outro vídeo', 'nova música retorna à busca automática');

// O YouTube muda a URL antes de atualizar os metadados do vídeo.
play('Metadado antigo', 1, 'video-3');
await flush();
play('Título correto da próxima música', 2, 'video-3');
check(pending.length === 8, 'metadados atualizados iniciam uma nova busca');
reply(pending[7], track('Próxima música'));
await flush();
reply(pending[6], track('Letra anterior atrasada')); 
await flush();
check(state().lyrics.trackName === 'Próxima música', 'letra acompanha metadados atualizados');

// A atualização de metadados não interrompe uma busca manual em andamento.
play('Título inicial', 1, 'video-4');
send('MANUAL_SEARCH', {queryTitle:'Escolha manual', queryArtist:'Artista certo'});
play('Título final', 2, 'video-4');
check(pending.length === 10, 'metadados não substituem busca manual pendente');
reply(pending[9], track('Escolha manual'));
await flush();
reply(pending[8], track('Busca automática antiga'));
await flush();
check(state().lyrics.trackName === 'Escolha manual', 'resultado manual permanece');
console.log('Verificados: troca de música, metadados atrasados, buscas concorrentes e seleção manual.');
