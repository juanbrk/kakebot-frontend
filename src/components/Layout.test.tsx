import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Layout } from '@/components/Layout';

describe('Layout', () => {
  it('muestra los 4 links del menú con su ruta', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Layout />
      </MemoryRouter>
    );

    const links = [
      { name: 'Dashboard', href: '/dashboard' },
      { name: 'Transacciones', href: '/transactions' },
      { name: 'Reportes', href: '/reports' },
      { name: 'Configuración', href: '/settings' },
    ];

    for (const { name, href } of links) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    }
  });
});
