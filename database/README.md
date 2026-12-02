# Banco de dados

Scripts SQL do GESLIC, para **MySQL 8.0.16 ou superior** (necessário para as
restrições `CHECK`). O modelo segue o modelo relacional da ERS 3.0 (seção 3.3,
Figuras 4 a 7, em `docs/`), com as tabelas de sessão e de recuperação de senha da autenticação.
As tabelas de autorizações (`autorizacao`, `autorizacao_item`, `reserva_autorizacao`,
`resultado_autorizacao`) e `financiamento_apolice` estão no modelo, mas ainda não no banco: entram
com as funções que as usam.

| Arquivo | Conteúdo |
|---|---|
| `schema.sql` | 35 tabelas e 4 gatilhos, já no formato da última migração |
| `seed.sql` | dados de referência: perfis Administrador e Operador, catálogo de permissões e a matriz da RN21 |
| `seed_dev.sql` | dados de exemplo para desenvolvimento e apresentação: quatro setores (NUGEO, Onça, CAOMA e ADMINISTRATIVO), colaboradores (alguns em mais de um setor), equipamentos, projetos, fornecedores, softwares e licenças com instâncias alocadas |
| `migrations/NNN_*.sql` | mudanças incrementais para atualizar bancos já existentes, sem apagar dados |

Os scripts rodam pelo backend (`backend/scripts/`), e não direto no cliente
`mysql`. A razão é que as contas de acesso precisam do hash scrypt da senha,
que o SQL puro não gera.

## Comandos

Com o `backend/.env` configurado, na raiz do projeto:

```bash
npm run db:setup            # banco + tabelas + dados de referência + usuário "admin"
npm run db:setup:exemplos   # o mesmo + dados de exemplo e usuários de teste
npm run db:migrate          # atualiza um banco existente (aplica as migrações pendentes)
npm run db:reset            # APAGA o banco e recria tudo (aceita -- --exemplos)
npm run admin:redefinir     # aplica a senha de ADMIN_SENHA à conta "admin"
```

- **`db:setup` e `db:setup:exemplos`:** nunca apagam nada. Se o banco de
  `DB_NOME` já tiver tabelas, param e indicam o `db:migrate` ou o `db:reset`.
- **`db:migrate`:** aplica só o que falta e pode rodar quantas vezes for
  preciso. Se não houver nenhum Administrador ativo, cria a conta `admin`
  (RN27).
- **`db:reset`:** apaga todos os dados e é bloqueado com
  `NODE_ENV=production`.
- **`admin:redefinir`:** é o procedimento do servidor para quando ninguém
  consegue entrar como Administrador (RN27, Apêndice 3 da ERS). Deixa a conta
  ativa, com perfil Administrador, encerra as sessões dela e registra no
  histórico.

## Contas criadas pelos scripts

| Login | Perfil | Senha | Situação | Criada por |
|---|---|---|---|---|
| `admin` | Administrador | `ADMIN_SENHA` do `.env` (desenvolvimento: `geslic123`) | ativa | `db:setup`, `db:migrate` (se não houver Administrador) |
| `ana.ribeiro` | Administrador | `SENHA_USUARIOS_TESTE` (padrão `Geslic2026`) | ativa | `db:setup:exemplos` |
| `carlos.alves` | Operador | `SENHA_USUARIOS_TESTE` (padrão `Geslic2026`) | ativa | `db:setup:exemplos` |
| `operator` | Operador | `OPERADOR_SENHA` do `.env` (desenvolvimento: `geslic123`) | ativa | `db:setup:exemplos` (colaborador Pedro Henrique Matos) |

Com `ADMIN_SENHA` vazia, o `admin` recebe uma senha provisória, mostrada uma
única vez no terminal, com troca obrigatória no primeiro acesso. Com
`NODE_ENV=production`, uma `ADMIN_SENHA` fraca (como a de desenvolvimento) é
recusada. Os usuários de teste ficam ligados aos colaboradores de mesmo
e-mail da carga de exemplo.

## Migrações

Cada arquivo `migrations/NNN_descricao.sql` é aplicado uma única vez, em ordem
numérica, e registrado na tabela `schema_migracao` (criada pelos scripts). Na
instalação nova, o `schema.sql` já contém o efeito de todas as migrações, e
o `db:setup` só as registra como aplicadas.

