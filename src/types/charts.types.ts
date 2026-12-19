import type { EChartsCoreOption } from 'echarts/core';

export interface ChartProps {
  /** Opción completa de ECharts; cada cambio de referencia reemplaza el gráfico (no mergea). */
  option: EChartsCoreOption;
  /** Texto para lectores de pantalla: el gráfico se expone como una imagen. */
  ariaLabel: string;
  /** Clases del contenedor. Tienen que darle alto: ECharts no dibuja en un div de 0 px. */
  className?: string;
}
