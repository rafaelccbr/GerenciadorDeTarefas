import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/theme.js';

export function SeletorTema() {
  const { tema, alternarTema } = useTheme();
  const destino = tema === 'dark' ? 'claro' : 'noturno';
  return (
    <button type="button" onClick={alternarTema} className="icon-button" title={`Usar tema ${destino}`} aria-label={`Usar tema ${destino}`}>
      {tema === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}
