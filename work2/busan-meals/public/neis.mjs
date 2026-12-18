const endpoint = 'https://open.neis.go.kr/hub/mealServiceDietInfo';

export function validDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value);
}

function lines(value) {
  return String(value ?? '').split(/<br\s*\/?\s*>|\r?\n/gi).map(line => line.trim()).filter(Boolean);
}

export async function fetchMeals(date, { signal, key } = {}) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    Type: 'json',
    pIndex: '1',
    pSize: '5',
    ATPT_OFCDC_SC_CODE: 'C10',
    SD_SCHUL_CODE: '7150107',
    MLSV_YMD: date.replaceAll('-', ''),
  });
  if (key) url.searchParams.set('KEY', key);
  const timeout = AbortSignal.timeout(10000);
  const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!response.ok) throw new Error(`NEIS HTTP ${response.status}`);
  const data = await response.json();
  if (data.RESULT?.CODE === 'INFO-200') return [];
  const rows = data.mealServiceDietInfo?.find(section => Array.isArray(section.row))?.row;
  if (!rows) throw new Error(`NEIS ${data.RESULT?.CODE ?? 'unexpected response'}`);

  return rows.sort((a, b) => Number(a.MMEAL_SC_CODE) - Number(b.MMEAL_SC_CODE)).map(row => ({
    name: row.MMEAL_SC_NM,
    dishes: lines(row.DDISH_NM),
    calories: row.CAL_INFO?.replace(/kcal/i, 'kcal') || '',
    nutrition: lines(row.NTR_INFO),
    origin: lines(row.ORPLC_INFO),
  }));
}
