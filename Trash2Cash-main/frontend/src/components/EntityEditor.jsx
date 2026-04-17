export function EntityEditor({ title, fields, values, onChange, onSubmit, submitLabel = 'Save' }) {
  return (
    <form className="editor-form" onSubmit={onSubmit}>
      <h3>{title}</h3>
      <div className="form-grid">
        {fields.map((field) => (
          <label key={field.name}>
            <span>{field.label}</span>
            {field.type === 'textarea' ? (
              <textarea
                value={values[field.name] ?? ''}
                onChange={(event) => onChange(field.name, event.target.value)}
                rows={3}
              />
            ) : field.type === 'select' ? (
              <select
                value={values[field.name] ?? ''}
                onChange={(event) => {
                  const nextValue = field.parseValue ? field.parseValue(event.target.value) : event.target.value;
                  onChange(field.name, nextValue);
                }}
              >
                {(field.options || []).map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            ) : field.type === 'checkbox' ? (
              <select
                value={String(values[field.name] ?? true)}
                onChange={(event) => onChange(field.name, event.target.value === 'true')}
              >
                <option value="true">Active</option>
                <option value="false">Disabled</option>
              </select>
            ) : (
              <input
                type={field.type || 'text'}
                value={values[field.name] ?? ''}
                onChange={(event) => {
                  const value = field.type === 'number' ? Number(event.target.value) : event.target.value;
                  onChange(field.name, value);
                }}
                min={field.min}
                step={field.step}
                required={field.required !== false}
              />
            )}
          </label>
        ))}
      </div>
      <button className="primary-btn" type="submit">{submitLabel}</button>
    </form>
  );
}
