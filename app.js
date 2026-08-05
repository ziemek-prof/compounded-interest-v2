import {
  calculateInvestment,
  compoundInterest,
  futureValueWithMonthlyContributions,
  simpleInterest,
  yearsToDouble,
} from './finance.js';

// Resolve Chart library safely across Vite bundler and raw GitHub Pages environment
let ChartJS = typeof window !== 'undefined' ? window.Chart : null;
let chart = null;

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const preciseCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

const presets = {
  emergency: { principal: 2500, annualRate: 4.5, years: 5, monthlyContribution: 100 },
  college: { principal: 5000, annualRate: 6, years: 18, monthlyContribution: 250 },
  retirement: { principal: 15000, annualRate: 7, years: 35, monthlyContribution: 500 },
};

const $ = (selector) => document.querySelector(selector);
const elements = {
  form: $('#investment-form'), principal: $('#principal'), annualRate: $('#annual-rate'),
  years: $('#years'), monthlyContribution: $('#monthly-contribution'),
  principalOutput: $('#principal-output'), rateOutput: $('#rate-output'),
  yearsOutput: $('#years-output'), resultYears: $('#result-years'),
  futureValue: $('#future-value'), totalContributions: $('#total-contributions'),
  totalInterest: $('#total-interest'), growthBadge: $('#growth-badge'),
  explanation: $('#explanation'), comparisonToggle: $('#comparison-toggle'),
  comparisonSummary: $('#comparison-summary'), comparisonYears: $('#comparison-years'),
  compoundAdvantage: $('#compound-advantage'), formError: $('#form-error'),
  challengeGrid: $('#challenge-grid'),
};

