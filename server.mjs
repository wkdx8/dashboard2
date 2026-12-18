import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { handleMealRequest } from './work2/busan-meals/server.mjs';

const port = Number(process.env.PORT || 4180);
const pages = new Map([
  ['/', ['portfolio/index.html', 'text/html; charset=utf-8']],
  ['/tuition', ['portfolio/tuition.html', 'text/html; charset=utf-8']],
  ['/meals', ['portfolio/meals.html', 'text/html; charset=utf-8']],
  ['/portfolio.css', ['portfolio/portfolio.css', 'text/css; charset=utf-8']],
  ['/tuition.js', ['portfolio/tuition.js', 'text/javascript; charset=utf-8']],
  ['/tuition-data.json', ['portfolio/tuition-data.json', 'application/json; charset=utf-8']],
  ['/meals.js', ['work2/busan-meals/public/app.js', 'text/javascript; charset=utf-8']],
  ['/materials/report.pdf', ['work1/2025년과 2026년 대학교 등록금 시각화 보고서.pdf', 'application/pdf']],
  ['/materials/comparison.docx', ['work1/2025년과 2026년 대학교 등록금 비교.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']],
  ['/materials/motion.mp4', ['work1/2025-2026 대학교 등록금 모션그래픽.mp4', 'video/mp4']],
  ['/materials/2025.xlsx', ['work1/2025.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']],
  ['/materials/2026.xlsx', ['work1/2026.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']],
]);

function sendText(response, status, message, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  response.end(message);
}

const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/api/meals') return handleMealRequest(request, response);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return sendText(response, 405, 'GET 및 HEAD 요청만 지원합니다.', { Allow: 'GET, HEAD' });
    }

    const route = pathname === '/' ? pathname : pathname.replace(/\/$/, '');
    const page = pages.get(route);
    if (!page) return sendText(response, 404, '페이지를 찾을 수 없습니다.');

    const [path, contentType] = page;
    const content = await readFile(new URL(path, import.meta.url));
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    console.error('포트폴리오 요청 실패', error.message);
    sendText(response, 500, '요청을 처리하지 못했습니다.');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`교육 데이터 포트폴리오 · http://127.0.0.1:${server.address().port}`);
});
