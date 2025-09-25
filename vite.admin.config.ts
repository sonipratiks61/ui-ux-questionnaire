import { Buffer } from 'node:buffer';
﻿import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const adminHtmlPath = resolve(rootDir, 'admin.html');
const questionsPath = resolve(rootDir, 'src/data/questions.json');
const domainsPath = resolve(rootDir, 'src/data/domains.json');
const categoriesPath = resolve(rootDir, 'src/data/categories.json');
const componentsPath = resolve(rootDir, 'src/data/components.json');
const measuresPath = resolve(rootDir, 'src/data/measures.json');

const writeJsonSafely = (targetPath: string, buffer: Buffer) => {
  const raw = buffer.toString('utf-8');
  const parsed = JSON.parse(raw);
  const formatted = JSON.stringify(parsed, null, 2);
  writeFileSync(targetPath, formatted + '\n', 'utf-8');
};

const createApiPlugin = () => ({
  name: 'admin-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req?.url) return next();

      if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
        const template = readFileSync(adminHtmlPath, 'utf-8');
        const transformed = await server.transformIndexHtml(req.url, template);
        res.setHeader('Content-Type', 'text/html');
        res.end(transformed);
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

      if (req.method === 'GET' && req.url === '/api/categories') {
        res.setHeader('Content-Type', 'application/json');
        res.end(readFileSync(categoriesPath, 'utf-8'));
        return;
      }

      if (req.method === 'GET' && req.url === '/api/components') {
        res.setHeader('Content-Type', 'application/json');
        res.end(readFileSync(componentsPath, 'utf-8'));
        return;
      }

      if (req.method === 'GET' && req.url === '/api/measures') {
        res.setHeader('Content-Type', 'application/json');
        res.end(readFileSync(measuresPath, 'utf-8'));
        return;
      }

      if (req.method === 'POST' && (req.url === '/api/questions' || req.url === '/api/domains' || req.url === '/api/categories')) {
        const targetPath = req.url === '/api/questions' ? questionsPath : req.url === '/api/domains' ? domainsPath : categoriesPath;
        const chunks: Buffer[] = [];
        req.on('data', (chunk) => chunks.push(chunk as Buffer));
        req.on('end', () => {
          try {
            writeJsonSafely(targetPath, Buffer.concat(chunks));
            res.statusCode = 204;
          } catch (error) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ message: 'Invalid JSON payload', error: error instanceof Error ? error.message : String(error) }));
            return;
          }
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
