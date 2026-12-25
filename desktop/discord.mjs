// Статус игры в Discord: название, картинка и время в игре.
// Говорит с запущенным Discord через его локальный канал. Нет Discord, закрыли его или он ответил ошибкой: игра этого не замечает.
import net from 'node:net';

const HELLO = 0, FRAME = 1, CLOSE = 2, PING = 3, PONG = 4;
const pack = (op, data) => {
  const body = Buffer.from(JSON.stringify(data)), head = Buffer.alloc(8);
  head.writeUInt32LE(op, 0);
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
};
const pipes = Array.from({ length: 10 }, (_, i) => `\\\\?\\pipe\\discord-ipc-${i}`);

// id: Application ID из Discord Developer Portal (это не секрет).
// image: ссылка на картинку. Если сменить иконку приложения на портале, сменится и эта ссылка.
// Возвращает set({details, state}) для второй и третьей строк статуса и stop().
export function discord(id, image, { paths = pipes, retry = 15000, log = () => {} } = {}) {
  const start = Date.now();
  let sock = null, ready = false, dead = false, timer = null, nonce = 0, text = {};

  const send = () => {
    if (!ready) return;
    const activity = { ...text, timestamps: { start }, assets: { large_image: image, large_text: 'VOLTLINE' }, instance: false };
    sock.write(pack(FRAME, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity }, nonce: String(++nonce) }));
  };
  const later = () => {
    if (dead) return;
    clearTimeout(timer);
    timer = setTimeout(() => open(0), retry);
    timer.unref?.();
  };

  function open(i) {
    if (dead) return;
    if (i >= paths.length) return later();
    const s = net.connect(paths[i]);
    let live = false, buf = Buffer.alloc(0);
    s.on('connect', () => { live = true; sock = s; s.write(pack(HELLO, { v: 1, client_id: id })); });
    s.on('error', () => {});
    s.on('close', () => {
      if (sock === s) { sock = null; ready = false; }
      live ? later() : open(i + 1);
    });
    s.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 8) {
        const op = buf.readUInt32LE(0), size = buf.readUInt32LE(4);
        if (buf.length < 8 + size) break;
        const raw = buf.subarray(8, 8 + size);
        buf = buf.subarray(8 + size);
        let m;
        try { m = JSON.parse(raw); } catch { continue; }
        if (op === PING) s.write(pack(PONG, m));
        else if (op === CLOSE) {
          log('discord', m.code, m.message);
          if (m.code === 4000) dead = true; // неверный Application ID: повторять бесполезно
          s.end();
        } else if (m.evt === 'READY') { ready = true; send(); }
        else if (m.evt === 'ERROR') log('discord', m.data?.code, m.data?.message);
        else if (m.cmd === 'SET_ACTIVITY') log('discord', 'ok', m.data?.name);
      }
    });
  }

  open(0);
  return {
    set(t) { text = t; send(); },
    stop() { dead = true; clearTimeout(timer); sock?.end(); },
  };
}
