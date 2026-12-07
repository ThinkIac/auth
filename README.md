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


## Changing a password

Generic password change, usable by any client — it is not exclusive to
ThinkIac/Desktop. The Desktop reset-password button (ThinkIac/Desktop#9)
is one consumer of this contract.

### HTTP — `POST /auth/change-password`

Authenticated (`@requireCredential`). Request body:

```json
{ "userId": "<optional, defaults to the caller>", "currentPassword": "<required to change your own password>", "newPassword": "<at least 12 characters>" }
```

- A user changing their own password must supply the current password.
- An administrator (`auth.users.write`) may change another user's password
  by passing that user's `userId` and omitting `currentPassword`.
- Success: `200 { "user": { "id", "name", "email", "username", "role" } }`.
  The password is never returned. The change revokes every session of the
  user, including the caller's, so the client must log in again and, if it
  stores the password (as the Desktop does with `safeStorage`), update the
  stored copy to the new password.
- Errors: `401` not logged in, `403` changing another user without admin
  rights, `404` unknown user, `400` wrong/short/missing password.

### CLI — package command `change-password`

Same mechanism as the existing `update-user` command, using environment
variables (never pass a password as a command-line argument):

```sh
AUTH_USER_ID=<user id> AUTH_USER_CURRENT_PASSWORD=<current password> AUTH_USER_PASSWORD=<new password, at least 12 characters> <runtime command> change-password
```

With `AUTH_USER_CURRENT_PASSWORD` set, the current password is verified
(self-service). Without it, the command acts as an operator reset.

The implementation lives in `services/password-change.js`
(`changeUserPassword`, built on `manageUserCommand`, which hashes the new
password, revokes the user's sessions and writes the audit entry) and is
covered by `password-change.test.js`.

## Registros encontrados no código

- `command`: `add-user`, `change-password`, `create-user`, `disable-user`, `enable-user`, `get-user`, `list-users`, `update-user`.
- `hook`: `auth:check-permission`, `auth:get-admin-user`, `auth:record-proxy-spend`, `auth:resolve-principal`, `auth:resolve-proxy-token`, `boot`, `credential:verify`.
- `router`: `apps/:app/enter`, `change-password`, `create-account`, `delegation`, `delegation/issue`, `delete-user`, `enter`, `get`, `google/callback`, `google/start`, `initial-admin`, `initial-setup`, `login`, `logout`, `logout[\s\S]`, `mcp/credentials`, `mcp/credentials/:id`, `notify/authorize`, `notify/devices`, `npm/access`, `npm/authenticate`, `npm/catalog`, `npm/device`, `npm/device/approve`, `npm/device/poll`, `npm/packages`, `npm/packages/:name`, `npm/tokens`, `npm/tokens/:id/revoke`, `npm/workspace`, `onboarding`, `onboarding/by-proxy-token`, `permissions`, `permissions/audit`, `permissions/catalog`, `permissions/grants`, `permissions/grants/delete`, `permissions/grants/full-package`, `permissions/groups`, `permissions/groups/delete`, `permissions/groups/update`, `permissions/memberships`, `permissions/memberships/delete`, `permissions/user`, `permissions\/audit/);`, `permissions\/grants\/full-package/);`, `permissions\/groups\/delete/);`, `permissions\/groups\/update/);`, `permissions\/memberships\/delete/);`, `system/action`, `system/tabs`, `system/view`, `system\/tabs/);`, `ticket`, `update-user`, `users`.

A lista é um inventário estático e pode incluir registros em testes; não garante disponibilidade sem os provedores do host.

Há imports relativos para diretórios superiores. A instalação isolada e a composição por perfil precisam resolver esses vínculos antes de remover a cópia da base.

