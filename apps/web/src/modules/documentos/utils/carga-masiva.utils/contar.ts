/** «1 documento», «3 documentos». */
export const contar = (n: number, uno: string, varios = `${uno}s`) =>
  `${n} ${n === 1 ? uno : varios}`;
