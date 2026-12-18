const type = document.querySelector('#school-type');
const region = document.querySelector('#school-region');
const search = document.querySelector('#school-search');
const sort = document.querySelector('#school-sort');
const table = document.querySelector('#tuition-rows');
const status = document.querySelector('#school-count');
const korean = new Intl.Collator('ko-KR');
const won = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const signedWon = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const manWon = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('ko-KR', { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' });
let schools = [];

const comparators = {
  name: (a, b) => korean.compare(a.name, b.name),
  after: (a, b) => b.after - a.after || korean.compare(a.name, b.name),
  change: (a, b) => (b.after - b.before) - (a.after - a.before) || korean.compare(a.name, b.name),
};

function appendOptions(select, values) {
  const options = [...new Set(values)].sort(korean.compare).filter(value =>
    ![...select.options].some(option => option.value === value),
  );
  select.append(...options.map(value => new Option(value, value)));
}

function render() {
  const query = search.value.toLocaleLowerCase('ko-KR').replace(/\s+/g, '');
  const results = schools.filter(school =>
    (!type.value || school.type === type.value) &&
    (!region.value || school.region === region.value) &&
    school.name.toLocaleLowerCase('ko-KR').replace(/\s+/g, '').includes(query),
  ).sort(comparators[sort.value]);

  const count = results.length;
  const before = results.reduce((sum, school) => sum + school.before, 0) / count;
  const after = results.reduce((sum, school) => sum + school.after, 0) / count;
  document.querySelector('#before-average').textContent = count ? `${manWon.format(before / 10000)}만 원` : '–';
  document.querySelector('#after-average').textContent = count ? `${manWon.format(after / 10000)}만 원` : '–';
  document.querySelector('#average-change').textContent = count ? percent.format((after - before) / before) : '–';
  status.textContent = count ? `학교·캠퍼스 ${count}곳` : '조건에 맞는 학교·캠퍼스가 없습니다.';
  table.parentElement.parentElement.scrollTop = 0;

  const records = document.createDocumentFragment();
  for (const school of results) {
    const row = document.createElement('tr');
    const values = [
      school.name, school.region, school.owner, won.format(school.before), won.format(school.after),
      signedWon.format(school.after - school.before),
    ];
    for (const value of values) row.insertCell().textContent = value;
    records.append(row);
  }
  table.replaceChildren(records);
}

try {
  const response = await fetch('/tuition-data.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  schools = await response.json();
  appendOptions(type, schools.map(school => school.type));
  appendOptions(region, schools.map(school => school.region));
  for (const select of [type, region, sort]) select.addEventListener('change', render);
  search.addEventListener('input', render);
  render();
} catch {
  status.textContent = '등록금 데이터를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.';
}
