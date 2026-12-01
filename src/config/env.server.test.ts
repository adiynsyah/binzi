import { afterEach, describe, expect, it, vi } from 'vitest'

// `server-only` throws when bundled without the react-server condition; stub
// it so the module under test can be imported inside Vitest.
vi.mock('server-only', () => ({}))

const PLANTED_SECRET = 'sk-planted-secret-must-never-leak-123'

async function importServerEnv() {
  vi.resetModules()
  return import('./env.server')
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('server env schema', () => {
  it('defaults MAIL_TRANSPORT to log in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const { serverEnv } = await importServerEnv()
    expect(serverEnv.MAIL_TRANSPORT).toBe('log')
  })

  it('requires MAIL_TRANSPORT outside development', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    await expect(importServerEnv()).rejects.toThrow(/MAIL_TRANSPORT/)
  })

  it('requires Resend credentials when MAIL_TRANSPORT=resend', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('MAIL_TRANSPORT', 'resend')
    const error = await importServerEnv().then(
      () => null,
      (e: Error) => e,
    )
    expect(error).toBeInstanceOf(Error)
    expect(error?.message).toMatch(/RESEND_API_KEY/)
    expect(error?.message).toMatch(/MAIL_FROM/)
  })

  it('accepts resend transport with credentials set', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('MAIL_TRANSPORT', 'resend')
    vi.stubEnv('RESEND_API_KEY', PLANTED_SECRET)
    vi.stubEnv('MAIL_FROM', 'no-reply@example.com')
    const { serverEnv } = await importServerEnv()
    expect(serverEnv.MAIL_TRANSPORT).toBe('resend')
  })

  it('rejects an invalid MAIL_TRANSPORT without echoing its value', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('MAIL_TRANSPORT', PLANTED_SECRET)
    const error = await importServerEnv().then(
      () => null,
      (e: Error) => e,
    )
    expect(error).toBeInstanceOf(Error)
    expect(error?.message).toMatch(/MAIL_TRANSPORT/)
    expect(error?.message).not.toContain(PLANTED_SECRET)
  })

  describe('R2_* (all four or none)', () => {
    const R2_VALID = {
      R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
      R2_ACCESS_KEY_ID: 'planted-access-key-id',
      R2_SECRET_ACCESS_KEY: PLANTED_SECRET,
      R2_BUCKET: 'binzi-media-dev',
    }

    function stubR2(values: Partial<Record<keyof typeof R2_VALID, string>>) {
      vi.stubEnv('NODE_ENV', 'development')
      for (const key of Object.keys(R2_VALID) as (keyof typeof R2_VALID)[]) {
        vi.stubEnv(key, values[key] ?? '')
      }
    }

    async function importError() {
      return importServerEnv().then(
        () => null,
        (e: Error) => e,
      )
    }

    it('requires the other R2_* vars when one is set', async () => {
      stubR2({ R2_BUCKET: R2_VALID.R2_BUCKET })
      const error = await importError()
      expect(error).toBeInstanceOf(Error)
      for (const key of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']) {
        expect(error?.message).toContain(`${key}: required when any R2_* is set`)
      }
      expect(error?.message).not.toMatch(/R2_BUCKET:/)
    })

    it('does not echo the secret when only the secret is set', async () => {
      stubR2({ R2_SECRET_ACCESS_KEY: PLANTED_SECRET })
      const error = await importError()
      expect(error?.message).toMatch(/R2_ACCOUNT_ID/)
      expect(error?.message).not.toContain(PLANTED_SECRET)
    })

    it('accepts all four set', async () => {
      stubR2(R2_VALID)
      const { serverEnv } = await importServerEnv()
      expect(serverEnv.R2_BUCKET).toBe('binzi-media-dev')
      expect(serverEnv.R2_ACCOUNT_ID).toBe(R2_VALID.R2_ACCOUNT_ID)
    })

    it('accepts all four empty or whitespace', async () => {
      stubR2({ R2_ACCOUNT_ID: '', R2_ACCESS_KEY_ID: '  ' })
      const { serverEnv } = await importServerEnv()
      expect(serverEnv.R2_ACCOUNT_ID).toBeUndefined()
      expect(serverEnv.R2_ACCESS_KEY_ID).toBeUndefined()
      expect(serverEnv.R2_SECRET_ACCESS_KEY).toBeUndefined()
      expect(serverEnv.R2_BUCKET).toBeUndefined()
    })

    it('rejects a malformed R2_ACCOUNT_ID without echoing its value', async () => {
      const malformed = '0123456789ABCDEF0123456789ABCDEF'
      stubR2({ ...R2_VALID, R2_ACCOUNT_ID: malformed })
      const error = await importError()
      expect(error?.message).toMatch(/R2_ACCOUNT_ID: must be 32 lowercase hex characters/)
      expect(error?.message).not.toContain(malformed)
      expect(error?.message).not.toContain(PLANTED_SECRET)
    })

    it('rejects a malformed R2_BUCKET without echoing its value', async () => {
      const malformed = 'Binzi_Media'
      stubR2({ ...R2_VALID, R2_BUCKET: malformed })
      const error = await importError()
      expect(error?.message).toMatch(/R2_BUCKET: must be a valid R2 bucket name/)
      expect(error?.message).not.toContain(malformed)
    })
  })

  it('treats empty strings from a copied .env.example as unset', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('DATABASE_URL', '')
    vi.stubEnv('BETTER_AUTH_SECRET', '   ')
    const { serverEnv } = await importServerEnv()
    expect(serverEnv.DATABASE_URL).toBeUndefined()
    expect(serverEnv.BETTER_AUTH_SECRET).toBeUndefined()
  })
})
