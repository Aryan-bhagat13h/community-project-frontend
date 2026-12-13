export function FilterControls({ filters, values, onChange, onReset }) {
  const hasActiveFilters = Object.values(values).some((v) => Boolean(v));

  return (
    <div className="filter-controls">
      {filters.map((filter) => (
        <div key={filter.name} className="filter-item">
          <label htmlFor={`filter-${filter.name}`} className="filter-label">
            {filter.label}
          </label>
          <select
            id={`filter-${filter.name}`}
            value={values[filter.name] || ""}
            onChange={(e) => onChange(filter.name, e.target.value)}
            className="filter-select"
          >
            <option value="">{filter.placeholder || `All ${filter.label}`}</option>
            {filter.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      {hasActiveFilters && onReset ? (
        <button type="button" onClick={onReset} className="btn-ghost filter-reset">
          Reset filters
        </button>
      ) : null}
    </div>
  );
}
