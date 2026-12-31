type Props = {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onLeave: () => void;
  type?: "text" | "email" | "password";
  inputMode?: "email" | "text" | "numeric";
  autoComplete?: string;
  maxLength?: number;
  className?: string;
};

/** A labelled field with its message right below it. */
export function Field({ id, label, value, error, onChange, onLeave, type = "text", className, ...rest }: Props) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block pb-1.5 font-medium">
        {label}
      </label>
      <input
        id={id}
        className="st-in po-in"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onLeave}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${id}-error`} className="po-err">
          {error}
        </p>
      )}
    </div>
  );
}
