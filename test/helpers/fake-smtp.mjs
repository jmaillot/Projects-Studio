/* =====================================================================
   Throwaway SMTP peer shared by the nine email-related suites (167-03):
   extracted from the canonical copy in test/notif-email-link.test.mjs
   (greets 220, advertises EHLO 8BITMIME, accepts DATA, captures each
   payload, responds 250/221 — returns `{payloads, listen, port, close}`
   where `listen`/`close` are promises and `port` is a function).
   Carries a socket 'error' handler so a client reset mid-teardown can
   no longer surface as an unhandled 'error' event (MN-04, 166 review).
   ===================================================================== */
import net from 'node:net';

export function fakeSmtp() {
  const payloads = [];
  let current = null;
  let inData = false;
  const server = net.createServer(socket => {
    socket.on('error', () => {}); // the mailer may reset mid-teardown — never an unhandled 'error' (MN-04)
    socket.write('220 test ESMTP\r\n');
    let buf = '';
    socket.on('data', chunk => {
      buf += chunk.toString('utf8');
      let idx;
      while ((idx = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        if (inData) {
          if (line === '.') {
            inData = false;
            payloads.push(current);
            current = null;
            socket.write('250 ok\r\n');
          } else current += line + '\r\n';
          continue;
        }
        const cmd = line.toUpperCase();
        if (cmd.startsWith('EHLO') || cmd.startsWith('HELO')) socket.write('250-test\r\n250 8BITMIME\r\n');
        else if (cmd.startsWith('DATA')) {
          inData = true;
          current = '';
          socket.write('354 go\r\n');
        } else if (cmd.startsWith('QUIT')) {
          socket.write('221 bye\r\n');
          socket.end();
        } else socket.write('250 ok\r\n');
      }
    });
  });
  return {
    payloads,
    listen: () => new Promise(resolve => server.listen(0, '127.0.0.1', resolve)),
    port: () => server.address().port,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}
