import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateRepoFolderDto, UpdateRepoFolderDto } from './nodos.dto';

const errores = async (
  dto: typeof CreateRepoFolderDto | typeof UpdateRepoFolderDto,
  datos: object,
) =>
  (await validate(plainToInstance(dto as typeof CreateRepoFolderDto, datos)))
    .map((e) => e.property);

describe('Carpetas del repositorio: nombre y descripción', () => {
  it('son obligatorios al crear, y no valen espacios', async () => {
    const parentId = 'p1';
    expect(await errores(CreateRepoFolderDto, { parentId })).toEqual([
      'name',
      'description',
    ]);
    expect(
      await errores(CreateRepoFolderDto, {
        parentId,
        name: ' ',
        description: ' ',
      }),
    ).toEqual(['name', 'description']);
    expect(
      await errores(CreateRepoFolderDto, {
        parentId,
        name: '2026',
        description: 'Contratos',
      }),
    ).toEqual([]);
  });

  it('no se pueden vaciar al editar', async () => {
    expect(await errores(UpdateRepoFolderDto, { description: '' })).toEqual([
      'description',
    ]);
    expect(await errores(UpdateRepoFolderDto, { name: '2027' })).toEqual([]);
  });
});
