import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function CampoSenha({ id, rotulo, value, onChange, atual = false, disabled = false, descricao }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{rotulo}</label>
      <div className="password-field">
        <input id={id} type={visivel ? 'text' : 'password'} autoComplete={atual ? 'current-password' : 'new-password'}
          value={value} required maxLength={128} disabled={disabled} aria-describedby={descricao}
          onChange={event => onChange(event.target.value)} />
        <button type="button" className="icon-button password-toggle" disabled={disabled} aria-pressed={visivel}
          aria-label={`${visivel ? 'Ocultar' : 'Mostrar'} ${rotulo.toLowerCase()}`} onClick={() => setVisivel(!visivel)}>
          {visivel ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
