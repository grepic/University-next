'use client';

import { useActionState } from 'react';
import { sendCmsForm, type CmsFormState } from '@/app/actions';
import { hasText, t, type Lang } from '@/lib/i18n';
import type { FormDef, FormField } from '@/lib/types';

function errorText(lang: Lang, code: string): string {
  // Field errors come as sentences from the CMS; form-level ones as codes.
  return hasText(`err.${code}`) ? t(lang, `err.${code}`) : code;
}

function Field({ f, error, value, lang }: { f: FormField; error?: string; value?: string; lang: Lang }) {
  const id = `f-${f.name}`;
  const errId = `${id}-err`;
  const common = { id, name: f.name, required: f.required, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errId : undefined, defaultValue: value };
  const label = <>{f.label}{f.required && <span className="req"> ({t(lang, 'required')})</span>}</>;
  const err = error && <span className="field-error" id={errId}>{error}</span>;
  if (f.type === 'radio') {
    return (
      <fieldset className="form-field" aria-describedby={error ? errId : undefined}>
        <legend>{label}</legend>
        {err}
        {f.options.map((o) => <label key={o} className="choice"><input type="radio" name={f.name} value={o} required={f.required} defaultChecked={value === o} /> {o}</label>)}
      </fieldset>
    );
  }
  if (f.type === 'checkbox') {
    return (
      <div className="form-field">
        {err}
        <label className="choice"><input type="checkbox" name={f.name} value="1" required={f.required} defaultChecked={value === '1'} aria-describedby={error ? errId : undefined} /> {label}</label>
      </div>
    );
  }
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {err}
      {f.type === 'textarea' ? <textarea rows={5} {...common} />
        : f.type === 'select' ? (
          <select {...common}>
            <option value="">{t(lang, 'choose')}</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        )
        : f.type === 'file' ? (
          <>
            <span className="hint" id={`${id}-hint`}>{t(lang, 'fileHint')}</span>
            <input type="file" id={id} name={f.name} required={f.required} accept=".pdf,.jpg,.jpeg,.png,.gif,.heic,.webp,.doc,.docx,.xls,.xlsx,.txt,.csv" aria-invalid={error ? true : undefined} aria-describedby={[`${id}-hint`, error ? errId : ''].filter(Boolean).join(' ')} />
          </>
        )
        : <input type={f.type} {...common} autoComplete={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : undefined} />}
    </div>
  );
}

/** A form from the CMS (uni-forms / uni_forms). Works without JavaScript too. */
export function CmsForm({ def, lang, context = '' }: { def: FormDef; lang: Lang; context?: string }) {
  const [state, action, pending] = useActionState<CmsFormState, FormData>(sendCmsForm, { status: 'idle', errors: {}, message: '', values: {} });
  if (def.full) return <p className="notice" role="status">{t(lang, 'formFull')}</p>;
  if (state.status === 'sent') {
    return (
      <div className="notice" role="status">
        <p>{state.message || t(lang, 'formThanks')}</p>
        {state.ref && !(state.message ?? '').includes(state.ref) && <p>{t(lang, 'yourRef', state.ref)}</p>}
        {state.ref && <p><a href={`/request-status?ref=${encodeURIComponent(state.ref)}`}>{t(lang, 'requestStatus')}</a></p>}
      </div>
    );
  }
  const formError = state.errors.form;
  return (
    <form action={action} className="cms-form" noValidate>
      <input type="hidden" name="_form" value={def.id} />
      {context && <input type="hidden" name="_context" value={context} />}
      <p className="hp" aria-hidden="true"><label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></p>
      {def.intro && <p>{def.intro}</p>}
      {formError && <p className="field-error" role="alert">{errorText(lang, formError)}</p>}
      {state.status === 'error' && !formError && <p className="field-error" role="alert">{t(lang, 'formFix')}</p>}
      {def.fields.map((f) => <Field key={f.name} f={f} error={state.errors[f.name] === 'fileTooBig' ? t(lang, 'fileTooBig', f.label) : state.errors[f.name]} value={state.values[f.name]} lang={lang} />)}
      <button className="button" type="submit" disabled={pending}>{t(lang, 'send')}</button>
    </form>
  );
}
