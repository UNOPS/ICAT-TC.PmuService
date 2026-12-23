import { AuthController } from './auth.controller';

describe('AuthController', () => {
  const users = {
    validateResetPasswordRequest: jest.fn(),
    resetPassword: jest.fn(),
    findUserByEmail: jest.fn(),
    updateChangePasswordToken: jest.fn(),
  };
  const mail = { sendMail: jest.fn() };
  const controller = new AuthController({} as any, users as any, {} as any, mail as any, {} as any);

  const call = async (run: (response: any) => Promise<any>) => {
    const response: any = {};
    response.status = jest.fn(() => response);
    response.send = jest.fn(() => response);
    const returned = await run(response);
    expect(returned).toBeUndefined();
    expect(response.send).toHaveBeenCalledTimes(1);
    return response.status.mock.calls[0][0];
  };

  it.each([
    [{ valid: true }, 200],
    [{ valid: false }, 400],
    [{ valid: false, expired: true }, 410],
  ])('validate-reset-password: %p answers %p', async (result, status) => {
    users.validateResetPasswordRequest.mockResolvedValue(result);
    expect(await call((r) => controller.validateResetPassword('a@b.org', 't', r))).toBe(status);
  });

  it.each([
    [{ success: true }, 200],
    [{ success: false }, 400],
    [{ success: false, expired: true }, 410],
  ])('reset-password: %p answers %p', async (result, status) => {
    users.resetPassword.mockResolvedValue(result);
    expect(await call((r) => controller.resetPassword({} as any, r))).toBe(status);
  });

  it('forgot-password: answers 400 for an unknown address and 200 for a known one', async () => {
    users.findUserByEmail.mockResolvedValue(null);
    expect(await call((r) => controller.forgotPassword({ email: 'x' } as any, r))).toBe(400);
    expect(mail.sendMail).not.toHaveBeenCalled();
    users.findUserByEmail.mockResolvedValue({ id: 1, email: 'a@b.org', firstName: 'A' });
    expect(await call((r) => controller.forgotPassword({ email: 'a@b.org' } as any, r))).toBe(200);
    expect(mail.sendMail).toHaveBeenCalledTimes(1);
  });
});
