import type { ConfigService } from '@nestjs/config';

const TTL_POR_DEFECTO_MS = 30_000;
const MAXIMO_ENTRADAS = 2_000;

/** Escrituras que pueden cambiar quién pertenece a qué y con qué rol. */
const RUTA_DE_MEMBRESIA = /\/(sites|groups|people)(\/|\?|$)/;

/**
 * Caché corta de las consultas de sitios, grupos y roles, que se repiten en
 * casi todas las peticiones. Los cambios hechos desde la aplicación la vacían;
 * los hechos directamente en Alfresco tardan como máximo el TTL en verse.
 */
export class MembershipCache {
  private readonly entradas = new Map<
    string,
    { expira: number; valor: Promise<unknown> }
  >();

  constructor(private readonly ttlMs: number) {}

  obtener<T>(clave: string, cargar: () => Promise<T>): Promise<T> {
    if (this.ttlMs <= 0) return cargar();

    const actual = this.entradas.get(clave);
    if (actual && actual.expira > Date.now()) {
      return actual.valor as Promise<T>;
    }

    if (this.entradas.size >= MAXIMO_ENTRADAS) this.entradas.clear();
    const valor = cargar();
    this.entradas.set(clave, { expira: Date.now() + this.ttlMs, valor });
    // Un error no se conserva: la siguiente petición vuelve a consultar.
    valor.catch(() => {
      if (this.entradas.get(clave)?.valor === valor) {
        this.entradas.delete(clave);
      }
    });
    return valor;
  }

  invalidarSiEscribe(url: string, method = 'GET'): void {
    if (method !== 'GET' && RUTA_DE_MEMBRESIA.test(url)) {
      this.entradas.clear();
    }
  }
}

const caches = new WeakMap<ConfigService, MembershipCache>();

/** Una sola caché compartida por todas las APIs de la misma configuración. */
export function getMembershipCache(config: ConfigService): MembershipCache {
  let cache = caches.get(config);
  if (!cache) {
    const ttl = Number(
      config.get<string>('ALFRESCO_CACHE_TTL_MS') ?? TTL_POR_DEFECTO_MS,
    );
    cache = new MembershipCache(
      Number.isFinite(ttl) ? ttl : TTL_POR_DEFECTO_MS,
    );
    caches.set(config, cache);
  }
  return cache;
}
