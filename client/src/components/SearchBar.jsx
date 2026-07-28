export default function SearchBar({ query, onQueryChange, tags, activeTag, onTagChange }) {
  return (
    <div className="card search">
      <input
        className="search__input"
        type="search"
        placeholder="Search by title, filename or tag…"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />

      {tags.length > 0 && (
        <div className="chips">
          <button
            type="button"
            className={`chip${activeTag === '' ? ' chip--active' : ''}`}
            onClick={() => onTagChange('')}
          >
            All
          </button>
          {tags.map((t) => (
            <button
              key={t.name}
              type="button"
              className={`chip${activeTag === t.name ? ' chip--active' : ''}`}
              onClick={() => onTagChange(activeTag === t.name ? '' : t.name)}
            >
              {t.name} <span className="chip__count">{t.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
