import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../helpers';
import { CodeTree } from '@/components/CodeTree';
import type { Cie10Child } from '@/lib/cie10';

const child = (code: string, description: string, has_children: boolean): Cie10Child => ({
  code,
  description,
  type: 'diagnosis',
  metadata: {},
  is_virtual: false,
  has_children,
});

const initial = [
  child('J45.2', 'Asma leve intermitente', false),
  child('J45.3', 'Asma leve persistente', true),
];

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ children: [child('J45.30', 'Sin complicación', false)], is_leaf: false }),
  } as Response);
});

function renderTree() {
  return renderWithProviders(
    <CodeTree
      ancestors={[{ code: 'J', description: 'Aparato respiratorio' }]}
      current={{ code: 'J45', description: 'Asma' }}
      initialChildren={initial}
    />
  );
}

describe('CodeTree', () => {
  it('renders ancestors, current node and children as real links', () => {
    renderTree();
    expect(screen.getByRole('tree')).toBeInTheDocument();
    expect(screen.getByText('Aparato respiratorio')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /J45\.2/ })).toHaveAttribute('href', '/codes/J45.2');
    expect(screen.getByRole('treeitem', { current: 'page' })).toBeInTheDocument();
  });

  it('only shows an expand button for children that have descendants', () => {
    renderTree();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('lazily loads children on expand and collapses again', async () => {
    renderTree();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByText('Sin complicación')).toBeInTheDocument());
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/cie10/codes/J45.3/children')
    );

    fireEvent.click(screen.getByRole('button', { name: 'cie10.collapse' }));
    expect(screen.queryByText('Sin complicación')).not.toBeInTheDocument();
  });

  it('al reabrir un nodo ya cargado no vuelve a pedir sus hijos', async () => {
    renderTree();
    fireEvent.click(screen.getByRole('button'));
    await screen.findByText('Sin complicación');
    fireEvent.click(screen.getByRole('button', { name: 'cie10.collapse' }));
    fireEvent.click(screen.getByRole('button', { name: 'cie10.expand' }));
    expect(screen.getByText('Sin complicación')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('mientras carga muestra el indicador y el botón sigue siendo el mismo', async () => {
    let resolver!: (v: unknown) => void;
    global.fetch = vi.fn().mockReturnValue(new Promise((r) => (resolver = r)));
    const { container } = renderTree();
    fireEvent.click(screen.getByRole('button'));
    expect(container.querySelector('.animate-spin')).not.toBeNull();
    resolver({ ok: true, json: async () => ({ children: [], is_leaf: true }) });
    await waitFor(() => expect(container.querySelector('.animate-spin')).toBeNull());
  });

  it('si al expandir no trae hijos, el nodo deja de ser expandible', async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ children: [], is_leaf: true }) });
    renderTree();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
  });

  it('un error del backend al expandir tampoco deja el nodo roto', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 } as Response);
    renderTree();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('button')).not.toBeInTheDocument());
  });

  it('con el teclado: flecha derecha expande y flecha izquierda colapsa', async () => {
    renderTree();
    const boton = screen.getByRole('button');
    fireEvent.keyDown(boton, { key: 'ArrowRight' });
    await screen.findByText('Sin complicación');
    fireEvent.keyDown(screen.getByRole('button', { name: 'cie10.collapse' }), {
      key: 'ArrowLeft',
    });
    expect(screen.queryByText('Sin complicación')).not.toBeInTheDocument();
  });

  it('flecha derecha con el nodo ya abierto o izquierda con el nodo cerrado no hacen nada', async () => {
    renderTree();
    const boton = screen.getByRole('button');
    fireEvent.keyDown(boton, { key: 'ArrowLeft' });
    expect(global.fetch).not.toHaveBeenCalled();
    fireEvent.keyDown(boton, { key: 'ArrowRight' });
    await screen.findByText('Sin complicación');
    fireEvent.keyDown(screen.getByRole('button', { name: 'cie10.collapse' }), {
      key: 'ArrowRight',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Sin complicación')).toBeInTheDocument();
  });

  it('las flechas arriba y abajo mueven el foco entre los elementos visibles', () => {
    renderTree();
    const enlaces = screen.getAllByRole('link');
    enlaces[0].focus();
    fireEvent.keyDown(screen.getByRole('tree'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(enlaces[1]);
    fireEvent.keyDown(screen.getByRole('tree'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(enlaces[0]);
  });

  it('en los extremos las flechas no sacan el foco del árbol, y otras teclas se ignoran', () => {
    renderTree();
    const enlaces = screen.getAllByRole('link');
    enlaces[0].focus();
    fireEvent.keyDown(screen.getByRole('tree'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(enlaces[0]);
    fireEvent.keyDown(screen.getByRole('tree'), { key: 'a' });
    expect(document.activeElement).toBe(enlaces[0]);
  });

  it('sin descripción pinta "categoría" en cursiva y sin hijos no pinta grupo', () => {
    renderWithProviders(
      <CodeTree ancestors={[]} current={{ code: 'J4', description: null }} initialChildren={[]} />
    );
    expect(screen.getByText('cie10.category')).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
