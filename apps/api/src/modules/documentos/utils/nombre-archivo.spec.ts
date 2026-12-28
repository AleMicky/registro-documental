import { nombreArchivoDesdeTitulo } from './nombre-archivo';

describe('nombreArchivoDesdeTitulo', () => {
  it('usa el título y la extensión del archivo original', () => {
    expect(nombreArchivoDesdeTitulo('Memoria de cálculo', 'scan.PDF')).toBe(
      'Memoria de cálculo.pdf',
    );
  });

  it('no duplica la extensión incluida en el título', () => {
    expect(nombreArchivoDesdeTitulo('Informe.pdf', 'x.pdf')).toBe(
      'Informe.pdf',
    );
  });

  it('reemplaza caracteres que Alfresco rechaza', () => {
    expect(nombreArchivoDesdeTitulo('Acta 1/2: obra?.', 'a.docx')).toBe(
      'Acta 1-2- obra-.docx',
    );
  });

  it('respeta el máximo de 255 caracteres', () => {
    expect(nombreArchivoDesdeTitulo('a'.repeat(300), 'a.pdf')).toHaveLength(
      255,
    );
  });
});
