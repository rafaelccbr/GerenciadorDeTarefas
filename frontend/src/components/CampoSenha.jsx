import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function CampoSenha({ id, rotulo, value, onChange, atual = false, disabled = false }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{rotulo}</label>
      <div className="password-field">
        <input id={id} type={visivel ? 'text' : 'password'} autoComplete={atual ? 'current-password' : 'new-password'}
          value={value} required maxLength={128} disabled={disabled} onChange={event => onChange(event.target.value)} />
        <button type="button" className="ui-button password-toggle" disabled={disabled} aria-pressed={visivel}
          aria-label={`${visivel ? 'Ocultar' : 'Mostrar'} ${rotulo.toLowerCase()}`} onClick={() => setVisivel(!visivel)}>
          {visivel ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}
