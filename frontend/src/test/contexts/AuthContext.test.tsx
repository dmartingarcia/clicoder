import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, waitFor } from '@testing-library/react';
import React from 'react';
import '../helpers';

vi.mock('@/lib/config', () => ({
  config: { apiUrl: 'http://localhost:4000/api' },
}));

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { disconnectSocket, setSocketToken } from '@/lib/socket';

function Probe({ onRender }: { onRender: (ctx: ReturnType<typeof useAuth>) => void }) {
  const ctx = useAuth();
  onRender(ctx);
  return null;
}

function renderProvider() {
  let capturedCtx!: ReturnType<typeof useAuth>;

  render(
    <AuthProvider>
      <Probe
        onRender={(ctx) => {
          capturedCtx = ctx;
        }}
      />
    </AuthProvider>
  );

  return () => capturedCtx;
}

function mockFetch(body: unknown, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('initial state', () => {
    it('starts with user=null and token=null when localStorage is empty', async () => {
      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));
      expect(getCtx().user).toBeNull();
      expect(getCtx().token).toBeNull();
    });

    it('restores user and token from localStorage on mount', async () => {
      const stored = {
        user: {
          id: 'u1',
          first_name: 'Ana',
          last_name: 'García',
          username: 'ana',
          email: 'ana@ex.com',
        },
        token: 'tok-stored',
      };
      localStorage.setItem('cie10_auth', JSON.stringify(stored));

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      expect(getCtx().user?.email).toBe('ana@ex.com');
      expect(getCtx().token).toBe('tok-stored');
    });

    it('starts with pendingEmail=null', async () => {
      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));
      expect(getCtx().pendingEmail).toBeNull();
    });
  });

  describe('login', () => {
    it('returns empty object and persists session on success', async () => {
      mockFetch(
        {
          token: 'tok-ok',
          user: {
            id: 'u1',
            first_name: 'María',
            last_name: 'García',
            username: 'maria',
            email: 'maria@h.com',
          },
        },
        200
      );

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().login('maria@h.com', 'pass1234');
      });

      expect(result).toEqual({});
      expect(getCtx().user?.email).toBe('maria@h.com');
      expect(getCtx().token).toBe('tok-ok');
    });

    it('persists session to localStorage on success', async () => {
      mockFetch(
        {
          token: 'tok-local',
          user: { id: 'u1', first_name: 'A', last_name: 'B', username: 'ab', email: 'ab@ex.com' },
        },
        200
      );

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      await act(async () => {
        await getCtx().login('ab@ex.com', 'pass');
      });

      const stored = JSON.parse(localStorage.getItem('cie10_auth') ?? 'null');
      expect(stored?.token).toBe('tok-local');
    });

    it('returns an error object on 401', async () => {
      mockFetch({ error: 'Invalid credentials' }, 401);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().login('bad@ex.com', 'wrong');
      });

      expect(result.error).toBe('Invalid credentials');
      expect(getCtx().user).toBeNull();
    });

    it('returns network error when fetch throws', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().login('x@x.com', 'pass');
      });

      expect(result.error).toBe('No se pudo conectar con el servidor');
    });
  });

  describe('register', () => {
    const fields = {
      first_name: 'Ana',
      last_name: 'López',
      username: 'ana_lopez',
      email: 'ana@h.com',
      password: 'SecurePass1!',
    };

    it('sets pendingEmail on successful pending_confirmation response', async () => {
      mockFetch({ status: 'pending_confirmation' }, 201);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      await act(async () => {
        await getCtx().register(fields);
      });

      expect(getCtx().pendingEmail).toBe('ana@h.com');
    });

    it('returns empty object when registration succeeds', async () => {
      mockFetch({ status: 'pending_confirmation' }, 201);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().register(fields);
      });

      expect(result).toEqual({});
    });

    it('returns the first validation error on 422', async () => {
      mockFetch({ errors: { email: ['Email ya registrado'] } }, 422);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().register(fields);
      });

      expect(result.error).toBe('Email ya registrado');
    });

    it('returns generic error message when response has no errors field', async () => {
      mockFetch({ message: 'Something went wrong' }, 422);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().register(fields);
      });

      expect(result.error).toBe('Error al registrarse');
    });

    it('persists session on register success with user/token (not pending_confirmation)', async () => {
      mockFetch(
        {
          user: {
            id: 'u2',
            first_name: 'Ana',
            last_name: 'López',
            username: 'ana_lopez',
            email: 'ana@h.com',
          },
          token: 'tok-register',
        },
        201
      );

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().register(fields);
      });

      expect(result).toEqual({});
      expect(getCtx().user).not.toBeNull();
      expect(getCtx().token).toBe('tok-register');
    });

    it('returns network error when fetch throws', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('net fail'));

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      let result!: { error?: string };
      await act(async () => {
        result = await getCtx().register(fields);
      });

      expect(result.error).toBe('No se pudo conectar con el servidor');
    });
  });

  describe('logout', () => {
    it('clears user and token on logout', async () => {
      mockFetch(
        {
          token: 'tok-x',
          user: { id: 'u1', first_name: 'A', last_name: 'B', username: 'ab', email: 'ab@ex.com' },
        },
        200
      );

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      await act(async () => {
        await getCtx().login('ab@ex.com', 'pass');
      });
      expect(getCtx().user).not.toBeNull();

      act(() => {
        getCtx().logout();
      });

      expect(getCtx().user).toBeNull();
      expect(getCtx().token).toBeNull();
    });

    it('removes session from localStorage on logout', async () => {
      mockFetch(
        {
          token: 'tok-x',
          user: { id: 'u1', first_name: 'A', last_name: 'B', username: 'ab', email: 'ab@ex.com' },
        },
        200
      );

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));
      await act(async () => {
        await getCtx().login('ab@ex.com', 'pass');
      });

      act(() => {
        getCtx().logout();
      });

      expect(localStorage.getItem('cie10_auth')).toBeNull();
    });

    it('clears pendingEmail on logout', async () => {
      mockFetch({ status: 'pending_confirmation' }, 201);

      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));

      await act(async () => {
        await getCtx().register({
          first_name: 'A',
          last_name: 'B',
          username: 'ab',
          email: 'ab@h.com',
          password: 'SecurePass1!',
        });
      });
      expect(getCtx().pendingEmail).toBe('ab@h.com');

      act(() => {
        getCtx().logout();
      });
      expect(getCtx().pendingEmail).toBeNull();
    });
  });

  describe('useAuth outside provider', () => {
    it('throws when used outside AuthProvider', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() => render(<Probe onRender={() => {}} />)).toThrow(
        'useAuth must be used within AuthProvider'
      );
      spy.mockRestore();
    });
  });

  describe('localStorage error handling', () => {
    it('handles corrupt localStorage JSON gracefully (loadFromStorage catch)', async () => {
      localStorage.setItem('cie10_auth', 'NOT_VALID_JSON{{{');
      const getCtx = renderProvider();
      await waitFor(() => expect(getCtx().mounted).toBe(true));
      expect(getCtx().user).toBeNull();
    });
  });
});

