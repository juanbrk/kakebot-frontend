import type { EChartsOption } from 'echarts';
import type { BarSeriesOption, PieSeriesOption } from 'echarts/charts';
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
} from 'echarts/components';
import type { ComposeOption, EChartsCoreOption } from 'echarts/core';

// Tiene que coincidir con el `use([...])` de `src/components/Chart.tsx`: un tipo de
// gráfico o componente nuevo se agrega en los dos lugares.
type RegisteredOption = ComposeOption<
  | BarSeriesOption
  | PieSeriesOption
  | GridComponentOption
  | LegendComponentOption
  | TooltipComponentOption
>;

// Claves con nombre propio, sin la firma `[key: string]` que ECharts agrega a sus opciones.
type NamedKeys<T> = keyof {
  [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K];
};

// Componentes que ECharts conoce pero `Chart` no registra (`title`, `dataZoom`, `dataset`…).
// Sin esto pasan por la firma abierta: compilan y en producción no se dibujan.
type UnregisteredKey = Exclude<
  NamedKeys<EChartsOption>,
  NamedKeys<RegisteredOption> | NamedKeys<EChartsCoreOption>
>;

/** Opción de ECharts limitada a lo que `Chart` registra: un tipo de serie o componente sin registrar no compila. */
export type ChartOption = RegisteredOption & { [K in UnregisteredKey]?: never };

export interface ChartProps {
  /** Opción completa de ECharts; cada cambio de referencia reemplaza el gráfico (no mergea). */
  option: ChartOption;
  /** Texto para lectores de pantalla: el gráfico se expone como una imagen. */
  ariaLabel: string;
  /** Clases del contenedor. Tienen que darle alto: ECharts no dibuja en un div de 0 px. */
  className?: string;
}
