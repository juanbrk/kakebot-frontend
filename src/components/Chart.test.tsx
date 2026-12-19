import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chart } from '@/components/Chart';
import type { ChartOption } from '@/types/charts.types';

// jsdom no tiene layout ni ResizeObserver: se mockea ECharts y se captura el observer.
const { chartInstance, init } = vi.hoisted(() => {
  const chartInstance = { setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() };
  return { chartInstance, init: vi.fn(() => chartInstance) };
});

vi.mock('echarts/core', () => ({ init, use: vi.fn() }));

let resizeCallback: (() => void) | undefined;
const disconnect = vi.fn();

class ResizeObserverStub {
  constructor(callback: () => void) {
    resizeCallback = callback;
  }
  observe = vi.fn();
  disconnect = disconnect;
}

const OPTION_A: ChartOption = { series: [{ type: 'bar', data: [1, 2] }] };
const OPTION_B: ChartOption = { series: [{ type: 'pie', data: [3, 4] }] };

// Chequeo de tipos (lo corre `tsc`, no Vitest): lo que `Chart` no registra no compila.
export const UNREGISTERED_OPTIONS: ChartOption[] = [
  // @ts-expect-error -- serie de líneas sin registrar
  { series: [{ type: 'line', data: [1] }] },
  // @ts-expect-error -- componente `title` sin registrar
  { title: { text: 'Gastos' } },
  // @ts-expect-error -- componente `dataZoom` sin registrar
  { dataZoom: [{}] },
];

describe('Chart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resizeCallback = undefined;
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('crea la instancia al montar sobre su contenedor y le pasa la opción', () => {
    render(<Chart option={OPTION_A} ariaLabel="Gastos del mes" />);

    const container = screen.getByRole('img', { name: 'Gastos del mes' });
    expect(init).toHaveBeenCalledTimes(1);
    expect(init).toHaveBeenCalledWith(container, undefined, { renderer: 'svg' });
    expect(chartInstance.setOption).toHaveBeenCalledWith(OPTION_A, { notMerge: true });
  });

  it('llama a setOption con la opción nueva sin crear otra instancia', () => {
    const { rerender } = render(<Chart option={OPTION_A} ariaLabel="Gastos del mes" />);

    rerender(<Chart option={OPTION_B} ariaLabel="Gastos del mes" />);

    expect(init).toHaveBeenCalledTimes(1);
    expect(chartInstance.setOption).toHaveBeenLastCalledWith(OPTION_B, { notMerge: true });
  });

  it('se redimensiona cuando cambia el tamaño del contenedor', () => {
    render(<Chart option={OPTION_A} ariaLabel="Gastos del mes" />);

    resizeCallback?.();

    expect(chartInstance.resize).toHaveBeenCalledTimes(1);
  });

  it('libera la instancia y el observer al desmontar', () => {
    const { unmount } = render(<Chart option={OPTION_A} ariaLabel="Gastos del mes" />);

    unmount();

    expect(chartInstance.dispose).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
