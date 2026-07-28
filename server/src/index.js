import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { config } from './config.js';
import assetsRouter from './routes/assets.js';

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true, bucket: config.bucket }));
app.use('/api/assets', assetsRouter);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err instanceof multer.MulterError ? 400 : err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port} (bucket: ${config.bucket})`);
});
