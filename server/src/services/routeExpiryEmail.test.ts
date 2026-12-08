import { afterEach, describe, expect, it } from 'vitest';
import {
  routeEmailHtml,
  routeEmailSubject,
  routeEmailText,
  stageForDaysLeft,
  type ExpiringRoute,
} from './routeExpiryEmail';

const route = (overrides: Partial<ExpiringRoute> = {}): ExpiringRoute => ({
  id: '042',
  reference: null,
  agent: 'Agent Co',
  shipping_line: 'MSC',
  origin: 'Haifa',
  destination: 'New York',
  origin_port: null,
  destination_port: null,
  validity: '2026-12-31',
  days_left: 5,
  ...overrides,
});

describe('stageForDaysLeft', () => {
  it.each([
    [7, 'week'],
    [2, 'week'],
    [1, 'day'],
    [0, 'day'],
    [-1, 'expired'],
    [-30, 'expired'],
  ])('%i days left is the %s stage', (daysLeft, stage) => {
    expect(stageForDaysLeft(daysLeft)).toBe(stage);
  });
});

describe('route expiry email', () => {
  const originalAppUrl = process.env.APP_URL;
  afterEach(() => {
    process.env.APP_URL = originalAppUrl;
  });

  it('uses the documented subject format', () => {
    expect(routeEmailSubject(route())).toBe('Route Validity Alert - #042');
  });

  it('escapes route fields in the HTML body', () => {
    const html = routeEmailHtml(route({ agent: '<script>alert(1)</script>' }));
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('links to the route when APP_URL is set, ignoring trailing slashes', () => {
    process.env.APP_URL = 'https://kfg.network/';
    expect(routeEmailText(route())).toContain('https://kfg.network/logistics/routes/042');
  });

  it('omits the link and empty lines when APP_URL is unset', () => {
    delete process.env.APP_URL;
    expect(routeEmailText(route({ agent: null, shipping_line: null }))).toBe(
      'Route 042\nHaifa → New York\nValidity 2026-12-31',
    );
  });
});
