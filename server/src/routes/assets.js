import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { putObject, getObjectStream, deleteObject, signedViewUrl } from '../s3.js';
import { addAsset, getAsset, removeAsset, searchAssets, allTags } from '../assetIndex.js';

const router = Router();

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
    cb(null, true);
  },
});

const parseTags = (raw) =>
  String(raw || '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);

/** Attach a fresh presigned preview URL — the stored record only keeps the key. */
async function withUrl(asset) {
  return { ...asset, url: await signedViewUrl(asset.key) };
}

// POST /api/assets  (multipart: files[], title, tags)
router.post(
  '/',
  upload.array('files', 10),
  asyncRoute(async (req, res) => {
    if (!req.files?.length) {
      return res.status(400).json({ error: 'No files uploaded (field name must be "files").' });
    }

    const tags = parseTags(req.body.tags);
    const created = [];

    for (const file of req.files) {
      const id = nanoid(12);
      const ext = path.extname(file.originalname).toLowerCase() || '.bin';
      const key = `assets/${id}${ext}`;

      await putObject({
        key,
        body: file.buffer,
        contentType: file.mimetype,
        metadata: { originalname: encodeURIComponent(file.originalname) },
      });

      created.push(
        await addAsset({
          id,
          key,
          title: (req.body.title || path.basename(file.originalname, ext)).trim(),
          originalName: file.originalname,
          contentType: file.mimetype,
          size: file.size,
          tags,
          uploadedAt: new Date().toISOString(),
        })
      );
    }

    res.status(201).json({ items: await Promise.all(created.map(withUrl)) });
  })
);

// GET /api/assets?q=&tag=&limit=&offset=
router.get(
  '/',
  asyncRoute(async (req, res) => {
    const { q, tag, limit, offset } = req.query;
    const { total, items } = await searchAssets({
      q: q || '',
      tag: tag || '',
      limit: Math.min(Number(limit) || 60, 200),
      offset: Number(offset) || 0,
    });
    res.json({ total, items: await Promise.all(items.map(withUrl)) });
  })
);

// GET /api/assets/tags
router.get(
  '/tags',
  asyncRoute(async (_req, res) => {
    res.json({ tags: await allTags() });
  })
);

// GET /api/assets/:id/download  — streams through the server so the browser
// gets a real Content-Disposition attachment with the original filename.
router.get(
  '/:id/download',
  asyncRoute(async (req, res) => {
    const asset = await getAsset(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    const obj = await getObjectStream(asset.key);
    res.setHeader('Content-Type', asset.contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asset.originalName.replace(/"/g, '')}"`
    );
    if (obj.ContentLength) res.setHeader('Content-Length', obj.ContentLength);
    obj.Body.pipe(res);
  })
);

// DELETE /api/assets/:id
router.delete(
  '/:id',
  asyncRoute(async (req, res) => {
    const asset = await getAsset(req.params.id);
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    await deleteObject(asset.key);
    await removeAsset(asset.id);
    res.json({ ok: true, id: asset.id });
  })
);

export default router;
