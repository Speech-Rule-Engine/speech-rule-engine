import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const pinFile = new URL('../mathmaps/ueb/mathcat.json', import.meta.url);
const mapFile = new URL('../mathmaps/ueb/characters/UEB.json', import.meta.url);
const pin = JSON.parse(readFileSync(pinFile, 'utf8'));
const [command = '--check', release, ...extra] = process.argv.slice(2);
const updating = command === '--update' && /^\d+\.\d+\.\d+$/.test(release);
if (extra.length || (!updating && !(command === '--check' && !release))) {
  throw new Error(
    'Usage: pnpm mathcat:ueb [--check | --update <stable version>]'
  );
}

const version = updating ? release : pin.version;
const checksum = updating ? releaseChecksum(version) : pin.checksum;
const archive = download(
  `https://static.crates.io/crates/mathcat/mathcat-${version}.crate`
);
if (sha256(archive) !== checksum) {
  throw new Error(`Checksum mismatch for MathCAT ${version}.`);
}

function load(name) {
  const file = `mathcat-${version}/Rules/${name}.yaml`;
  const yaml = execFileSync('tar', ['-xOzf', '-', file], {
    input: archive,
    encoding: 'utf8'
  });
  return parse(yaml);
}

const short = expand(load('Braille/UEB/unicode'));
const full = expand(load('Braille/UEB/unicode-full'));
const rules = new Map([...full, ...short]);
const characters = Object.fromEntries(
  [...rules.keys()]
    .sort((a, b) => a.codePointAt(0) - b.codePointAt(0))
    .map((char) => {
      const value = render(char);
      const base = char.normalize('NFKC');
      // A typeform alone carries no glyph. Use the Unicode base glyph when
      // MathCAT supplies only its typeform.
      const glyph =
        /^[BI𝔹STD]+$/u.test(value) && rules.has(base) && base !== char
          ? value + render(base)
          : value;
      return [char, glyph];
    })
);
const map = json([{ locale: 'ueb' }, { modality: 'braille' }, characters]);
const structure = sha256(
  json([
    load('Braille/UEB/UEB_Rules'),
    load('Braille/UEB/definitions'),
    load('prefs').Braille.UEB
  ])
);
const metadata = json({ version, checksum, structure });

if (updating) {
  if (structure !== pin.structure) {
    console.log(
      'Review changes to MathCAT UEB rules, definitions or preferences for SRE’s TypeScript implementation.'
    );
  }
  writeFileSync(mapFile, map);
  writeFileSync(pinFile, metadata);
} else if (
  readFileSync(mapFile, 'utf8') !== map ||
  readFileSync(pinFile, 'utf8') !== metadata
) {
  throw new Error(
    `The generated UEB data differs. Run pnpm mathcat:ueb --update ${version}.`
  );
}
console.log(`MathCAT ${version}: ${rules.size} UEB character mappings.`);

function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function download(url) {
  return execFileSync(
    'curl',
    ['--fail', '--silent', '--show-error', '--location', url],
    {
      maxBuffer: 32 * 1024 * 1024
    }
  );
}

function releaseChecksum(wanted) {
  const releases = download('https://index.crates.io/ma/th/mathcat')
    .toString()
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const found = releases.find(({ vers, yanked }) => vers === wanted && !yanked);
  if (!found) {
    throw new Error(`MathCAT ${wanted} is not a published stable crate.`);
  }
  return found.cksum;
}

function expand(entries) {
  const result = new Map();
  for (const entry of entries) {
    const [[key, actions] = []] = Object.entries(entry);
    if (Object.keys(entry).length !== 1 || !Array.isArray(actions) || !key) {
      throw new Error(`Unsupported MathCAT Unicode entry: ${json(entry)}`);
    }
    const chars = [...key];
    if (chars.length === 3 && chars[1] === '-') {
      const start = chars[0].codePointAt(0);
      const end = chars[2].codePointAt(0);
      for (let code = start; code <= end; code++) {
        result.set(String.fromCodePoint(code), actions);
      }
    } else if (chars.length === 1 || !key.includes('-')) {
      for (const char of chars) {
        result.set(char, actions);
      }
    } else {
      throw new Error(`Unsupported MathCAT character range: ${key}`);
    }
  }
  return result;
}

function render(char, visited = new Set(), actions = rules.get(char)) {
  if (!actions) {
    if (/^[\u2800-\u28ff]$/u.test(char)) {
      return char;
    }
    throw new Error(`Missing MathCAT spelling target: ${char}`);
  }
  return actions
    .map((action) => {
      const [[type, value] = []] = Object.entries(action);
      if (Object.keys(action).length !== 1) {
        throw new Error(
          `Invalid MathCAT replacement for ${char}: ${json(action)}`
        );
      }
      if (['t', 'tc', 'ct'].includes(type) && typeof value === 'string') {
        return value;
      }
      if (type === 'test') {
        // SRE supplies contextual rules itself. Keep the default glyph, with
        // MathCAT's default of rendering bold typeforms.
        const fallback = Array.isArray(value) ? value.at(-1).else : value.else;
        const branch = value.if === 'not($IgnoreBold)' ? value.then : fallback;
        if (branch) {
          return render(char, visited, branch);
        }
      }
      if (type === 'spell') {
        const match = /^translate\('\.', '([^']*)', '([^']*)'\)$/.exec(value);
        if (match) {
          const index = [...match[1]].indexOf(char);
          const target = [...match[2]][index];
          if (target && target !== char && !visited.has(target)) {
            return render(target, new Set([...visited, char]));
          }
        }
      }
      throw new Error(
        `Unsupported MathCAT replacement for ${char}: ${json(action)}`
      );
    })
    .join('');
}
