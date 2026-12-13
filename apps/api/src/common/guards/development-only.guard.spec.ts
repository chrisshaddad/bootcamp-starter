import { NotFoundException } from '@nestjs/common';
import { DevelopmentOnlyGuard } from './development-only.guard';

describe('DevelopmentOnlyGuard', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const guard = new DevelopmentOnlyGuard();

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it.each(['development', 'test'])('allows requests in %s', (nodeEnv) => {
    process.env.NODE_ENV = nodeEnv;
    expect(guard.canActivate()).toBe(true);
  });

  it('answers 404 in production', () => {
    process.env.NODE_ENV = 'production';
    expect(() => guard.canActivate()).toThrow(NotFoundException);
  });
});
