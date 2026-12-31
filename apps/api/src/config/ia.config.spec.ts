import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { iaHabilitada } from './ia.config';

describe('iaHabilitada', () => {
  it.each([
    ['true', true],
    [' TRUE ', true],
    ['false', false],
    ['', false],
    [undefined, false],
  ])('con %j devuelve %j', (valor, esperado) => {
    const config = {
      get: (_: string, defecto: string) => valor ?? defecto,
    } as unknown as ConfigService;
    expect(iaHabilitada(config)).toBe(esperado);
  });
});
