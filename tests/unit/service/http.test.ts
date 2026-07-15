import { describe, it, expect } from 'vitest';
import { ok, created, fail, fromError, AppError } from '@/server/lib/http';

describe('ok()', () => {
  it('returns 200 with ok:true and data', async () => {
    const res = ok({ foo: 'bar' });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data).toEqual({ foo: 'bar' });
  });

  it('accepts custom init', async () => {
    const res = ok({ x: 1 }, { status: 200 });
    expect(res.status).toBe(200);
  });
});

describe('created()', () => {
  it('returns 201 with ok:true', async () => {
    const res = created({ id: '123' });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data).toEqual({ id: '123' });
  });
});

describe('fail()', () => {
  it('returns 400 with ok:false by default', async () => {
    const res = fail('INVALID_INPUT', 'bad input');
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error.message).toBe('bad input');
    expect(body.error.code).toBe('INVALID_INPUT');
  });

  it('returns custom status code', async () => {
    const res = fail('NOT_FOUND', 'not found', 404);
    expect(res.status).toBe(404);
  });

  it('returns 500 for INTERNAL', async () => {
    const res = fail('INTERNAL', 'server error', 500);
    expect(res.status).toBe(500);
  });
});

describe('fromError()', () => {
  it('handles AppError', async () => {
    const err = new AppError('NOT_FOUND', 'Worker not found', 404);
    const res = fromError(err);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('handles ZodError-like objects', async () => {
    const zodErr = {
      name: 'ZodError',
      issues: [{ path: ['days_delta'], message: 'Expected number' }],
    };
    const res = fromError(zodErr);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('INVALID_INPUT');
  });

  it('handles unknown errors as 500', async () => {
    const res = fromError(new Error('boom'));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('INTERNAL');
  });
});

describe('AppError', () => {
  it('has .status not .statusCode', () => {
    const err = new AppError('FORBIDDEN', 'forbidden', 403);
    expect(err.status).toBe(403);
    expect((err as unknown as { statusCode?: number }).statusCode).toBeUndefined();
  });

  it('has correct name', () => {
    const err = new AppError('INTERNAL', 'oops', 500);
    expect(err.name).toBe('AppError');
  });
});
