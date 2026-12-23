import { CSSProperties } from "react";

// Distribución de la cuadrícula según cuántos cuadros están activos.
// La usan tanto la pantalla de notas como la vista previa.
export function gridStyle(n: number): CSSProperties {
  const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4;
  return {
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${Math.ceil(n / cols)}, minmax(0, 1fr))`,
  };
}
