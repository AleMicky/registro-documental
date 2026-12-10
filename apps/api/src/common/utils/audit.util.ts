export interface AuditActor {
  sub: string;
  username?: string;
}

export function resolveActor(user: AuditActor): string {
  return user.username?.trim() || user.sub;
}

export function buildCreateAudit(user: AuditActor) {
  const actor = resolveActor(user);
  return {
    creadoPor: actor,
    actualizadoPor: actor,
  };
}

export function buildUpdateAudit(user: AuditActor) {
  return {
    actualizadoPor: resolveActor(user),
  };
}
