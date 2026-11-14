import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_PRICING, type PricingForm } from './consts';
import {
  bulkTargetRows, byLabel, byRouteNumber, currencyPair, currencyPairSides, derivePricing,
  exRateUnit, fetchFxRate, historyValue, isSameCurrencyPair, splitHistoryChanges,
} from './helpers';
import type { Pricing, Route } from '../../../api';

const getFxRates = vi.hoisted(() => vi.fn());

vi.mock('../../../api', () => ({ getFxRates }));

const form: PricingForm = {
  ...EMPTY_PRICING,
  supplier_price_unit: '36.50',
  units_in_case: '10',
  cases_in_fcl: '100',
  currency_pair: 'ILS > USD',
  ex_rate: '3.65',
};

describe('currencyPair', () => {
  it('reads supplier currency first, customer currency second', () => {
    expect(currencyPair('EUR', 'USD')).toBe('EUR > USD');
    expect(currencyPairSides('EUR > USD')).toEqual(['EUR', 'USD']);
  });

  it('falls back to shekels for a supplier with no currency set', () => {
    expect(currencyPair(null, 'USD')).toBe('ILS > USD');
  });

  it('has no pair until a customer is picked', () => {
    expect(currencyPair('USD', '')).toBe('');
  });

  it('spots a same-currency pair', () => {
    expect(isSameCurrencyPair('EUR > EUR')).toBe(true);
    expect(isSameCurrencyPair('ILS > USD')).toBe(false);
    expect(isSameCurrencyPair('')).toBe(false);
  });

  it('labels the rate with its direction', () => {
    expect(exRateUnit('ILS > USD')).toBe('₪/$');
    expect(exRateUnit('')).toBe('');
  });
});

describe('fetchFxRate', () => {
  beforeEach(() => getFxRates.mockReset().mockResolvedValue({ USD: 3.65, EUR: 4 }));

  it('quotes supplier currency per one unit of customer currency', async () => {
    await expect(fetchFxRate('ILS > USD')).resolves.toBe(3.65);
  });

  it('inverts the shekel rate when the supplier bills in dollars', async () => {
    await expect(fetchFxRate('USD > ILS')).resolves.toBeCloseTo(1 / 3.65, 10);
  });

  it('crosses two foreign currencies through the shekel', async () => {
    await expect(fetchFxRate('USD > EUR')).resolves.toBeCloseTo(4 / 3.65, 10);
  });

  it('needs no conversion when both sides match', async () => {
    await expect(fetchFxRate('EUR > EUR')).resolves.toBe(1);
    expect(getFxRates).not.toHaveBeenCalled();
  });
});

describe('derivePricing currency conversion', () => {
  it('keeps the supplier case price in the supplier currency', () => {
    expect(derivePricing(form).supplier_price_case).toBe('365.00');
  });

  it('converts the supplier price into the customer currency by the ex rate', () => {
    const derived = derivePricing(form);
    expect(derived.price_unit_usd).toBe('10.00');
    expect(derived.price_case_usd).toBe('100.00');
    expect(derived.price_fcl_usd).toBe('10000.00');
  });

  it('adds the converted supplier price to the route incoterms, never the raw one', () => {
    const derived = derivePricing({ ...form, fob: '500' });
    expect(derived.sub_total_1).toBe('10500.00');
  });

  it('leaves the converted fields empty and converts at 1 when both sides match', () => {
    const derived = derivePricing({ ...form, currency_pair: 'USD > USD', ex_rate: '' });
    expect(derived.price_unit_usd).toBe('');
    expect(derived.price_case_usd).toBe('');
    expect(derived.price_fcl_usd).toBe('36500.00');
  });
});

describe('dropdown ordering', () => {
  it('sorts routes by their numeric id', () => {
    const routes = ['10', '9', '002', '1'].map((id) => ({ id }) as Route);
    expect([...routes].sort(byRouteNumber).map((route) => route.id)).toEqual(['1', '002', '9', '10']);
  });

  it('sorts items alphabetically, ignoring case', () => {
    const items = [{ label: 'banana' }, { label: 'Apple' }, { label: 'cherry' }];
    expect([...items].sort(byLabel).map((item) => item.label)).toEqual(['Apple', 'banana', 'cherry']);
  });
});

describe('bulkTargetRows', () => {
  const rows = [
    { id: '1', us_tariff_applies: true },
    { id: '2', us_tariff_applies: false },
  ] as Pricing[];

  it('limits a US tariff bulk update to customers with US tariff', () => {
    expect(bulkTargetRows('us_tariff_pct', rows).map((row) => row.id)).toEqual(['1']);
  });

  it('keeps every row for other bulk fields', () => {
    expect(bulkTargetRows('ex_rate', rows)).toHaveLength(2);
  });
});

describe('pricing history', () => {
  it('formats values by field type', () => {
    expect(historyValue('ex_rate', '3.6500')).toBe('3.6500');
    expect(historyValue('supplier_price_unit', '1234.5')).toBe('1,234.50');
    expect(historyValue('status', 'Draft')).toBe('Draft');
    expect(historyValue('brand', null)).toBe('—');
  });

  it('separates edited fields from recalculated ones', () => {
    const { edited, recalculated } = splitHistoryChanges({
      id: 1,
      changed_by: 'dana',
      changed_at: '2026-11-14T10:00:00Z',
      changes: {
        ex_rate: { from: '3.6', to: '3.7' },
        total: { from: '100', to: '98' },
      },
    });
    expect(edited.map((change) => change.label)).toEqual(['Ex Rate']);
    expect(recalculated.map((change) => change.label)).toEqual(['Total']);
  });
});
