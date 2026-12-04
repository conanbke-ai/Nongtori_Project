import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { RevenueForecast, type RevenueForecastRecord } from '../app/components/RevenueForecast';
import { pestTargets } from '../app/features/pests/domain/catalog';
import { PestOverviewCard, activePestSummary } from '../app/features/pests/presentation/PestOverviewCard';

const targets = pestTargets.map((target) => ({ code: target.code, openCount: target.code === 'MITE' ? 1 : target.code === 'POWDERY_MILDEW' ? 2 : 0 }));

test('operating overview exposes every pest and disease rather than only the active mite target', () => {
  const html = renderToStaticMarkup(<PestOverviewCard targets={targets} total={3} language="ko" state="ready" onSelect={() => {}} />);
  for (const target of pestTargets) assert.ok(html.includes(target.labels.ko), `${target.code} must remain visible`);
  assert.ok(html.includes('해충') && html.includes('병해·곰팡이'));
  assert.ok(html.includes('전체 기록 보기'));
  assert.ok(!html.includes('<details'), 'types must be visible without opening a collapsed list');
  assert.ok(!html.includes('응애 확인 목록') && !html.includes('응애 예찰 · 사용 중'));
  assert.equal(activePestSummary(targets, 'ko'), '응애 · 흰가루병');
  assert.equal(activePestSummary([{ code: 'APHID', openCount: 2 }], 'ko'), '진딧물');
});

test('missing farm data never appears as a clean field result', () => {
  const html = renderToStaticMarkup(<PestOverviewCard targets={targets} total={0} language="ko" state="unlinked" onSelect={() => {}} />);
  assert.ok(html.includes('농장 연결 후'));
  assert.ok(html.includes('—'));
  assert.ok(!html.includes('정상'));
  assert.equal((html.match(/disabled=""/g) ?? []).length, pestTargets.length + 1);
});

test('operating overview labels follow the selected worker language', () => {
  for (const language of ['vi', 'th', 'zh-CN'] as const) {
    const html = renderToStaticMarkup(<PestOverviewCard targets={targets} total={3} language={language} state="ready" onSelect={() => {}} />);
    for (const target of pestTargets) assert.ok(html.includes(target.labels[language]));
  }
});


const revenueGross = 131_000;
const revenueScenario: RevenueForecastRecord = {
  id: 'synthetic-price-forecast',
  harvest_run_id: 'synthetic-harvest',
  item_id: 'synthetic-strawberry',
  completed_at: '2026-02-09T00:00:00Z',
  harvested_count: 1100,
  total_weight_g: 16250,
  grade_breakdown_json: JSON.stringify([
    { grade: 'HI', count: 600, weight_g: 12500, predicted_price_per_kg: 10000 },
    { grade: 'JM', count: 500, weight_g: 3750, predicted_price_per_kg: 1600 },
  ]),
  estimated_gross_won: revenueGross,
  estimated_cost_won: 0,
  estimated_net_won: revenueGross,
  revenue_p10_won: 103750,
  revenue_p90_won: 158250,
  price_basis_date: '2026-02-10',
  price_model_name: 'synthetic-price-model',
  price_model_version: 'fixture-v1',
  status: 'PRICE_ONLY',
  generated_at: '2026-02-09T01:00:00Z',
};

const formattedWon = (value: number) => new Intl.NumberFormat('ko-KR').format(value) + '\uc6d0';
const strongWon = (value: number) => '<strong>' + formattedWon(value) + '</strong>';

test('PRICE_ONLY displays gross and grade prices without implying known costs or net revenue', () => {
  const html = renderToStaticMarkup(<RevenueForecast itemName="Fixture" forecasts={[revenueScenario]} jobs={[]} />);
  assert.equal(html.split(strongWon(revenueGross)).length - 1, 1);
  assert.equal(html.split('<strong>\u2014</strong>').length - 1, 2);
  assert.ok(!html.includes(strongWon(0)));
  for (const bound of [103750, 158250]) assert.ok(!html.includes(formattedWon(bound)));
  assert.ok(html.includes('\ube44\uc6a9 \uc124\uc815 \ud544\uc694'));
  for (const grade of ['HI', 'JM']) assert.ok(html.includes('<strong>' + grade + '</strong>'));
  for (const price of [10000,1600]) assert.ok(html.includes(formattedWon(price) + '/kg'));
  assert.ok(html.includes("\uc608\uce21 \ub300\uc0c1\uc77c 2026-02-10"));
  assert.ok(!html.includes("\uac00\uaca9 \uae30\uc900 2026-02-10"));
});

test('COMPLETED with explicitly zero costs still displays zero costs, net revenue, and net interval', () => {
  const html = renderToStaticMarkup(<RevenueForecast itemName="Fixture" forecasts={[{ ...revenueScenario, status: 'COMPLETED' }]} jobs={[]} />);
  assert.equal(html.split(strongWon(revenueGross)).length - 1, 2);
  assert.ok(html.includes(strongWon(0)));
  for (const bound of [103750, 158250]) assert.ok(html.includes(formattedWon(bound)));
});

test('COMPLETED with configured costs continues to display the adjusted net revenue and interval', () => {
  const adjusted = { ...revenueScenario, status: 'COMPLETED', estimated_cost_won: 6000,
    estimated_net_won: 125000, revenue_p10_won: 97750, revenue_p90_won: 152250 };
  const html = renderToStaticMarkup(<RevenueForecast itemName="Fixture" forecasts={[adjusted]} jobs={[]} />);
  for (const value of [revenueGross, 6000, 125000]) assert.ok(html.includes(strongWon(value)));
  for (const bound of [97750, 152250]) assert.ok(html.includes(formattedWon(bound)));
});

test('invalid forecast target date withholds the revenue forecast', () => {
  for (const invalid of ['2026-02-30', '2026-13-01', '2026-2-10', '', null]) {
    const forecast = { ...revenueScenario, price_basis_date: invalid as unknown as string };
    const html = renderToStaticMarkup(<RevenueForecast itemName="Fixture" forecasts={[forecast]} jobs={[]} />);
    assert.ok(html.includes("role=\"status\""));
    assert.ok(!html.includes(strongWon(revenueGross)));
    assert.ok(!html.includes('revenue-forecast-result'));
  }
  const forecast = { ...revenueScenario, price_basis_date: '2028-02-29', status: 'COMPLETED' };
  const leapDay = renderToStaticMarkup(<RevenueForecast itemName="Fixture" forecasts={[forecast]} jobs={[]} />);
  assert.ok(leapDay.includes("2028-02-29") && leapDay.includes(strongWon(revenueGross)));
  assert.ok(leapDay.includes(strongWon(0)));
});
