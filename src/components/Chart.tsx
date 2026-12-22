import { BarChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
// Renombrado: react-hooks 7 toma un `use()` suelto por el hook de React 19.
import { init, use as registerEchartsModules } from 'echarts/core';
import type { EChartsType } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { useEffect, useRef } from 'react';
import type { ChartProps } from '@/types/charts.types';

// Único punto de entrada a ECharts (ESLint prohíbe importarlo en otro archivo).
// Solo se registra lo que se usa, para que el bundle no cargue ECharts entero:
// un tipo de gráfico nuevo se agrega acá y en `ChartOption` (`@/types/charts.types`).
registerEchartsModules([BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer]);

const DEFAULT_CLASS_NAME = 'h-64 w-full';

export const Chart = ({ option, ariaLabel, className = DEFAULT_CLASS_NAME }: ChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);

  // Una instancia por montaje; se redibuja al cambiar el tamaño del contenedor.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = init(container, undefined, { renderer: 'svg' });
    chartRef.current = chart;

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  // Declarado después del init: en el montaje corre con la instancia ya creada.
  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  return <div ref={containerRef} role="img" aria-label={ariaLabel} className={className} />;
};
