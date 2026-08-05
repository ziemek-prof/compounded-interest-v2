import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  calculateInvestment,
  compoundInterest,
  createGrowthSchedule,
  futureValueWithMonthlyContributions,
  simpleInterest,
  yearsToDouble,
} from './finance.js';

describe('Compound Interest Financial Functions', () => {
  test('compoundInterest calculates accurate annual compounding', () => {
    const result = compoundInterest(1000, 5, 10);
    // 1000 * (1.05)^10 = 1628.8946...
    assert.ok(Math.abs(result - 1628.89) < 0.01);
  });

  test('futureValueWithMonthlyContributions calculates correct balance', () => {
    const result = futureValueWithMonthlyContributions(2500, 4.5, 5, 100);
    assert.ok(result > 2500 + 5 * 12 * 100);
  });

  test('simpleInterest calculates baseline interest correctly', () => {
    const result = simpleInterest(1000, 5, 10);
    // 1000 * (1 + 0.05 * 10) = 1500
    assert.equal(result, 1500);
  });

  test('calculateInvestment generates schedule and metrics', () => {
    const investment = calculateInvestment({
      principal: 1000,
      annualRate: 5,
      years: 5,
      monthlyContribution: 50,
    });
    assert.ok(investment.futureValue > 0);
    assert.equal(investment.schedule.length, 6); // year 0 to 5
  });

  test('yearsToDouble calculates Rule of 72 rule accurately', () => {
    const years = yearsToDouble(7.2);
    // ~ 10 years
    assert.ok(Math.abs(years - 9.96) < 0.1);
  });
});
