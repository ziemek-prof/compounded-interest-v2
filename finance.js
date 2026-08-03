const LIMITS = Object.freeze({
  principal: { min: 0, max: 100_000 },
  annualRate: { min: 0, max: 20 },
  years: { min: 1, max: 50 },
  monthlyContribution: { min: 0, max: 100_000 },
});

function assertFiniteNumber(value, field) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${field} must be a finite number.`);
  }
}

export function validateInputs({ principal, annualRate, years, monthlyContribution = 0 }) {
  const values = { principal, annualRate, years, monthlyContribution };

  for (const [field, value] of Object.entries(values)) {
    assertFiniteNumber(value, field);
    const { min, max } = LIMITS[field];
    if (value < min || value > max) {
      throw new RangeError(`${field} must be between ${min} and ${max}.`);
    }
  }

  if (!Number.isInteger(years)) {
    throw new RangeError('years must be a whole number.');
  }

  return true;
}

export function compoundInterest(principal, annualRate, years) {
  validateInputs({ principal, annualRate, years, monthlyContribution: 0 });
  return principal * (1 + annualRate / 100) ** years;
}

export function futureValueWithMonthlyContributions(
  principal,
  annualRate,
  years,
  monthlyContribution = 0,
) {
  validateInputs({ principal, annualRate, years, monthlyContribution });

  const months = years * 12;
  const monthlyRate = annualRate / 100 / 12;

  if (monthlyRate === 0) {
    return principal + monthlyContribution * months;
  }

  return (
    principal * (1 + monthlyRate) ** months +
    monthlyContribution * (((1 + monthlyRate) ** months - 1) / monthlyRate)
  );
}

export function simpleInterest(principal, annualRate, years) {
  validateInputs({ principal, annualRate, years, monthlyContribution: 0 });
  return principal * (1 + (annualRate / 100) * years);
}

export function createGrowthSchedule({
  principal,
  annualRate,
  years,
  monthlyContribution = 0,
}) {
  validateInputs({ principal, annualRate, years, monthlyContribution });

  const monthlyRate = annualRate / 100 / 12;
  let compoundBalance = principal;
  let simpleBalance = principal;
  let contributedPrincipal = principal;
  const schedule = [
    {
      year: 0,
      compound: principal,
      simple: principal,
      contributions: principal,
      difference: 0,
    },
  ];

  for (let month = 1; month <= years * 12; month += 1) {
    compoundBalance *= 1 + monthlyRate;
    simpleBalance += contributedPrincipal * monthlyRate;

    compoundBalance += monthlyContribution;
    simpleBalance += monthlyContribution;
    contributedPrincipal += monthlyContribution;

    if (month % 12 === 0) {
      schedule.push({
        year: month / 12,
        compound: compoundBalance,
        simple: simpleBalance,
        contributions: contributedPrincipal,
        difference: compoundBalance - simpleBalance,
      });
    }
  }

  return schedule;
}

export function calculateInvestment(inputs) {
  const schedule = createGrowthSchedule(inputs);
  const final = schedule.at(-1);

  return {
    futureValue: final.compound,
    totalContributions: final.contributions,
    totalInterest: final.compound - final.contributions,
    simpleValue: final.simple,
    compoundAdvantage: final.difference,
    schedule,
  };
}

export function yearsToDouble(annualRate) {
  assertFiniteNumber(annualRate, 'annualRate');
  if (annualRate <= 0 || annualRate > LIMITS.annualRate.max) {
    throw new RangeError('annualRate must be greater than 0 and at most 20.');
  }
  return Math.log(2) / Math.log(1 + annualRate / 100);
}

export { LIMITS };