describe('AuthProvider: contraseña, confirmación y cookie de sesión', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.cookie = 'cie10_session=; Max-Age=0; Path=/';
  });

  const sesion = {
    user: { id: 'u1', first_name: 'A', last_name: 'B', username: 'ab', email: 'a@b.c' },
    token: 'tok en',
  };

  it('login marca notConfirmed cuando el backend dice email_not_confirmed', async () => {
    mockFetch({ error: 'Confirma tu email', code: 'email_not_confirmed' }, 403);
    const ctx = renderProvider();
    let res!: Awaited<ReturnType<ReturnType<typeof ctx>['login']>>;
    await act(async () => {
      res = await ctx().login('a@b.c', 'x');
    });
    expect(res).toEqual({ error: 'Confirma tu email', notConfirmed: true });
  });

  it('login con error sin mensaje usa el genérico y no marca notConfirmed', async () => {
    mockFetch({}, 500);
    const ctx = renderProvider();
    let res!: Awaited<ReturnType<ReturnType<typeof ctx>['login']>>;
    await act(async () => {
      res = await ctx().login('a@b.c', 'x');
    });
    expect(res).toEqual({ error: 'Error al iniciar sesión', notConfirmed: false });
  });

  describe.each([
    ['resendConfirmation', '/auth/resend-confirmation'],
    ['forgotPassword', '/auth/forgot-password'],
  ] as const)('%s', (metodo, ruta) => {
    it('devuelve el mensaje del servidor y envía el email', async () => {
      mockFetch({ message: 'Revisa tu correo' });
      const ctx = renderProvider();
      let res!: { error?: string; message?: string };
      await act(async () => {
        res = await ctx()[metodo]('a@b.c');
      });
      expect(res).toEqual({ message: 'Revisa tu correo' });
      const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toMatch(new RegExp(`${ruta}$`));
      expect(JSON.parse(init.body)).toEqual({ email: 'a@b.c' });
    });

    it('devuelve el error del servidor, o "Error" si no trae mensaje', async () => {
      mockFetch({ error: 'Demasiados intentos' }, 429);
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx()[metodo]('a@b.c');
      });
      expect(res).toEqual({ error: 'Demasiados intentos' });
      mockFetch({}, 500);
      await act(async () => {
        res = await ctx()[metodo]('a@b.c');
      });
      expect(res).toEqual({ error: 'Error' });
    });

    it('avisa si no hay conexión', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('red'));
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx()[metodo]('a@b.c');
      });
      expect(res).toEqual({ error: 'No se pudo conectar con el servidor' });
    });
  });

  describe('resetPassword', () => {
    it('con un token válido abre sesión y la guarda', async () => {
      mockFetch(sesion);
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx().resetPassword('t', 'nueva');
      });
      expect(res).toEqual({});
      await waitFor(() => expect(ctx().user?.id).toBe('u1'));
      expect(JSON.parse(localStorage.getItem('cie10_auth')!).token).toBe('tok en');
      const init = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1];
      expect(JSON.parse(init.body)).toEqual({ token: 't', password: 'nueva' });
    });

    it('devuelve el primer error de validación', async () => {
      mockFetch({ errors: { password: ['Muy corta', 'Otra'] } }, 422);
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx().resetPassword('t', 'x');
      });
      expect(res).toEqual({ error: 'Muy corta' });
      expect(ctx().user).toBeNull();
    });

    it('devuelve el error simple, o "Error" si no hay ninguno', async () => {
      mockFetch({ error: 'Token caducado' }, 400);
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx().resetPassword('t', 'x');
      });
      expect(res).toEqual({ error: 'Token caducado' });
      mockFetch({}, 400);
      await act(async () => {
        res = await ctx().resetPassword('t', 'x');
      });
      expect(res).toEqual({ error: 'Error' });
    });

    it('avisa si no hay conexión', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('red'));
      const ctx = renderProvider();
      let res!: { error?: string };
      await act(async () => {
        res = await ctx().resetPassword('t', 'x');
      });
      expect(res).toEqual({ error: 'No se pudo conectar con el servidor' });
    });
  });

  it('clearPending borra el email pendiente de confirmar', async () => {
    mockFetch({ status: 'pending_confirmation' }, 201);
    const ctx = renderProvider();
    await act(async () => {
      await ctx().register({
        first_name: 'A',
        last_name: 'B',
        username: 'ab',
        email: 'a@b.c',
        password: 'x',
      });
    });
    expect(ctx().pendingEmail).toBe('a@b.c');
    act(() => ctx().clearPending());
    expect(ctx().pendingEmail).toBeNull();
  });

  it('la cookie de sesión se escribe al entrar y se borra al salir', async () => {
    localStorage.setItem('cie10_auth', JSON.stringify(sesion));
    const ctx = renderProvider();
    await waitFor(() => expect(document.cookie).toContain('cie10_session=tok%20en'));
    act(() => ctx().logout());
    await waitFor(() => expect(document.cookie).not.toContain('cie10_session=tok'));
  });
});

