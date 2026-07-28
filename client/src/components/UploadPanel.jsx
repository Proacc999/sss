import { useRef, useState } from 'react';
import { uploadAssets } from '../api.js';

export default function UploadPanel({ onUploaded }) {
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const pick = (list) => setFiles(Array.from(list).filter((f) => f.type.startsWith('image/')));

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files);
  };

  const reset = () => {
    setFiles([]);
    setTitle('');
    setTags('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!files.length) return;
    setBusy(true);
    setMessage(null);
    try {
      const { items } = await uploadAssets({ files, title, tags });
      onUploaded(items);
      reset();
      setMessage({ type: 'ok', text: `Uploaded ${items.length} file(s) to S3.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card upload" onSubmit={submit}>
      <div
        className={`dropzone${dragging ? ' dropzone--active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => pick(e.target.files)}
        />
        {files.length ? (
          <span>
            <strong>{files.length}</strong> file(s) selected — {files.map((f) => f.name).join(', ')}
          </span>
        ) : (
          <span>Drag &amp; drop images here, or click to browse</span>
        )}
      </div>

      <div className="upload__fields">
        <input
          type="text"
          placeholder="Title (optional — defaults to filename)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="text"
          placeholder="Tags, comma separated (e.g. logo, banner)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />
        <button type="submit" disabled={busy || !files.length}>
          {busy ? 'Uploading…' : 'Upload to S3'}
        </button>
      </div>

      {message && (
        <div className={`alert alert--${message.type === 'ok' ? 'ok' : 'error'}`}>
          {message.text}
        </div>
      )}
    </form>
  );
}
