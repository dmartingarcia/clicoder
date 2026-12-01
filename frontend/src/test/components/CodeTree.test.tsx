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
});