| Migração | O que faz |
|---|---|
| `001_autenticacao.sql` | conta com `situacao` (pendente, ativo, inativo) no lugar de `ativo`, `troca_senha_obrigatoria`, `criada_em`, `senha_alterada_em` e `ultimo_acesso_em`; tabelas `sessao` e `recuperacao_senha`; `permissao.grupo` e `permissao.exclusiva_administrador`; catálogo de permissões e matriz por perfil |
| `002_gatilhos_restauraveis.sql` | recria os gatilhos que tornam o histórico imutável (RN22) com `BEGIN ... END`. Na forma antiga, o MySQL guardava um `;` dentro do corpo, e o arquivo gerado pelo `mysqldump` falhava na restauração |
| `003_funcoes_basicas.sql` | funções básicas da ERS 2.6: `setor.id_coordenador` e `data_inativacao`; campos por categoria e `data_inativacao` em `bem`; `software.observacoes`; `usuario` sem `ultimo_acesso_em` e com `id_aprovador`/`aprovada_em`; `permissao.exclusiva_operador` e matriz fixa refeita; `tipo_notificacao`, `preferencia_notificacao` (por tipo) e `prazo_notificacao`; `solicitacao_ajuste` e `presenca_solicitacao` com gatilhos; `movimentacao.id_solicitacao`. Conferida da mesma forma: um banco no formato anterior, migrado, ficou idêntico a um criado do zero |
| `004_revisoes_funcionais.sql` | revisões funcionais: `usuario.senha_provisoria_expira_em` (prazo da senha provisória) e `cadastro_id_setor`/`cadastro_cargo` (setor e cargo informados na solicitação de acesso). Só acrescenta colunas |
| `005_decisoes_ers27.sql` | decisões da ERS 2.7: `projeto.id_setor` (setor responsável, opcional); situação `recusada` em `usuario` (a solicitação recusada é preservada); inclusão do responsável entre os participantes dos projetos existentes, com um evento no histórico por projeto. Nada é apagado |
| `006_colaborador_varios_setores.sql` | colaborador em mais de um setor: tabela `colaborador_setor` (N:N), com o setor atual de cada colaborador copiado para ela antes de `colaborador.id_setor` sair |
| `007_email_institutopristino.sql` | só dados: os e-mails `@pristino.org.br` de contas e colaboradores passam a `@institutopristino.org.br` (o nome antes do @ não muda) e a conta de exemplo `operador` passa a se chamar `operator`, se existir. Fornecedores não mudam |

As duas migrações foram conferidas assim:

- **Banco antigo e banco novo:** um banco no formato anterior, atualizado com
  `db:migrate`, ficou idêntico, tabela a tabela, a um banco criado do zero
  pelo `db:setup`, em estrutura, restrições, gatilhos, dados e permissões.
- **Cópia de um banco real:** a migração aplicada na cópia preservou os dados,
  e o backup da cópia migrada foi restaurado sem erro.

**Para mudar o banco:**

1. Crie `migrations/NNN_descricao.sql` com o próximo número.
2. Aplique a mesma mudança no `schema.sql` (e no `seed.sql`, se for dado de
   referência), para instalações novas.
3. Rode `npm run db:migrate` e `npm test`.

Uma migração com DDL não entra em transação no MySQL. Se falhar no meio, ela
não é registrada: corrija o arquivo e rode `db:migrate` de novo.

## Cópia de segurança

A ERS prevê cópia trimestral só do banco (seção 2.3.2). Com o cliente do
MySQL:

```bash
mysqldump -u root -p --single-transaction --routines --triggers geslic > geslic_AAAA-MM-DD.sql
mysql -u root -p geslic_restaurado < geslic_AAAA-MM-DD.sql
```

Bancos criados antes da migração `002` geram um arquivo que **não restaura**.
Rode `npm run db:migrate` antes de fazer a cópia.

## Tabelas

**Cadastros (RF_B1 a RF_B7) e projetos (RF_F1)**

| Tabela | Conteúdo |
|---|---|
| `setor`, `colaborador`, `colaborador_setor`, `colaborador_projeto` | setores, colaboradores (`ativo` e `data_desligamento`), setores de cada colaborador (um ou mais) e participação em projetos |
| `bem`, `equipamento` | bem segurável e sua especialização equipamento (mesma chave: `equipamento.id_equipamento` = `bem.id_bem`) |
| `projeto` | projetos institucionais, com código de 4 dígitos, término previsto e encerramento manual |
| `fornecedor`, `software` | fornecedores e seguradoras (CNPJ único) e softwares |
| `tipo_seguro`, `cobertura` | tipos de seguro e suas coberturas |

**Licenças e apólices (RF_F2 a RF_F12)**

| Tabela | Conteúdo |
|---|---|
| `licenca`, `vigencia_licenca`, `instancia` | licença, cada contratação ou renovação (vigência) e as instâncias de cada vigência |
| `alocacao`, `utilizacao` | instância em equipamento e instância em uso por colaborador, com no máximo um vínculo vigente por instância |
| `apolice`, `vigencia_apolice`, `vigencia_cobertura`, `item_segurado`, `item_cobertura` | apólice, vigências, coberturas contratadas e bens ou pessoas segurados |
| `documento` | metadados e caminho dos PDFs de cada vigência (RN23) |

**Contas, avisos e auditoria (RF_B8, RF_B9, RF_F13, RF_F14)**

| Tabela | Conteúdo |
|---|---|
| `perfil`, `permissao`, `perfil_permissao` | perfis, catálogo de permissões e a matriz (RN21) |
| `usuario` | conta de acesso, separada do colaborador (vínculo opcional e único) |
| `sessao` | sessões abertas: só o SHA-256 do token, validade e encerramento |
| `recuperacao_senha` | pedidos de redefinição: só o SHA-256 do token, validade curta e uso único |
| `preferencia_notificacao`, `notificacao` | antecedências de cada conta e avisos emitidos (RN24) |
| `movimentacao` | histórico imutável de criações, correções, exclusões e movimentações, com a conta responsável |

