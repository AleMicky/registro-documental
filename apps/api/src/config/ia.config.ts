import type { ConfigService } from '@nestjs/config';

export interface OllamaConfig {
  baseUrl: string;
  timeoutMs: number;
}

export interface TextoDocumentoConfig {
  transformUrl: string;
  /** Vacía: los escaneados se quedan sin texto. */
  ocrUrl: string;
  timeoutMs: number;
  ocrTimeoutMs: number;
}

function leerUrl(config: ConfigService, clave: string, defecto = ''): string {
  return config.get<string>(clave, defecto).trim().replace(/\/+$/, '');
}

function leerMs(config: ConfigService, clave: string, defecto: number): number {
  const valor = Number(config.get<string>(clave));
  return Number.isFinite(valor) && valor > 0 ? valor : defecto;
}

/** Interruptor general: apagada, la web no muestra nada de IA. */
export function iaHabilitada(config: ConfigService): boolean {
  const valor = config.get<string>('IA_HABILITADA', 'false');
  return valor.trim().toLowerCase() === 'true';
}

export function buildOllamaConfig(config: ConfigService): OllamaConfig {
  return {
    baseUrl: leerUrl(config, 'OLLAMA_URL', 'http://localhost:11434'),
    timeoutMs: leerMs(config, 'OLLAMA_TIMEOUT_MS', 120_000),
  };
}

export function buildTextoDocumentoConfig(
  config: ConfigService,
): TextoDocumentoConfig {
  return {
    transformUrl: leerUrl(config, 'TRANSFORM_URL', 'http://localhost:8090'),
    ocrUrl: leerUrl(config, 'TRANSFORM_OCR_URL'),
    timeoutMs: leerMs(config, 'TRANSFORM_TIMEOUT_MS', 30_000),
    ocrTimeoutMs: leerMs(config, 'TRANSFORM_OCR_TIMEOUT_MS', 100_000),
  };
}
