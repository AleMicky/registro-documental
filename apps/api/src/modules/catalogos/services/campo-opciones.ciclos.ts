interface OpcionRef {
  id: string;
  campoId: string;
}

interface CondicionRef {
  opcionId: string;
  opcionPadreId: string | null;
}

/** Indica si algún campo padre ya depende (directa o indirectamente) del campo. */
export function generaCiclo(
  campoId: string,
  camposPadre: string[],
  opciones: OpcionRef[],
  condiciones: CondicionRef[],
): boolean {
  const campoDe = new Map(opciones.map((o) => [o.id, o.campoId]));
  const pendientes = [...camposPadre];
  const vistos = new Set<string>();

  while (pendientes.length) {
    const actual = pendientes.pop()!;
    if (actual === campoId) return true;
    if (vistos.has(actual)) continue;
    vistos.add(actual);
    for (const c of condiciones) {
      if (campoDe.get(c.opcionId) !== actual) continue;
      const padre = c.opcionPadreId && campoDe.get(c.opcionPadreId);
      if (padre) pendientes.push(padre);
    }
  }
  return false;
}
