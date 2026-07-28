# S3 Asset Manager

React (JSX) + Express app to upload image assets to an S3 bucket, search them, and download them.

```
sss/
├─ server/          Express API (ESM JavaScript)
│  ├─ src/
│  │  ├─ index.js       app + error handling
│  │  ├─ config.js      env loading/validation
│  │  ├─ s3.js          AWS SDK v3 client + helpers
│  │  ├─ assetIndex.js  searchable metadata store (JSON file)
│  │  └─ routes/assets.js
│  └─ data/assets.json  generated at runtime
└─ client/          React + Vite
   └─ src/
      ├─ App.jsx, api.js, styles.css
      └─ components/  UploadPanel, SearchBar, AssetGrid
```

## Setup

**1. AWS bucket**

Create a private S3 bucket and an IAM user with `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`
on `arn:aws:s3:::<bucket>/*`. No public access needed — images are served via presigned URLs.

**2. Server**

```bash
cd server && cp .env.example .env
```

Fill in `AWS_REGION`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, then:

```bash
npm install && npm run dev
```

Runs on http://localhost:4000.

**3. Client**

```bash
cd client && npm install && npm run dev
```

Runs on http://localhost:5173. Vite proxies `/api` to the server, so there are no CORS issues in dev.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/assets` | Multipart upload — `files[]`, `title`, `tags` (comma separated) |
| `GET` | `/api/assets?q=&tag=&limit=&offset=` | Search by title / filename / tag |
| `GET` | `/api/assets/tags` | All tags with counts |
| `GET` | `/api/assets/:id/download` | Streams the file as an attachment |
| `DELETE` | `/api/assets/:id` | Removes from S3 and the index |

## How search works

S3 itself cannot query by title or tag — `ListObjects` only matches key prefixes. So each upload
writes a metadata record (id, S3 key, title, filename, tags, size, date) to `server/data/assets.json`,
and search runs against that. For production, swap `assetIndex.js` for DynamoDB, Postgres, or
OpenSearch — the rest of the code stays the same.

Uploads are limited to 15 MB and the types listed in `routes/assets.js` (jpeg, png, webp, gif, svg, avif).
Thumbnails use presigned GET URLs valid for `SIGNED_URL_TTL` seconds (default 15 min); downloads stream
through the server so the browser gets the original filename.

## Notes

- The bucket stays private throughout — nothing is made public.
- `S3_ENDPOINT` + `S3_FORCE_PATH_STYLE=true` let you point at MinIO or Cloudflare R2 instead of AWS.
- There is no auth on the API. Add one before exposing this beyond localhost.