```mermaid
erDiagram
    SETOR ||--o{ COLABORADOR : "lota"
    SETOR ||--o{ BEM : "guarda"
    BEM ||--o| EQUIPAMENTO : "especializa"
    COLABORADOR ||--o{ EQUIPAMENTO : "responsável"
    COLABORADOR ||--o{ PROJETO : "responsável"
    COLABORADOR ||--o{ COLABORADOR_PROJETO : "participa"
    PROJETO ||--o{ COLABORADOR_PROJETO : "tem"

    SOFTWARE ||--o{ LICENCA : "descreve"
    PROJETO ||--o{ LICENCA : "adquire"
    LICENCA ||--|{ VIGENCIA_LICENCA : "contratada em"
    FORNECEDOR ||--o{ VIGENCIA_LICENCA : "fornece"
    VIGENCIA_LICENCA ||--o{ INSTANCIA : "cria"
    PROJETO ||--o{ INSTANCIA : "responsável atual"
    INSTANCIA ||--o{ ALOCACAO : "alocada em"
    EQUIPAMENTO ||--o{ ALOCACAO : "recebe"
    INSTANCIA ||--o{ UTILIZACAO : "usada por"
    COLABORADOR ||--o{ UTILIZACAO : "usa"

    FORNECEDOR ||--o{ APOLICE : "seguradora"
    TIPO_SEGURO ||--o{ APOLICE : "classifica"
    TIPO_SEGURO ||--o{ COBERTURA : "oferece"
    APOLICE ||--|{ VIGENCIA_APOLICE : "vigências"
    VIGENCIA_APOLICE ||--o{ ITEM_SEGURADO : "cobre"
    BEM |o--o{ ITEM_SEGURADO : "bem"
    COLABORADOR |o--o{ ITEM_SEGURADO : "pessoa"

    PERFIL ||--o{ USUARIO : "perfil"
    PERFIL ||--o{ PERFIL_PERMISSAO : "tem"
    PERMISSAO ||--o{ PERFIL_PERMISSAO : "concedida"
    COLABORADOR |o--o| USUARIO : "vínculo opcional"
    USUARIO ||--o{ SESSAO : "abre"
    USUARIO ||--o{ RECUPERACAO_SENHA : "pede"
    USUARIO ||--o{ MOVIMENTACAO : "responsável"
    USUARIO ||--o{ NOTIFICACAO : "recebe"
```

## Decisões de modelagem

| Tema | Decisão | Motivo |
|---|---|---|
| Nomes | `equipamento.id_equipamento`, `equipamento.tipo` e `colaborador.ativo` são os nomes do modelo desde a ERS 3.0; `licenca.nome_software` fica fora do modelo | `nome_software` sai quando a RF_F2 passar a usar `software` |
| Situação da conta | `usuario.situacao` (pendente, recusada, ativo, inativo) no lugar do booleano `ativo` | o autocadastro precisa do estado "aguardando aprovação"; contas não são excluídas, para preservar o histórico (RN27) |
| Conta e colaborador | `usuario.id_colaborador` opcional e único | a ERS separa conta de acesso e cadastro de pessoa: nenhum cria o outro |
| Senhas e tokens | senha só como hash scrypt; tokens de sessão e de recuperação só como SHA-256 | quem lê o banco não consegue entrar nem redefinir senhas |
| Permissões | catálogo por operação (`cadastro.alterar`, `projeto.encerrar`...), com `exclusiva_administrador` | permissões configuráveis (Quadro 7) sem permitir dar ao Operador o que a RN21 reserva ao Administrador |
| Histórico imutável | gatilhos bloqueiam `UPDATE` e `DELETE` em `movimentacao`; os dados de antes e depois são JSON, sem campos de senha, hash, token ou chave | RN22 e RF_F14 |
| Vínculo vigente único | colunas geradas `instancia_vigente` com `UNIQUE` em `alocacao` e `utilizacao` | no máximo uma alocação e uma utilização vigentes por instância (RN09), mantendo o histórico |
| Regras entre tabelas | capacidade da vigência, perpétua sem fim, mesma licença no mesmo destino e cobertura do item ficam na aplicação | não cabem em `CHECK` com segurança no MySQL (quadro 3.3.1) |

## Integridade e convenções

- **Exclusão:** nenhum cadastro é excluído pela aplicação: o `DELETE` da API
  responde 405 e o caminho é inativar, desligar ou encerrar (RN22). As chaves
  estrangeiras protegem os vínculos também no banco.
- **Transações:** cada operação grava os dados e o evento do histórico na
  mesma transação.
- **Nomes:** tabelas e colunas em português, minúsculas e `snake_case`;
  restrições com prefixo (`uq_`, `ck_`, `fk_`).
- **Consultas:** sempre parametrizadas (`?`), nunca com valores concatenados.
- **Alterou o schema?** Crie uma migração, atualize o `schema.sql` e este
  README.

