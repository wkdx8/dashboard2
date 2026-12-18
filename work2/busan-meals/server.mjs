import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchMeals, validDate } from './public/neis.mjs';

const port = Number(process.env.PORT || 4173);
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/neis.mjs', ['neis.mjs', 'text/javascript']],
]);

function send(response, status, type, body) {
  response.writeHead(status, {
    'Content-Type': `${type}; charset=utf-8`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
}

function json(response, status, payload) {
  send(response, status, 'application/json', JSON.stringify(payload));
}

export async function handleMealRequest(request, response) {
  try {
    if (request.method !== 'GET') return json(response, 405, { error: 'GET 요청만 지원합니다.' });
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/api/meals') {
      const date = url.searchParams.get('date');
      if (!validDate(date)) return json(response, 400, { error: '올바른 날짜를 입력해 주세요.' });
      try {
        return json(response, 200, { meals: await fetchMeals(date, { key: process.env.NEIS_API_KEY }) });
      } catch (error) {
        console.error('급식 조회 실패', error.message);
        return json(response, 502, { error: '나이스에 연결하지 못했습니다. 잠시 후 다시 조회해 주세요.' });
      }
    }

    const file = files.get(url.pathname);
    if (!file) return json(response, 404, { error: '페이지를 찾을 수 없습니다.' });
    const [name, type] = file;
    const content = await readFile(new URL(`./public/${name}`, import.meta.url));
    return send(response, 200, type, content);
  } catch {
    return json(response, 500, { error: '요청을 처리하지 못했습니다.' });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer(handleMealRequest);
  server.listen(port, '127.0.0.1', () => console.log(`부산중앙고 급식 조회 · http://127.0.0.1:${server.address().port}`));
}
