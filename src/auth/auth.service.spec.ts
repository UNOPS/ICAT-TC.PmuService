import { classToPlain } from 'class-transformer';
import { User } from 'src/users/user.entity';
import { UsersService } from 'src/users/users.service';
import { getJwtSecret } from './constants';

describe('getJwtSecret', () => {
  it('has no fallback', () => {
    delete process.env.JWT_SECRET;
    expect(() => getJwtSecret()).toThrow('JWT_SECRET is not set');
    process.env.JWT_SECRET = 'x';
    expect(getJwtSecret()).toBe('x');
  });
});

describe('password reset', () => {
  let user: any;
  let service: UsersService;
  const mail = { sendMail: jest.fn() };

  beforeEach(() => {
    user = {
      email: 'a@b.org', salt: '$2b$04$abcdefghijklmnopqrstuu', password: 'OLD',
      resetToken: '', resetTokenExpiration: null, userType: { id: 1 },
    };
    const repo: any = {
      metadata: { columns: [], relations: [], connection: { options: { type: 'mysql' } } },
      findOne: async ({ where }) => (where.email === user.email || where.id ? user : null),
      save: async (value: any) => value,
    };
    service = new UsersService(repo, repo, repo, repo, mail as any, {} as any, repo);
  });

  const reset = (token: any) =>
    service.resetPassword({ email: 'a@b.org', token, password: 'new', code: undefined });

  it.each([undefined, null, '', 'wrong'])('refuses token %p when no reset is pending', async (token) => {
    expect((await reset(token)).success).toBe(false);
    expect(user.password).toBe('OLD');
  });

  it('refuses a missing or wrong token while a reset is pending', async () => {
    user.resetToken = 'tok';
    expect((await reset(undefined)).success).toBe(false);
    expect((await reset('wrong')).success).toBe(false);
    expect(user.password).toBe('OLD');
  });

  it('accepts the right token once, and not after it expired', async () => {
    user.resetToken = 'tok';
    user.resetTokenExpiration = new Date(Date.now() - 1000);
    expect(await reset('tok')).toMatchObject({ success: false, expired: true });
    user.resetTokenExpiration = new Date(Date.now() + 1000);
    expect((await reset('tok')).success).toBe(true);
    expect(user.password).not.toBe('OLD');
    expect((await reset('tok')).success).toBe(false);
  });

  it('puts the token in the invite of a new PMU user', async () => {
    mail.sendMail.mockClear();
    process.env.ClientURl = 'https://pmu.example/';
    const created = await service.create({ firstName: 'A', lastName: 'B', email: 'n@b.org', userType: 1 } as any);
    expect(mail.sendMail.mock.calls[0][3]).toContain(`https://pmu.example/reset-password?token=${created.resetToken}"`);
  });

  it('never serializes credentials', () => {
    const plain = classToPlain(Object.assign(new User(), { ...user, resetToken: 'tok' }));
    for (const field of ['password', 'salt', 'resetToken', 'resetTokenExpiration']) {
      expect(plain).not.toHaveProperty(field);
    }
  });
});
