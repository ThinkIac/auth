# auth

Pacote auth da distribuição ThinkIac.

Repositório: https://github.com/ThinkIac/auth.

## Uso no ThinkIac

Este pacote foi extraído de `packages/auth`. Preserve a identidade `auth` do manifest ao instalá-lo em um workspace Lógos. Views, rotas, ferramentas e hooks são descobertos pelo runtime e dependem dos provedores correspondentes. Esta extração publica o código atual; não converte JavaScript para LógosType nem implementa instalação por perfil.

## Dependências e validação

Consulte `package.json` e os imports para as capacidades exigidas do host.

O pacote não declara scripts npm de build/teste. Os testes existentes acompanham o fonte; a composição completa requer o host ThinkIac.

## Segurança e dados locais

Credenciais devem ser configuradas no ambiente de destino. Não acompanham esta extração bancos, sessões, uploads, perfis pessoais, arquivos `.env`, caches ou backups. As exclusões foram registradas em relatório externo à publicação. Configure segredos pelo host, sem incluí-los em commits.


## Registros encontrados no código

- `command`: `add-user`, `create-user`, `disable-user`, `enable-user`, `get-user`, `list-users`, `update-user`.
- `hook`: `auth:check-permission`, `auth:get-admin-user`, `auth:record-proxy-spend`, `auth:resolve-principal`, `auth:resolve-proxy-token`, `boot`, `credential:verify`.
- `router`: `apps/:app/enter`, `create-account`, `delegation`, `delegation/issue`, `delete-user`, `enter`, `get`, `google/callback`, `google/start`, `initial-admin`, `initial-setup`, `login`, `logout`, `logout[\s\S]`, `mcp/credentials`, `mcp/credentials/:id`, `notify/authorize`, `notify/devices`, `npm/access`, `npm/authenticate`, `npm/catalog`, `npm/device`, `npm/device/approve`, `npm/device/poll`, `npm/packages`, `npm/packages/:name`, `npm/tokens`, `npm/tokens/:id/revoke`, `npm/workspace`, `onboarding`, `onboarding/by-proxy-token`, `permissions`, `permissions/audit`, `permissions/catalog`, `permissions/grants`, `permissions/grants/delete`, `permissions/grants/full-package`, `permissions/groups`, `permissions/groups/delete`, `permissions/groups/update`, `permissions/memberships`, `permissions/memberships/delete`, `permissions/user`, `permissions\/audit/);`, `permissions\/grants\/full-package/);`, `permissions\/groups\/delete/);`, `permissions\/groups\/update/);`, `permissions\/memberships\/delete/);`, `system/action`, `system/tabs`, `system/view`, `system\/tabs/);`, `ticket`, `update-user`, `users`.

A lista é um inventário estático e pode incluir registros em testes; não garante disponibilidade sem os provedores do host.

Há imports relativos para diretórios superiores. A instalação isolada e a composição por perfil precisam resolver esses vínculos antes de remover a cópia da base.

