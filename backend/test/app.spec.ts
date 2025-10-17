import { describe, expect, it } from 'vitest';
import { AppService } from '../src/app.service';

describe('AppService', () => {
  it('returns an ok status object', () => {
    const service = new AppService();
    expect(service.getStatus()).toEqual({ status: 'ok' });
  });
});
