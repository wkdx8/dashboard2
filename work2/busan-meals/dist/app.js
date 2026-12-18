import { fetchMeals, validDate } from './neis.mjs';

const get = id => document.getElementById(id);
const dateInput = get('date');
const week = get('week');
const status = get('status');
const cards = get('meals');
const allergens = get('allergens');
const zone = 'Asia/Seoul';
const todayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
const dayFormat = new Intl.DateTimeFormat('ko-KR', { weekday: 'long', timeZone: 'UTC' });
const fullFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full', timeZone: 'UTC' });
const weekdays = ['월', '화', '수', '목', '금', '토', '일'];

let selected = '';
let currentRequest;

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function today() {
  return todayFormat.format(new Date());
}

function shift(date, days) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() + days);
  const year = value.getUTCFullYear();
  return year >= 1 && year <= 9999 ? value.toISOString().slice(0, 10) : '';
}

function drawWeek(date) {
  const oldFocus = week.contains(document.activeElement);
  const mondayOffset = (new Date(date).getUTCDay() + 6) % 7;
  const currentDay = today();
  const buttons = weekdays.map((label, index) => {
    const day = shift(date, index - mondayOffset);
    const button = element('button', 'day');
    button.type = 'button';
    button.disabled = !day;
    button.dataset.date = day;
    button.setAttribute('aria-pressed', String(day === date));
    if (day) button.setAttribute('aria-label', fullFormat.format(new Date(day)));
    if (day === currentDay) button.setAttribute('aria-current', 'date');
    if (index >= 5) button.classList.add('weekend');
    button.append(element('span', 'day-name', label), element('strong', '', day ? String(Number(day.slice(-2))) : '–'));
    return button;
  });
  week.replaceChildren(...buttons);
  if (oldFocus) buttons[mondayOffset].focus();
  get('previous').disabled = !shift(date, -7);
  get('next').disabled = !shift(date, 7);
}

function list(tag, values) {
  const container = element(tag);
  container.append(...values.map(value => element('li', '', value)));
  return container;
}

function mealCard(meal) {
  const article = element('article', 'meal-card');
  const heading = element('div', 'meal-heading');
  heading.append(element('h3', '', meal.name || '급식'));
  if (meal.calories) heading.append(element('span', 'calories', meal.calories));
  article.append(heading);
  if (meal.dishes.length) {
    const dishes = list('ul', meal.dishes);
    dishes.className = 'dishes';
    article.append(dishes);
  } else {
    article.append(element('p', 'no-dishes', '등록된 메뉴가 없습니다.'));
  }
  for (const [label, values] of [['영양정보', meal.nutrition], ['원산지', meal.origin]]) {
    if (!values.length) continue;
    const detail = element('details', 'meal-detail');
    detail.append(element('summary', '', label), list('ul', values));
    article.append(detail);
  }
  return article;
}

async function selectDate(date) {
  currentRequest?.abort();
  const request = new AbortController();
  currentRequest = request;
  selected = date;
  const url = new URL(window.location.href);
  url.searchParams.set('date', date);
  history.replaceState(null, '', url);
  dateInput.value = date;
  drawWeek(date);
  const parsed = new Date(date);
  get('hero-date').textContent = `${parsed.getUTCMonth() + 1}.${String(parsed.getUTCDate()).padStart(2, '0')}`;
  get('hero-day').textContent = dayFormat.format(parsed);
  get('result-date').textContent = fullFormat.format(parsed);
  cards.replaceChildren();
  allergens.hidden = true;
  status.hidden = false;
  status.classList.remove('sr-only');
  status.textContent = '급식 정보를 불러오는 중입니다…';
  cards.setAttribute('aria-busy', 'true');

  try {
    const meals = await fetchMeals(date, { signal: request.signal });
    if (currentRequest !== request) return;
    if (!meals.length) {
      status.textContent = '선택한 날짜에 등록된 급식 정보가 없습니다.';
      return;
    }
    cards.replaceChildren(...meals.map(mealCard));
    allergens.hidden = false;
    status.textContent = `${meals.length}개의 식단을 불러왔습니다.`;
    status.classList.add('sr-only');
  } catch {
    if (currentRequest !== request) return;
    status.textContent = '나이스 급식 정보를 불러오지 못했습니다. 잠시 후 다시 조회해 주세요.';
    const retry = element('button', 'retry', '다시 조회');
    retry.addEventListener('click', () => selectDate(date));
    status.append(retry);
  } finally {
    if (currentRequest === request) cards.removeAttribute('aria-busy');
  }
}

function search(date) {
  if (validDate(date)) selectDate(date);
}

get('date-form').addEventListener('submit', event => {
  event.preventDefault();
  search(dateInput.value);
});
get('today').addEventListener('click', () => search(today()));
get('previous').addEventListener('click', () => search(shift(selected, -7)));
get('next').addEventListener('click', () => search(shift(selected, 7)));
week.addEventListener('click', event => search(event.target.closest('button')?.dataset.date));
get('allergen-list').append(...[
  '난류', '우유', '메밀', '땅콩', '대두', '밀', '고등어', '게', '새우', '돼지고기',
  '복숭아', '토마토', '아황산류', '호두', '닭고기', '쇠고기', '오징어', '조개류(굴·전복·홍합 포함)', '잣',
].map(name => element('li', '', name)));
const linkedDate = new URLSearchParams(window.location.search).get('date');
search(validDate(linkedDate) ? linkedDate : today());
