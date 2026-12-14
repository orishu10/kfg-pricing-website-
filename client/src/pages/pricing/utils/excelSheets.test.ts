import { describe, expect, it, vi } from 'vitest';
import { EMPTY_PRICING, type PricingForm } from './consts';
import { derivePricing } from './helpers';

vi.mock('../../../api', () => ({ getFxRates: vi.fn() }));

interface ExcelSheetCase {
  sheet: string;
  inputs: Partial<PricingForm>;
  expected: Partial<PricingForm>;
}

const EXCEL_SHEETS: ExcelSheetCase[] = [
  {
    sheet: "B'gan - Chopped Basil (KFP) 20x2.5oz (70gr) 11.MAR.26",
    inputs: {
      currency_pair: 'ILS > USD', ex_rate: '3', supplier_price_unit: '4.40', unit_weight: '0.07',
      units_in_case: '20', cases_in_fcl: '6600', fob: '1000', cif: '7500', dap: '500', ddp: '700',
      us_tariff_pct: '10', kfg_commission_pct: '10', sap_price_unit: '1.84',
    },
    expected: {
      supplier_price_case: '88.00', supplier_price_fcl: '580800.00', supplier_price_1kg: '62.86',
      price_unit_usd: '1.47', price_case_usd: '29.33', price_fcl_usd: '193600.00',
      sub_total_1: '203300.00', us_tariff: '19360.00', sub_total_2: '222660.00',
      kfg_commission: '20330.00', total: '242990.00',
      cost_unit: '1.69', cost_case: '33.74', cost_1kg: '24.10',
      price_unit: '1.84', price_case: '36.82', price_1kg: '26.30',
      sap_price_case: '36.80', sap_price_1kg: '26.29',
    },
  },
  {
    sheet: "B'gan - Chopped Ginger (KFP) 20x2.5oz (70gr) 08.DEC.26",
    inputs: {
      currency_pair: 'ILS > USD', ex_rate: '3.25', supplier_price_unit: '4.40', unit_weight: '0.07',
      units_in_case: '20', cases_in_fcl: '6600', fob: '1000', cif: '8300', dap: '750', ddp: '1250',
      us_tariff_pct: '12.5', kfg_commission_pct: '10', sap_price_unit: '1.74',
    },
    expected: {
      supplier_price_case: '88.00', supplier_price_fcl: '580800.00', supplier_price_1kg: '62.86',
      price_unit_usd: '1.35', price_case_usd: '27.08', price_fcl_usd: '178707.69',
      sub_total_1: '190007.69', us_tariff: '22338.46', sub_total_2: '212346.15',
      kfg_commission: '19000.77', total: '231346.92',
      cost_unit: '1.61', cost_case: '32.17', cost_1kg: '22.98',
      price_unit: '1.75', price_case: '35.05', price_1kg: '25.04',
      sap_price_case: '34.80', sap_price_1kg: '24.86',
    },
  },
  {
    sheet: "B'gan - Soup Consomme (YR) 10x1lb (454gr) 09.DEC.26",
    inputs: {
      currency_pair: 'ILS > USD', ex_rate: '3.25', supplier_price_unit: '4.40', unit_weight: '0.454',
      units_in_case: '10', cases_in_fcl: '2016', fob: '1000', cif: '4000', dap: '750', ddp: '1250',
      us_tariff_pct: '12.5', kfg_commission_pct: '10', sap_price_unit: '2.04',
    },
    expected: {
      supplier_price_case: '44.00', supplier_price_fcl: '88704.00', supplier_price_1kg: '9.69',
      price_unit_usd: '1.35', price_case_usd: '13.54', price_fcl_usd: '27293.54',
      sub_total_1: '34293.54', us_tariff: '3411.69', sub_total_2: '37705.23',
      kfg_commission: '3429.35', total: '41134.58',
      cost_unit: '1.87', cost_case: '18.70', cost_1kg: '4.12',
      price_unit: '2.04', price_case: '20.40', price_1kg: '4.49',
      sap_price_case: '20.40', sap_price_1kg: '4.49',
    },
  },
  {
    sheet: '24.6 - Corn Balls (Extruded Corn) 36x0.5oz (15gr) 16.NOV.26',
    inputs: {
      currency_pair: 'ILS > USD', ex_rate: '3', supplier_price_unit: '0.79', unit_weight: '0.015',
      units_in_case: '36', cases_in_fcl: '2900', fob: '1000', cif: '4000',
      kfg_commission_pct: '10', sap_price_unit: '0.3417',
    },
    expected: {
      supplier_price_case: '28.44', supplier_price_fcl: '82476.00', supplier_price_1kg: '52.67',
      price_unit_usd: '0.26', price_case_usd: '9.48', price_fcl_usd: '27492.00',
      sub_total_1: '32492.00', sub_total_2: '32492.00', kfg_commission: '3249.20', total: '35741.20',
      cost_unit: '0.31', cost_case: '11.20', cost_1kg: '20.75',
      price_unit: '0.34', price_case: '12.32', price_1kg: '22.82',
      sap_price_case: '12.30', sap_price_1kg: '22.78',
    },
  },
  {
    sheet: "B'tam - Breadcrumbs Gold BULK (YR) 9.08kg 30.NOV.26 (shekels, logistics converted at 3)",
    inputs: {
      currency_pair: 'ILS > ILS', supplier_price_unit: '43.13', unit_weight: '9.08',
      units_in_case: '1', cases_in_fcl: '1840', fob: '3000', cif: '6000',
      kfg_commission_pct: '15', sap_price_unit: '59',
    },
    expected: {
      supplier_price_case: '43.13', supplier_price_fcl: '79359.20', supplier_price_1kg: '4.75',
      sub_total_1: '88359.20', kfg_commission: '13253.88', total: '101613.08',
      cost_unit: '48.02', cost_case: '48.02', cost_1kg: '5.29',
      price_unit: '55.22', price_case: '55.22', price_1kg: '6.08',
      sap_price_case: '59.00', sap_price_1kg: '6.50',
    },
  },
  {
    sheet: 'MEULE - Dark 41% Chocolate (YR) 12x3x100gr 16.AUG.26',
    inputs: {
      currency_pair: 'EUR > EUR', supplier_price_unit: '1.38', unit_weight: '0.3',
      units_in_case: '12', cases_in_fcl: '5520', fob: '3600', cif: '2400',
      supervision_cost_rate: '1.26', supervision_fees_rate: '0.15', kfg_commission_pct: '20', sap_price_unit: '2.05',
    },
    expected: {
      supplier_price_case: '16.56', supplier_price_fcl: '91411.20', supplier_price_1kg: '4.60',
      supervision_cost: '6955.20', supervision_fees: '828.00',
      sub_total_1: '105194.40', import_factor: '5.70', kfg_commission: '21038.88', total: '126233.28',
      cost_unit: '1.59', cost_case: '19.06', cost_1kg: '5.29',
      price_unit: '1.91', price_case: '22.87', sap_price_case: '24.60',
    },
  },
  {
    sheet: 'MEULE - Dark 48% Chocolate (KFP) 12x3x100gr 16.NOV.26',
    inputs: {
      currency_pair: 'EUR > EUR', supplier_price_unit: '1.75', unit_weight: '0.3',
      units_in_case: '12', cases_in_fcl: '5520', fob: '4000', cif: '3000',
      supervision_cost_rate: '1.26', supervision_fees_rate: '0.15', kfg_commission_pct: '15',
    },
    expected: {
      supplier_price_case: '21.00', supplier_price_fcl: '115920.00', supplier_price_1kg: '5.83',
      supervision_cost: '6955.20', supervision_fees: '828.00',
      sub_total_1: '130703.20', import_factor: '5.36', kfg_commission: '19605.48', total: '150308.68',
      cost_unit: '1.97', cost_case: '23.68', cost_1kg: '6.58',
      price_unit: '2.27', price_case: '27.23',
    },
  },
  {
    sheet: 'SHUFERSAL - Dark 41% Chocolate (YR) 24x4x100gr 02.DEC.26',
    inputs: {
      currency_pair: 'EUR > EUR', supplier_price_unit: '1.82', unit_weight: '0.4',
      units_in_case: '24', cases_in_fcl: '2070', fob: '3695', cif: '4509.60', dap: '1000', ddp: '1000',
      supervision_cost_rate: '3.36', supervision_fees_rate: '0.384', kfg_commission_pct: '10',
    },
    expected: {
      supplier_price_case: '43.68', supplier_price_fcl: '90417.60', supplier_price_1kg: '4.55',
      supervision_cost: '6955.20', supervision_fees: '794.88',
      sub_total_1: '108372.28', kfg_commission: '10837.23', total: '119209.51',
      cost_unit: '2.18', cost_case: '52.35', cost_1kg: '5.45',
      price_unit: '2.40', price_case: '57.59',
    },
  },
];

describe('derivePricing matches the KFG Excel pricing sheets', () => {
  it.each(EXCEL_SHEETS)('$sheet', ({ inputs, expected }) => {
    expect(derivePricing({ ...EMPTY_PRICING, ...inputs })).toMatchObject(expected);
  });
});
