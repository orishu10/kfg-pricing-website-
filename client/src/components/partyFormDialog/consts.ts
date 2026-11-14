import type { PartyPricingFlag } from '../../api';

export interface PartyPricingFlagConfig {
  key: PartyPricingFlag;
  label: string;
}

export const CURRENCY_OPTIONS = ['ILS', 'USD', 'EUR'];
export const YES = 'Yes';
export const NO = 'No';
export const FLAG_OPTIONS = [YES, NO];

export const CUSTOMER_PRICING_FLAG: PartyPricingFlagConfig = { key: 'us_tariff_applies', label: 'US Tariff' };
export const SUPPLIER_PRICING_FLAG: PartyPricingFlagConfig = { key: 'requires_supervision', label: 'Supervision' };
