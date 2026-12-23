import { BadRequestException } from '@nestjs/common';
import { parseFilter } from './query-filter';

const columns = {
  status: 'user.status',
  firstName: 'user.firstName',
  isCA: 'country.isCA',
  'userType.id': 'userType.id',
  'country.id': 'country.id',
};

describe('parseFilter', () => {
  it('accepts no filter', () => {
    for (const empty of [undefined, null, '']) {
      expect(parseFilter(empty, columns)).toEqual({ where: '', parameters: {} });
    }
  });

  it.each([
    ['status != 1', 'user.status != :filter0', ['1']],
    ['isCA IS NULL', 'country.isCA IS NULL', []],
    [
      'country.id =3 AND userType.id = 2 AND status = 0',
      'country.id = :filter0 AND userType.id = :filter1 AND user.status = :filter2',
      ['3', '2', '0'],
    ],
    [
      ' not userType.id =5  and not userType.id=4 or country.id =1',
      'NOT userType.id = :filter0 AND NOT userType.id = :filter1 OR country.id = :filter2',
      ['5', '4', '1'],
    ],
    ['firstName like "%O\'Neil and co%"', 'user.firstName LIKE :filter0', ["%O'Neil and co%"]],
  ])('binds the values of %p', (filter, where, values) => {
    const parsed = parseFilter(filter, columns);
    expect(parsed.where).toBe(where);
    expect(Object.values(parsed.parameters)).toEqual(values);
  });

  it.each([
    '1=1',
    'password = "x"',
    'constructor = 1',
    'status = 1 or 1=1',
    'status = 1; drop table user',
    'status = (select 1)',
    'status = 1 union select 1',
    'status = 1 and',
    'status = 1 -- ',
    'status = 1x',
    'firstName like "a" or "1"="1"',
    'firstName like "a"b"',
    'country.id =undefined',
    ['status = 1'],
    { status: 1 },
  ])('refuses %p', (filter) => {
    expect(() => parseFilter(filter, columns)).toThrow(BadRequestException);
  });
});
