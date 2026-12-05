export function Marca({ escopo = 'Tarefas, prazos e foco', compacta = false }) {
  return (
    <div className="brand" data-compacta={compacta || undefined}>
      <svg width="28" height="28" viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <path d="M5 8h8M5 15h5M5 22h8M17 14l4 4 6-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Organizador{escopo && <small>{escopo}</small>}</span>
    </div>
  );
}
