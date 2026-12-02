// Validações da RF_B4 - Gerenciar colaboradores.
// Cadastro mínimo (seção 2.3.2, privacidade): nome, setores, cargo e e-mail.
// O colaborador pode estar em mais de um setor (ids_setores); ao menos um.

const { normalizarTexto, textoLimitado, problemaNoEmailInstitucional } = require('../utils/normalizacao');
const { lerSetores } = require('./colaboradorSetor');

function validarColaborador(corpo) {
  const erros = {};
  const nome = normalizarTexto(corpo.nome);
  const email = normalizarTexto(corpo.email)?.toLowerCase() || null;
  const idsSetores = lerSetores(corpo, erros);

  if (!nome) erros.nome = 'O nome é obrigatório.';
  else if (nome.length < 3) erros.nome = 'O nome deve ter ao menos 3 caracteres.';
  else if (nome.length > 120) erros.nome = 'O nome deve ter no máximo 120 caracteres.';


  // e-mail opcional; quando informado, é o institucional (nome@institutopristino.org.br)
  if (email) {
    const problema = problemaNoEmailInstitucional(email);
    if (problema) erros.email = problema;
  }

  // Projetos de que participa: lista de ids, sem repetição. Ausente, as
  // participações ficam como estão (só a correção, do Administrador, as usa).
  let idsProjetos = null;
  if (corpo.ids_projetos !== undefined && corpo.ids_projetos !== null) {
    idsProjetos = Array.isArray(corpo.ids_projetos) ? [...new Set(corpo.ids_projetos.map(Number))] : null;
    if (!idsProjetos || idsProjetos.some((id) => !Number.isInteger(id) || id <= 0)) {
      erros.ids_projetos = 'Projetos inválidos.';
    }
  }

  return {
    erros,
    dados: {
      nome,
      ids_setores: idsSetores,
      ids_projetos: idsProjetos,
      cargo: textoLimitado(corpo.cargo, 80, erros, 'cargo', 'O cargo'),
      email
    }
  };
}

module.exports = { validarColaborador };
