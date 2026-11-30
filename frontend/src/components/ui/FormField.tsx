import { clsx } from 'clsx';
import { useId, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';

const fieldClass =
  'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-brand-500 disabled:bg-slate-50';

interface Labelled {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({
  label,
  error,
  hint,
  className,
  ...rest
}: Labelled & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={clsx(fieldClass, error && 'ring-rose-400')}
        {...rest}
      />
      {(error || hint) && (
        <p
          id={`${id}-msg`}
          className={clsx('mt-1 text-xs', error ? 'text-rose-600' : 'text-slate-500')}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  className,
  children,
  ...rest
}: Labelled & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select id={id} className={fieldClass} {...rest}>
        {children}
      </select>
      {(error || hint) && (
        <p className={clsx('mt-1 text-xs', error ? 'text-rose-600' : 'text-slate-500')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
