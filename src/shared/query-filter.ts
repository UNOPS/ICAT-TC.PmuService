import { BadRequestException } from '@nestjs/common';

export interface ParsedFilter {
  where: string;
  parameters: Record<string, string>;
}

const CONDITION =
  /\s*(not\s+)?([a-z.]+)\s*(?:is\s+(null)|(=|!=|like\s)\s*(?:(-?\d+)|"([^"]*)"))\s*(?:(and|or)\s|$)/iy;

/**
 * Parses the conditions the web app sends, such as
 * `firstName like "%ana%" and userType.id =3`, into a query with bound values.
 * `columns` lists the accepted names and the column each one stands for.
 * Anything else is refused, so request text never reaches the SQL.
 */
export function parseFilter(filter: unknown, columns: Record<string, string>): ParsedFilter {
  const result: ParsedFilter = { where: '', parameters: {} };
  if (filter === undefined || filter === null || filter === '') {
    return result;
  }
  if (typeof filter !== 'string') {
    throw new BadRequestException('Invalid filter');
  }

  let position = 0;
  let joiner = '';
  do {
    CONDITION.lastIndex = position;
    const match = CONDITION.exec(filter);
    const column = match && Object.prototype.hasOwnProperty.call(columns, match[2]) && columns[match[2]];
    if (!column) {
      throw new BadRequestException('Invalid filter');
    }

    const [text, not, , isNull, operator, number, quoted, next] = match;
    let condition = `${column} IS NULL`;
    if (!isNull) {
      const name = `filter${Object.keys(result.parameters).length}`;
      result.parameters[name] = number ?? quoted;
      condition = `${column} ${operator.trim().toUpperCase()} :${name}`;
    }
    result.where += `${joiner}${not ? 'NOT ' : ''}${condition}`;
    joiner = next ? ` ${next.toUpperCase()} ` : '';
    position += text.length;
  } while (joiner);

  return result;
}
