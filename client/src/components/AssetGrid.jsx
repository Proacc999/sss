import { downloadUrl } from '../api.js';

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export default function AssetGrid({ assets, loading, onDelete }) {
  if (!loading && assets.length === 0) {
    return <p className="empty">No assets found. Try a different search, or upload something.</p>;
  }

  return (
    <div className="grid">
      {assets.map((asset) => (
        <figure className="asset" key={asset.id}>
          <div className="asset__thumb">
            <img src={asset.url} alt={asset.title} loading="lazy" />
          </div>
          <figcaption className="asset__body">
            <h3 title={asset.originalName}>{asset.title}</h3>
            <p className="asset__meta">
              {formatSize(asset.size)} · {new Date(asset.uploadedAt).toLocaleDateString()}
            </p>
            {asset.tags.length > 0 && (
              <p className="asset__tags">{asset.tags.map((t) => `#${t}`).join(' ')}</p>
            )}
            <div className="asset__actions">
              <a className="btn" href={downloadUrl(asset.id)} download>
                Download
              </a>
              <button type="button" className="btn btn--ghost" onClick={() => onDelete(asset.id)}>
                Delete
              </button>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
