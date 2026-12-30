// Связь телевизора и телефонов: MQTT через несколько публичных серверов сразу + вкладки одного браузера.
// Адрес темы и ключ шифрования выводятся из кода комнаты раздельно, сам код наружу не уходит.
const BROKERS = Q.get('broker') === 'none' ? [] : Q.get('broker') ? [{ url: Q.get('broker') }] : [
  { url: 'wss://broker.emqx.io:8084/mqtt' },
  { url: 'wss://mqtt-dashboard.com:8884/mqtt' },                                        // это HiveMQ, второй адрес отвечает стабильнее
  { url: 'wss://public.cloud.shiftr.io:443/mqtt', username: 'public', password: 'public' }, // открытый гостевой доступ сервиса
  { url: 'wss://test.mosquitto.org:8081/mqtt' }
];
const b64 = u => { let s = ''; for (const c of new Uint8Array(u)) s += String.fromCharCode(c); return btoa(s); };
const u64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

class Net {
  constructor(room, onmsg, onstat) {
    Object.assign(this, { room, on: onmsg, onstat, seen: new Set(), cl: [], subs: new Set(), dead: false });
    this.ready = this.init();
  }
  async init() {
    const enc = new TextEncoder();
    if (globalThis.crypto && crypto.subtle) {
      const base = await crypto.subtle.importKey('raw', enc.encode(this.room), 'PBKDF2', false, ['deriveBits']);
      const bits = async salt => crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('ny27-' + salt), iterations: 60000 }, base, 256);
      const topic = new Uint8Array(await bits('topic'));
      this.base = 'ny27/' + [...topic.slice(0, 12)].map(x => x.toString(16).padStart(2, '0')).join('') + '/';
      this.key = await crypto.subtle.importKey('raw', await bits('key'), 'AES-GCM', false, ['encrypt', 'decrypt']);
    } else this.base = 'ny27/x' + this.room + '/'; // только для http в локальной сети
    try { this.bc = new BroadcastChannel(this.base); this.bc.onmessage = e => this.recv(e.data[0], e.data[1]); } catch (e) { }
    if (this.dead) return;
    if (typeof mqtt !== 'undefined') for (const b of BROKERS) try {
      const c = mqtt.connect(b.url, { clientId: 'ny' + rid(14), username: b.username, password: b.password, keepalive: 20, reconnectPeriod: 3000, connectTimeout: 9000, clean: true, queueQoSZero: false });
      c.on('connect', () => { for (const s of this.subs) c.subscribe(this.base + s); this.stat(); });
      c.on('close', () => this.stat()); c.on('error', () => { });
      c.on('message', (t, m) => this.recv(t.slice(this.base.length), m.toString()));
      this.cl.push(c);
    } catch (e) { }
  }
  up() { return this.cl.filter(c => c.connected).length; }
  stat() { this.onstat && this.onstat(this.up()); }
  async sub(t) { this.subs.add(t); await this.ready; for (const c of this.cl) if (c.connected) c.subscribe(this.base + t); }
  async send(t, o) {
    await this.ready; if (this.dead) return;
    let s = JSON.stringify({ ...o, _m: rid(10) });
    if (this.key) { const iv = crypto.getRandomValues(new Uint8Array(12)); s = '1' + b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, new TextEncoder().encode(s))); } else s = '0' + s;
    try { this.bc && this.bc.postMessage([t, s]); } catch (e) { }
    for (const c of this.cl) if (c.connected) c.publish(this.base + t, s);
  }
  async recv(t, s) {
    if (!this.subs.has(t)) return;
    try {
      let j;
      if (s[0] === '1') { const [a, b] = s.slice(1).split('.'); j = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u64(a) }, this.key, u64(b))); }
      else if (!this.key) j = s.slice(1); else return;
      const o = JSON.parse(j); if (this.seen.has(o._m)) return; this.seen.add(o._m);
      if (this.seen.size > 4000) this.seen = new Set([...this.seen].slice(-1500));
      this.on(t, o);
    } catch (e) { if (!(e instanceof DOMException)) console.error(e); }
  }
  // Телефон проснулся: старые соединения часто мертвы, но ещё числятся живыми.
  kick() { for (const c of this.cl) try { c.reconnect(); } catch (e) { } }
  close() { this.dead = true; for (const c of this.cl) try { c.end(true); } catch (e) { } try { this.bc && this.bc.close(); } catch (e) { } }
}
