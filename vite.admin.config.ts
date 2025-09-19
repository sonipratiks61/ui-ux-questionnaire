import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const adminHtmlPath = resolve(rootDir, 'admin.html');
const questionsPath = resolve(rootDir, 'src/data/questions.json');
const domainsPath = resolve(rootDir, 'src/data/domains.json');

const createApiPlugin = () => ({
  name: 'admin-api',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url) return next();

      if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
        res.setHeader('Content-Type', 'text/html');
        res.end(readFileSync(adminHtmlPath, 'utf-8'));
        return;
      }

      if (req.method === 'GET' && req.url === '/api/questions') {
        res.setHeader('Content-Type', 'application/json');
        res.end(readFileSync(questionsPath, 'utf-8'));
        return;
      }

      if (req.method === 'GET' && req.url === '/api/domains') {
        res.setHeader('Content-Type', 'application/json');
        res.end(readFileSync(domainsPath, 'utf-8'));
        return;
      }

      if (req.method === 'POST' && req.url === '/api/questions') {
        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          writeFileSync(questionsPath, Buffer.concat(chunks));
          res.statusCode = 204;
          res.end();
        });
        return;
      }

      if (req.method === 'POST' && req.url === '/api/domains') {
        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
          writeFileSync(domainsPath, Buffer.concat(chunks));
          res.statusCode = 204;
          res.end();
        });
        return;
      }

      next();
    });
  }
});

export default defineConfig({
  plugins: [react(), createApiPlugin()],
  build: {
    outDir: 'dist-admin',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        admin: resolve(rootDir, 'admin.html')
      }
    }
  }
});
