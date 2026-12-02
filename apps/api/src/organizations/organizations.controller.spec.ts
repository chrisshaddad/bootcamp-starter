import { BadRequestException } from '@nestjs/common';
import { organizationListRequestSchema } from '@repo/contracts';
import { ZodValidationPipe } from '../common/pipes';

describe('GET /organizations query validation', () => {
  const pipe = new ZodValidationPipe(organizationListRequestSchema);
  const parse = (query: unknown) => pipe.transform(query, { type: 'query' });

  it('applies defaults and coerces numbers', () => {
    expect(parse({})).toEqual({ page: 1, limit: 20 });
    expect(parse({ page: '2', limit: '50', status: 'ACTIVE' })).toEqual({
      page: 2,
      limit: 50,
      status: 'ACTIVE',
    });
  });

  it.each([
    { status: 'FOO' },
    { page: 'abc' },
    { page: '0' },
    { limit: '-5' },
    { limit: '101' },
  ])('rejects %j', (query) => {
    expect(() => parse(query)).toThrow(BadRequestException);
  });
});
