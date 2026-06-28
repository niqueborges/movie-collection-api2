import { BadRequestException } from '@nestjs/common';
import * as Papa from 'papaparse';

export class MovieFileParser {
  static parse(file: Express.Multer.File): Record<string, unknown>[] {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const content = file.buffer.toString('utf-8');

    if (ext === 'json') {
      try {
        const parsed: unknown = JSON.parse(content);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (item): item is Record<string, unknown> =>
              typeof item === 'object' && item !== null,
          );
        } else if (typeof parsed === 'object' && parsed !== null) {
          return [parsed as Record<string, unknown>];
        }
        throw new BadRequestException('Invalid JSON format');
      } catch {
        throw new BadRequestException('Invalid JSON format');
      }
    } else if (ext === 'csv') {
      const parsed = Papa.parse(content, {
        header: true,
        skipEmptyLines: true,
      });
      if (parsed.errors.length > 0) {
        throw new BadRequestException('Invalid CSV format');
      }
      return parsed.data as Record<string, unknown>[];
    } else {
      throw new BadRequestException('Unsupported file format. Use CSV or JSON');
    }
  }
}
