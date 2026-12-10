import type { ValueTransformer } from 'typeorm';

export const bigintToNumberTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | number | null) =>
    value === null || value === undefined ? 0 : Number(value),
};
