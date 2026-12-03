export const requisitosSenha = [
  ['8 a 128 caracteres', valor => valor.length >= 8 && valor.length <= 128],
  ['Uma letra maiúscula', valor => /[A-Z]/.test(valor)],
  ['Um número', valor => /[0-9]/.test(valor)],
  ['Um caractere especial', valor => /[\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/.test(valor)],
];

export function erroSenha(senha, confirmacao) {
  const falha = requisitosSenha.find(([, atende]) => !atende(senha));
  if (falha) return `A senha precisa conter ${falha[0].toLowerCase()}.`;
  if (senha !== confirmacao) return 'As senhas não coincidem.';
  return '';
}