async function initChart() {
  const chartCanvas = $('#growth-chart');
  if (!chartCanvas) return;

  if (!ChartJS) {
    try {
      const chartModule = await import('chart.js/auto');
      ChartJS = chartModule.default || chartModule.Chart || window.Chart;
    } catch (err) {
      console.warn('Chart.js dynamic resolution:', err);
    }
  }

  if (ChartJS && !chart) {
    chart = new ChartJS(chartCanvas, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${currency.format(context.raw)}` } },
        },
        scales: {
          x: { grid: { display: false }, title: { display: true, text: 'Year' } },
          y: {
            beginAtZero: true, border: { display: false },
            ticks: { callback: (value) => value >= 1000 ? `$${Math.round(value / 1000)}k` : `$${value}` },
          },
        },
      },
    });
    render();
  }
}

function readInputs() {
  return {
    principal: Number(elements.principal.value),
    annualRate: Number(elements.annualRate.value),
    years: Number(elements.years.value),
    monthlyContribution: Number(elements.monthlyContribution.value || 0),
  };
}

function createExplanation(inputs, result) {
  const depositText = inputs.monthlyContribution > 0
    ? ` and adding ${currency.format(inputs.monthlyContribution)} each month` : '';
  if (inputs.annualRate === 0) {
    return `With no interest${depositText}, your ending balance is entirely money you contributed.`;
  }
  const share = result.futureValue === 0 ? 0 : result.totalInterest / result.futureValue;
  return `By starting with ${currency.format(inputs.principal)}${depositText}, your money earns interest at ${inputs.annualRate}% per year. Over ${inputs.years} ${inputs.years === 1 ? 'year' : 'years'}, compounding generates ${currency.format(result.totalInterest)}—about ${Math.max(0, share * 100).toFixed(1)}% of your ending balance.`;
}

function updateChart(schedule, compare) {
  if (!chart) return;
  const compound = {
    label: 'Compound interest', data: schedule.map((point) => point.compound),
    borderColor: '#4f46e5', backgroundColor: 'rgba(79, 70, 229, 0.08)',
    fill: true, tension: 0.35, pointRadius: schedule.length > 25 ? 0 : 2, pointHoverRadius: 5,
  };
  const simple = {
    label: 'Simple interest', data: schedule.map((point) => point.simple),
    borderColor: '#94a3b8', borderDash: [6, 5], backgroundColor: 'transparent',
    tension: 0.2, pointRadius: 0,
  };
  chart.data.labels = schedule.map((point) => point.year);
  chart.data.datasets = compare ? [compound, simple] : [compound];
  chart.options.plugins.legend.display = compare;
  chart.update();
}

function render() {
  try {
    const inputs = readInputs();
    const result = calculateInvestment(inputs);
    const yearLabel = `${inputs.years} ${inputs.years === 1 ? 'year' : 'years'}`;
    elements.principalOutput.value = currency.format(inputs.principal);
    elements.rateOutput.value = `${inputs.annualRate.toFixed(1)}%`;
    elements.yearsOutput.value = yearLabel;
    elements.resultYears.textContent = yearLabel;
    elements.futureValue.textContent = currency.format(result.futureValue);
    elements.totalContributions.textContent = currency.format(result.totalContributions);
    elements.totalInterest.textContent = currency.format(result.totalInterest);
    elements.growthBadge.textContent = `↑ ${currency.format(result.totalInterest)} earned in interest`;
    elements.explanation.textContent = createExplanation(inputs, result);
    elements.comparisonYears.textContent = yearLabel;
    elements.compoundAdvantage.textContent = currency.format(result.compoundAdvantage);
    elements.comparisonSummary.hidden = !elements.comparisonToggle.checked;
    elements.formError.hidden = true;
    updateChart(result.schedule, elements.comparisonToggle.checked);
  } catch (error) {
    elements.formError.textContent = error.message;
    elements.formError.hidden = false;
  }
}

function applyPreset(name) {
  Object.entries(presets[name]).forEach(([field, value]) => { elements[field].value = value; });
  document.querySelectorAll('.preset').forEach((button) => {
    button.classList.toggle('active', button.dataset.preset === name);
  });
  render();
}

const choose = (values) => values[Math.floor(Math.random() * values.length)];

function generateChallenges() {
  if (!elements.challengeGrid) return;
  const p1 = choose([500, 1000, 2000, 5000]);
  const r1 = choose([3, 5, 6, 8]);
  const y1 = choose([5, 10, 15, 20]);
  const r2 = choose([4, 5, 7, 8]);
  const monthly = choose([25, 50, 100, 200]);
  const y3 = choose([5, 10, 15]);
  const p4 = choose([1000, 2500, 5000]);
  const r4 = choose([4, 6, 8]);
  const y4 = choose([10, 20, 30]);
  const compound = compoundInterest(p4, r4, y4);
  const simple = simpleInterest(p4, r4, y4);
  const rateBoost = compoundInterest(1000, 7, 10);
  const timeBoost = compoundInterest(1000, 5, 15);
  const challenges = [
    [`How much will ${currency.format(p1)} become after ${y1} years at ${r1}%?`, `${preciseCurrency.format(compoundInterest(p1, r1, y1))} with annual compounding.`],
    [`About how long will money take to double at ${r2}% per year?`, `${yearsToDouble(r2).toFixed(1)} years. The Rule of 72 estimate is ${Math.round(72 / r2)} years.`],
    [`Starting from $0, what will ${currency.format(monthly)} a month grow to in ${y3} years at 6%?`, `${preciseCurrency.format(futureValueWithMonthlyContributions(0, 6, y3, monthly))}. Consistent deposits matter.`],
    [`On ${currency.format(p4)} at ${r4}% for ${y4} years, how much more does compounding earn than simple interest?`, `${preciseCurrency.format(compound - simple)} more (${preciseCurrency.format(compound)} vs. ${preciseCurrency.format(simple)}).`],
    ['Which grows $1,000 more: 7% for 10 years, or 5% for 15 years?', `${timeBoost > rateBoost ? 'More time wins' : 'The higher rate wins'} here: ${preciseCurrency.format(Math.max(rateBoost, timeBoost))} vs. ${preciseCurrency.format(Math.min(rateBoost, timeBoost))}.`],
  ];

  elements.challengeGrid.innerHTML = '';
  challenges.forEach(([question, answerText], index) => {
    const article = document.createElement('article');
    article.className = 'challenge-card';
    const number = document.createElement('span');
    number.className = 'challenge-number';
    number.textContent = `QUESTION ${String(index + 1).padStart(2, '0')}`;
    const heading = document.createElement('h3');
    heading.textContent = question;
    const answer = document.createElement('p');
    answer.className = 'answer';
    answer.id = `answer-${index}`;
    answer.textContent = answerText;
    answer.hidden = true;
    const button = document.createElement('button');
    button.className = 'reveal-button';
    button.type = 'button';
    button.textContent = 'Reveal answer';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', answer.id);
    button.addEventListener('click', () => {
      const show = answer.hidden;
      answer.hidden = !show;
      button.textContent = show ? 'Hide answer' : 'Reveal answer';
      button.setAttribute('aria-expanded', String(show));
    });
    article.append(number, heading, answer, button);
    elements.challengeGrid.appendChild(article);
  });
}

if (elements.form) elements.form.addEventListener('input', render);
if (elements.comparisonToggle) elements.comparisonToggle.addEventListener('change', render);
document.querySelectorAll('.preset').forEach((button) => {
  button.addEventListener('click', () => applyPreset(button.dataset.preset));
});
const newChallengesBtn = $('#new-challenges');
if (newChallengesBtn) newChallengesBtn.addEventListener('click', generateChallenges);

generateChallenges();
render();
initChart();
