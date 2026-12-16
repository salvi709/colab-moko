import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  handleChatRequest,
  handleContactConfigRequest,
  handleHealthRequest,
  handleInquirySubmitRequest,
  handleInquiryValidateRequest,
} from './server/httpHandlers.ts';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (req: Request, res: Response) => {
    void handleHealthRequest(req, res);
  });

  app.get('/api/contact-config', (req: Request, res: Response) => {
    void handleContactConfigRequest(req, res);
  });

  app.post('/api/inquiries/validate', (req: Request, res: Response) => {
    void handleInquiryValidateRequest(req, res);
  });

  app.post('/api/inquiries', (req: Request, res: Response) => {
    void handleInquirySubmitRequest(req, res);
  });

  app.post('/api/chat', (req: Request, res: Response) => {
    void handleChatRequest(req, res);
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API route not found.', retryable: false });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const isBadJson = status === 400;
    console.warn('[api] Express error middleware handled status:', status);
    res.status(status).json({
      ok: false,
      saved: false,
      error: isBadJson
        ? 'The submitted request payload could not be read. Please check your details and try again.'
        : 'The server ran into an unexpected error. Please try again in a moment.',
      retryable: !isBadJson,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moko Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Moko Studio server:', err);
  process.exit(1);
});
