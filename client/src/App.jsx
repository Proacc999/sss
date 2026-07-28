import { useCallback, useEffect, useState } from 'react';
import UploadPanel from './components/UploadPanel.jsx';
import SearchBar from './components/SearchBar.jsx';
import AssetGrid from './components/AssetGrid.jsx';
import { searchAssets, fetchTags, deleteAsset } from './api.js';

export default function App() {
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [assets, setAssets] = useState([]);
  const [tags, setTags] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTags = useCallback(() => {
    fetchTags()
      .then((d) => setTags(d.tags))
      .catch(() => setTags([]));
  }, []);

  // Debounced search: one request per typing pause, older ones aborted.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      searchAssets({ q: query, tag: activeTag, signal: controller.signal })
        .then((d) => {
          setAssets(d.items);
          setTotal(d.total);
          setError('');
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, activeTag]);

  useEffect(loadTags, [loadTags]);

  const handleUploaded = (items) => {
    setAssets((prev) => [...items, ...prev]);
    setTotal((n) => n + items.length);
    loadTags();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this asset from S3?')) return;
    await deleteAsset(id);
    setAssets((prev) => prev.filter((a) => a.id !== id));
    setTotal((n) => n - 1);
    loadTags();
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>Asset Manager</h1>
        <p>Upload images to SSS, search them by title or tag, download any time.</p>
      </header>

      <UploadPanel onUploaded={handleUploaded} />

      <SearchBar
        query={query}
        onQueryChange={setQuery}
        tags={tags}
        activeTag={activeTag}
        onTagChange={setActiveTag}
      />

      {error && <div className="alert alert--error">{error}</div>}

      <div className="results-meta">
        {loading ? 'Searching…' : `${total} asset${total === 1 ? '' : 's'}`}
      </div>

      <AssetGrid assets={assets} loading={loading} onDelete={handleDelete} />
    </div>
  );
}
