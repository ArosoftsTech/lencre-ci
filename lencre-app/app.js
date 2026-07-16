'use strict';

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');

process.chdir(__dirname);

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

// Résoudre le port ou le chemin du socket pour Passenger/cPanel
let port;
if (process.env.PORT) {
  if (/^\d+$/.test(process.env.PORT)) {
    port = parseInt(process.env.PORT, 10);
  } else {
    port = process.env.PORT; // Chemin vers socket UNIX ou Tube nommé
  }
} else {
  port = 3005;
}

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  if (typeof port === 'number') {
    server.listen(port, '0.0.0.0', (err) => {
      if (err) throw err;
      console.log(`> Lencre.ci prêt sur http://localhost:${port}`);
    });
  } else {
    server.listen(port, (err) => {
      if (err) throw err;
      console.log(`> Lencre.ci prêt sur le socket Passenger : ${port}`);
    });
  }
});