describe('AuthProvider: renovación de sesión', () => {
  const sesion = {
    user: { id: 'u1', first_name: 'A', last_name: 'B', username: 'ab', email: 'a@b.c' },
    token: 'viejo',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('cie10_auth', JSON.stringify(sesion));
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('al abrir la app renueva el token y lo guarda también para el socket', async () => {
    mockFetch({ token: 'nuevo' });
    const getCtx = renderProvider();

    await waitFor(() => expect(getCtx().token).toBe('nuevo'));
    expect(JSON.parse(localStorage.getItem('cie10_auth')!).token).toBe('nuevo');
    expect(setSocketToken).toHaveBeenCalledWith('nuevo');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/refresh'),
      expect.objectContaining({ method: 'POST', headers: { Authorization: 'Bearer viejo' } })
    );
  });

  it('si el servidor responde 401 cierra la sesión y desconecta el socket', async () => {
    mockFetch({ error: 'Unauthorized' }, 401);
    const getCtx = renderProvider();

    await waitFor(() => expect(getCtx().token).toBeNull());
    expect(getCtx().user).toBeNull();
    expect(localStorage.getItem('cie10_auth')).toBeNull();
    expect(disconnectSocket).toHaveBeenCalled();
  });

  it('si el servidor falla (500) o no hay red, conserva la sesión', async () => {
    mockFetch({}, 500);
    const getCtx = renderProvider();
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(getCtx().token).toBe('viejo');

    global.fetch = vi.fn().mockRejectedValue(new Error('offline'));
    act(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(getCtx().token).toBe('viejo');
  });

  it('vuelve a renovar al volver a la pestaña', async () => {
    mockFetch({ token: 'uno' });
    const getCtx = renderProvider();
    await waitFor(() => expect(getCtx().token).toBe('uno'));

    mockFetch({ token: 'dos' });
    act(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(getCtx().token).toBe('dos'));
  });

  it('renueva cada 10 minutos mientras haya sesión', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockFetch({ token: 'uno' });
    const getCtx = renderProvider();
    await waitFor(() => expect(getCtx().token).toBe('uno'));

    mockFetch({ token: 'dos' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    });
    await waitFor(() => expect(getCtx().token).toBe('dos'));
  });

  it('sin sesión no llama a /auth/refresh', async () => {
    localStorage.clear();
    mockFetch({ token: 'x' });
    renderProvider();
    await act(async () => {});
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
