// Entrada do e-mail institucional (RN41): a pessoa digita só o nome e o
// domínio @institutopristino.org.br fica fixo ao lado. O valor entregue em
// aoMudar é o endereço completo (ou vazio, se o nome for apagado). Vai
// dentro de um <Campo>, como as demais entradas.

import { DOMINIO_INSTITUCIONAL, mascaraNomeEmail, nomeDoEmail } from '../../utils/mascaras';

export default function EntradaEmailInstitucional({ valor, aoMudar, comErro = false, ...resto }) {
  return (
    <span className={`entrada-sufixo${comErro ? ' com-erro' : ''}`}>
      <input
        type="text"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="nome"
        value={nomeDoEmail(valor)}
        onChange={(e) => {
          const nome = mascaraNomeEmail(e.target.value);
          aoMudar(nome ? `${nome}${DOMINIO_INSTITUCIONAL}` : '');
        }}
        className={comErro ? 'com-erro' : ''}
        {...resto}
      />
      <span className="sufixo">{DOMINIO_INSTITUCIONAL}</span>
    </span>
  );
}
