/**
 * Smoke test for the "HTTP version" of SRE: loads the locally built
 * lib/sre.js in a real browser (via Playwright) and runs SRE.toSpeech()
 * against it, the way browser_local.html does in the manual publish
 * checklist.
 *
 * `playwright` is a peer dependency, not a regular one: most contributors
 * don't need a browser-automation install just to work on SRE. If it isn't
 * installed, this whole suite is skipped (not failed) -- run
 * `pnpm add -D playwright && npx playwright install chromium` once to
 * enable it, then `pnpm smoke:browser`.
 *
 * Precondition: the repo must already be built (`pnpm buildAll`), since
 * this serves the real lib/sre.js and lib/mathmaps/ over a local static
 * server.
 */

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';
import * as fs from 'node:fs';
import * as http from 'node:http';

const require = createRequire(import.meta.url);

let playwrightAvailable = true;
try {
  require.resolve('playwright');
} catch {
  playwrightAvailable = false;
}

if (!playwrightAvailable) {
  console.warn(
    '[smoke:browser] Skipping: playwright is not installed. Run ' +
      '`pnpm add -D playwright && npx playwright install chromium` to ' +
      'enable this test.'
  );
}

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const fixtureHtmlPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures',
  'browser.html'
);

/** Maps a served file's extension to a Content-Type header value. */
function contentTypeFor(filePath: string): string {
  switch (path.extname(filePath)) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
      return 'application/javascript';
    case '.json':
      return 'application/json';
    default:
      return 'application/octet-stream';
  }
}

/** Serves the fixture HTML and the repo's lib/ directory on an ephemeral port. */
function startServer(): Promise<{ server: http.Server; port: number }> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = req.url || '/';
      const filePath =
        url === '/' || url === '/browser.html'
          ? fixtureHtmlPath
          : url.startsWith('/lib/')
            ? path.join(repoRoot, url)
            : null;
      if (!filePath) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.statusCode = 404;
          res.end('Not found');
          return;
        }
        res.setHeader('Content-Type', contentTypeFor(filePath));
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'self'; script-src 'self'; connect-src 'self'"
        );
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({ server, port });
    });
  });
}

const describeOrSkip = playwrightAvailable ? describe : describe.skip;

describeOrSkip('browser smoke test (Playwright)', () => {
  let browser: any;
  let server: http.Server;
  let port: number;

  beforeAll(async () => {
    if (!fs.existsSync(path.join(repoRoot, 'lib', 'sre.js'))) {
      throw new Error(
        'lib/sre.js is missing. Run `pnpm buildAll` in the repo root ' +
          'before running the browser smoke test.'
      );
    }
    const playwrightSpecifier = 'playwright';
    const { chromium } = await import(playwrightSpecifier);
    browser = await chromium.launch();
    const started = await startServer();
    server = started.server;
    port = started.port;
  }, 60000);

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test('SRE produces speech and UEB braille under a strict browser policy', async () => {
    const page = await browser.newPage();
    try {
      await page.goto(`http://127.0.0.1:${port}/`);
      const results = await page.evaluate(async () => {
        const sre = (window as any).SRE;
        const mathspeakOptions = {
          locale: 'en',
          modality: 'speech',
          domain: 'mathspeak',
          style: 'default'
        };
        const fraction = '<math><mfrac><mi>x</mi><mi>y</mi></mfrac></math>';
        await sre.setupEngine(mathspeakOptions);
        const mathspeak = sre.toSpeech(fraction);
        await sre.setupEngine({ ...mathspeakOptions, domain: 'clearspeak' });
        const clearspeak = sre.toSpeech(fraction);
        const enriched = sre.toEnriched(
          '<math><maction actiontype="toggle" selection="2"><mi>x</mi><mn>7</mn></maction></math>'
        );
        const result = await sre.worker.speech(enriched.toString(), {
          ...mathspeakOptions,
          braille: 'ueb'
        });
        return { mathspeak, clearspeak, result };
      });
      expect(results.mathspeak).toMatch(/fraction/i);
      expect(results.clearspeak).toMatch(/over/i);
      expect(results.result.label).toBe('7');
      expect(results.result.braillelabel).toBe('⠼⠛');
    } finally {
      await page.close();
    }
  }, 30000);
});
