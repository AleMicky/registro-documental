import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { SeguridadController } from '../seguridad.controller';
import { SeguridadGruposController } from '../controllers/seguridad-grupos.controller';
import { SeguridadUsuariosController } from '../controllers/seguridad-usuarios.controller';
import { DirectorioExternoGuard } from './directorio-externo.guard';

const guardWith = (value?: string) =>
  new DirectorioExternoGuard({
    get: (key: string, fallback?: string) =>
      key === 'USUARIOS_GESTIONADOS_EN_AD' ? value : fallback,
  } as unknown as ConfigService);

function protectedRoutes(controller: { prototype: object }): string[] {
  const prototype = controller.prototype as Record<string, object>;
  return Object.getOwnPropertyNames(prototype)
    .filter((name) => {
      const guards = (Reflect.getMetadata('__guards__', prototype[name]) ??
        []) as unknown[];
      return guards.includes(DirectorioExternoGuard);
    })
    .sort();
}

describe('DirectorioExternoGuard', () => {
  it('solo bloquea cuando los usuarios se gestionan en AD', () => {
    expect(guardWith().canActivate()).toBe(true);
    expect(() => guardWith('true').canActivate()).toThrow(ForbiddenException);
  });

  it('protege las escrituras de usuarios y grupos, no las de roles', () => {
    expect(protectedRoutes(SeguridadUsuariosController)).toEqual([
      'createUsuario',
      'deleteUsuario',
      'resetUsuarioPassword',
      'syncUsuarioGrupos',
      'updateUsuario',
    ]);
    expect(protectedRoutes(SeguridadGruposController)).toEqual([
      'addGrupoMiembros',
      'createGrupo',
      'deleteGrupo',
      'removeGrupoMiembro',
      'updateGrupo',
    ]);
    expect(protectedRoutes(SeguridadController)).toEqual([
      'importarUsuariosAlfresco',
    ]);
  });
});
