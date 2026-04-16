/** Nombres en español; índice 1 = Enero … 12 = Diciembre */
export const MONTH_NAMES_ES = [
  '',
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export function labelListaMes(listaMes: number | null | undefined): string | null {
  if (listaMes == null || listaMes < 1 || listaMes > 12) return null;
  return MONTH_NAMES_ES[listaMes] ?? null;
}

/**
 * Texto para el indicador de catálogo: "Marzo 2026".
 * Si no hay año guardado, usa el año en curso.
 */
export function labelListaMesConAnio(
  listaMes: number | null | undefined,
  listaAnio?: number | null
): string | null {
  const mes = labelListaMes(listaMes);
  if (!mes) return null;
  const y =
    listaAnio != null && listaAnio >= 2000 && listaAnio <= 2100
      ? listaAnio
      : new Date().getFullYear();
  return `${mes} ${y}`;
}
