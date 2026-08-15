import { defineConfig } from 'vite';
import handler from './api/promptcraft.js';

export default defineConfig({
  plugins: [
    {
      name: 'api-server',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url && req.url.startsWith('/api/promptcraft')) {
            let body = '';
            req.on('data', chunk => {
              body += chunk;
            });
            req.on('end', async () => {
              try {
                const parsedBody = body ? JSON.parse(body) : {};
                const mockReq = {
                  method: req.method,
                  body: parsedBody,
                  headers: req.headers
                };

                let responseBody = '';
                let statusCode = 200;
                const headers = {};

                const mockRes = {
                  status(code) {
                    statusCode = code;
                    return this;
                  },
                  setHeader(name, value) {
                    headers[name] = value;
                    return this;
                  },
                  json(data) {
                    responseBody = JSON.stringify(data);
                    res.writeHead(statusCode, {
                      'Content-Type': 'application/json',
                      ...headers
                    });
                    res.end(responseBody);
                  },
                  send(data) {
                    responseBody = data;
                    res.writeHead(statusCode, headers);
                    res.end(responseBody);
                  }
                };

                await handler(mockReq, mockRes);
              } catch (err) {
                console.error("Vite API Server error:", err);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Internal Server Error', message: err.message }));
              }
            });
          } else {
            next();
          }
        });
      }
    }
  ]
});
