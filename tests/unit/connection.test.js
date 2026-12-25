/** @jest-environment jsdom */

let sockets;
let remote;

class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
  send(m) { this.sent.push(JSON.parse(m)); }
  // Like a real socket, close() fires onclose later, not synchronously.
  close() { setTimeout(() => this.drop(), 5); }
  open() { this.readyState = 1; this.onopen(); }
  accept(token) {
    this.onmessage({ data: JSON.stringify({ event: 'ms.channel.connect', data: { token } }) });
  }
  drop() { this.readyState = 3; this.onclose(); }
}

const last = () => sockets[sockets.length - 1];
const dot  = () => document.getElementById('status-dot').className;

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetModules();
  sockets = [];
  global.WebSocket = FakeWebSocket;
  document.body.innerHTML = '<div id="status-dot"></div>';
  localStorage.clear();
  localStorage.setItem('tvip', '10.0.0.1');
  remote = require('../../app/remote.js');
});

afterEach(() => {
  jest.useRealTimers();
  delete window.electronAPI;
});

describe('connect', () => {
  test('reconnecting while connected keeps the new socket usable', () => {
    remote.connect();
    last().open(); last().accept();
    remote.connect();
    last().open(); last().accept();
    jest.advanceTimersByTime(60000); // old socket's late onclose fires

    expect(sockets).toHaveLength(2);
    expect(dot()).toContain('ok');
    remote.sendKey('KEY_HOME');
    expect(sockets[1].sent).toHaveLength(1);
  });
});

describe('auto-reconnect', () => {
  test('reconnects after an established connection drops', () => {
    remote.connect();
    last().open(); last().accept();
    last().drop();
    expect(dot()).toContain('err');
    jest.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(2);
  });

  test('backs off while the TV is unreachable, up to 30 s', () => {
    remote.connect();
    for (const wait of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
      const n = sockets.length;
      last().drop();
      jest.advanceTimersByTime(wait - 1);
      expect(sockets).toHaveLength(n);
      jest.advanceTimersByTime(1);
      expect(sockets).toHaveLength(n + 1);
    }
  });

  test('a successful connection resets the back-off', () => {
    remote.connect();
    last().drop(); jest.advanceTimersByTime(1000);
    last().drop(); jest.advanceTimersByTime(2000);
    last().open(); last().accept();
    last().drop(); jest.advanceTimersByTime(1000);
    expect(sockets).toHaveLength(4);
  });

  test('does not retry when the TV answered but pairing was not accepted', () => {
    remote.connect();
    last().open();
    last().drop();
    jest.advanceTimersByTime(120000);
    remote.sendKey('KEY_HOME');
    expect(sockets).toHaveLength(1);
  });

  test('a key press while waiting retries immediately, only once', () => {
    remote.connect();
    last().drop();
    remote.sendKey('KEY_HOME');
    remote.sendKey('KEY_HOME');
    expect(sockets).toHaveLength(2);
    jest.advanceTimersByTime(60000);
    expect(sockets).toHaveLength(2);
  });
});

describe('changing TV', () => {
  const chooseIp = async ip => {
    window.electronAPI = { openIpDialog: () => Promise.resolve(ip) };
    await remote.openSettings();
  };

  beforeEach(() => localStorage.setItem('tvtoken', 'old'));

  test('drops the pairing token when the IP changes', async () => {
    await chooseIp('10.0.0.2');
    expect(localStorage.getItem('tvtoken')).toBeNull();
    expect(last().url).toContain('10.0.0.2');
    expect(last().url).not.toContain('token=');
  });

  test('keeps the pairing token when the IP is unchanged', async () => {
    await chooseIp('10.0.0.1');
    expect(last().url).toContain('token=old');
  });
});
