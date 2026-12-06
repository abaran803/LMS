/**
 * Generates the Bruno collection in `bruno/` from the same OpenAPI document Swagger UI serves
 * (`DocsService` over every module's `<module>.docs.js`), so the two can't drift. Run it after
 * any API change: `npm run docs:bruno` (CLAUDE.md §8.7). Never edit the generated files by hand.
 *
 * - One folder per tag, one request per operation, in the order the docs declare them.
 * - Request bodies are the JSON examples from the docs; query params use their defaults (params
 *   without a default are added disabled); path params use their schema examples.
 * - Bearer routes inherit the collection auth (`{{accessToken}}`); the collection's
 *   post-response script stores `accessToken` / `refreshToken` from any response that returns
 *   `data.tokens`, and body fields named like those variables send them.
 * - Each request's Docs tab lists its auth, params, body fields and every response (from the
 *   docs' success and error examples).
 *
 * The generator owns everything in `bruno/` except `environments/` (only `Local.bru` is
 * written there, so personal environments survive) and `.env` (git-ignored secrets).
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { API_DOCS_INFO, DOCS_CONTENT_TYPES } from '#common/constants/index.js';
import config from '#config/index.js';
import { documentedApiModules, documentedRootModules } from '#modules/index.js';
import DocsService from '#modules/docs/docs.service.js';

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../bruno');
/** Kept when the collection is regenerated. */
const PRESERVED_ENTRIES = new Set(['environments', '.env']);
/** Fixed, not read from `PORT`, so the output doesn't depend on a developer's `.env`. */
const LOCAL_BASE_URL = 'http://localhost:3000';
/** Runtime variables the collection script sets; body fields with these names send them. */
const TOKEN_VARS = Object.freeze(['accessToken', 'refreshToken']);

const COLLECTION_SCRIPT = `// Generated: keeps the latest tokens from register, login and refresh.
const tokens = res.getBody()?.data?.tokens;
if (tokens?.accessToken) {
  bru.setVar('accessToken', tokens.accessToken);
  bru.setVar('refreshToken', tokens.refreshToken);
}`;

// ---------------------------------------------------------------------------------------------
// .bru helpers
// ---------------------------------------------------------------------------------------------

const indent = (text) =>
  text
    .split('\n')
    .map((line) => (line ? `  ${line}` : ''))
    .join('\n');

/** A block of raw text (body, script, docs). */
const textBlock = (name, text) => `${name} {\n${indent(text)}\n}`;

/** A block of `key: value` lines; `disabled` entries are prefixed with `~`. */
const dictBlock = (name, entries) =>
  `${name} {\n${entries
    .map(({ key, value, disabled }) => `  ${disabled ? '~' : ''}${key}: ${value}`)
    .join('\n')}\n}`;

const fileName = (name) => name.replace(/[\\/:*?"<>|]/g, '-').trim();

// ---------------------------------------------------------------------------------------------
// OpenAPI → markdown docs
// ---------------------------------------------------------------------------------------------

/** @param {object} doc @param {object} schema */
function resolve(doc, schema) {
  const ref = schema?.$ref;
  if (!ref) return schema ?? {};
  return (
    ref
      .replace('#/', '')
      .split('/')
      .reduce((node, key) => node?.[key], doc) ?? {}
  );
}

const code = (value) => `\`${String(value).replace(/`/g, "'")}\``;
const cell = (text) =>
  String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\n+/g, ' ');

/** The joi-like rules of a schema, as one table cell. */
function schemaRules(schema) {
  const rules = [];
  if (schema.format) rules.push(`format ${schema.format}`);
  if (schema.enum) rules.push(`one of ${schema.enum.map(code).join(', ')}`);
  if (schema.minLength !== undefined) rules.push(`min length ${schema.minLength}`);
  if (schema.maxLength !== undefined) rules.push(`max length ${schema.maxLength}`);
  if (schema.minimum !== undefined) rules.push(`min ${schema.minimum}`);
  if (schema.maximum !== undefined) rules.push(`max ${schema.maximum}`);
  if (schema.pattern) rules.push(`pattern ${code(schema.pattern)}`);
  if (schema.default !== undefined) rules.push(`default ${code(schema.default)}`);
  if (schema.nullable) rules.push('nullable');
  return rules.join('; ');
}

function paramsTable(title, params) {
  if (!params.length) return [];
  return [
    `### ${title}`,
    '',
    '| Name | Type | Required | Rules | Description |',
    '| --- | --- | --- | --- | --- |',
    ...params.map(
      (p) =>
        `| ${p.name} | ${p.schema.type ?? ''} | ${p.required ? 'yes' : 'no'} | ${cell(schemaRules(p.schema))} | ${cell(p.description)} |`,
    ),
    '',
  ];
}

function bodyTable(doc, body) {
  const schema = resolve(doc, body?.content?.[DOCS_CONTENT_TYPES.JSON]?.schema);
  if (!schema.properties) return [];
  const required = new Set(schema.required ?? []);
  const lines = ['### Body (JSON)', ''];
  if (body.description) lines.push(body.description, '');
  if (schema.minProperties) lines.push(`Send at least ${schema.minProperties} field(s).`, '');
  lines.push(
    '| Field | Type | Required | Rules | Description |',
    '| --- | --- | --- | --- | --- |',
  );
  for (const [name, raw] of Object.entries(schema.properties)) {
    const field = resolve(doc, raw);
    lines.push(
      `| ${name} | ${field.type ?? ''} | ${required.has(name) ? 'yes' : 'no'} | ${cell(schemaRules(field))} | ${cell(field.description)} |`,
    );
  }
  return [...lines, ''];
}

function responsesSection(op) {
  const lines = ['### Responses', ''];
  for (const [status, response] of Object.entries(op.responses)) {
    lines.push(`- **${status}**: ${response.description}`);
    const content = response.content?.[DOCS_CONTENT_TYPES.JSON];
    if (content?.example?.message) lines.push(`  - message: ${code(content.example.message)}`);
    for (const example of Object.values(content?.examples ?? {})) {
      const { error } = example.value;
      lines.push(`  - ${code(error.code)} ${code(error.message)}: ${example.summary}`);
    }
  }
  return lines;
}

function operationDocs(doc, method, apiPath, op) {
  const params = op.parameters ?? [];
  return [
    `# ${op.summary}`,
    '',
    `${code(`${method.toUpperCase()} ${apiPath}`)}. Auth: ${
      op.security.length ? 'Bearer access token (collection auth)' : 'none'
    }.`,
    '',
    ...(op.description ? [op.description, ''] : []),
    ...paramsTable(
      'Path params',
      params.filter((p) => p.in === 'path'),
    ),
    ...paramsTable(
      'Query params',
      params.filter((p) => p.in === 'query'),
    ),
    ...bodyTable(doc, op.requestBody),
    ...responsesSection(op),
  ].join('\n');
}

// ---------------------------------------------------------------------------------------------
// OpenAPI → .bru files
// ---------------------------------------------------------------------------------------------

/** The JSON body example, with token fields pointing at the collection's runtime variables. */
function bodyExample(op) {
  const example = op.requestBody?.content?.[DOCS_CONTENT_TYPES.JSON]?.example;
  if (example === undefined) return undefined;
  const body = structuredClone(example);
  for (const name of TOKEN_VARS) {
    if (body && typeof body === 'object' && name in body) body[name] = `{{${name}}}`;
  }
  return JSON.stringify(body, null, 2);
}

function requestFile(doc, { method, apiPath, op, seq }) {
  const params = op.parameters ?? [];
  const pathParams = params
    .filter((p) => p.in === 'path')
    .map((p) => ({ key: p.name, value: p.schema.example ?? '' }));
  const queryParams = params
    .filter((p) => p.in === 'query')
    .map((p) => {
      const value = p.schema.default ?? p.schema.example ?? '';
      return { key: p.name, value, disabled: !p.required && p.schema.default === undefined };
    });

  const query = queryParams
    .filter((p) => !p.disabled)
    .map((p) => `${p.key}=${p.value}`)
    .join('&');
  const url = `{{baseUrl}}${apiPath.replace(/\{(\w+)\}/g, ':$1')}${query ? `?${query}` : ''}`;
  const body = bodyExample(op);

  const blocks = [
    dictBlock('meta', [
      { key: 'name', value: op.summary },
      { key: 'type', value: 'http' },
      { key: 'seq', value: seq },
    ]),
    dictBlock(method, [
      { key: 'url', value: url },
      { key: 'body', value: body === undefined ? 'none' : 'json' },
      { key: 'auth', value: op.security.length ? 'inherit' : 'none' },
    ]),
  ];
  if (queryParams.length) blocks.push(dictBlock('params:query', queryParams));
  if (pathParams.length) blocks.push(dictBlock('params:path', pathParams));
  if (body !== undefined) blocks.push(textBlock('body:json', body));
  blocks.push(textBlock('docs', operationDocs(doc, method, apiPath, op)));
  return `${blocks.join('\n\n')}\n`;
}

/** @returns {Map<string, string>} relative file path → content */
function buildCollection(doc) {
  const files = new Map();

  files.set(
    'bruno.json',
    `${JSON.stringify(
      {
        version: '1',
        name: API_DOCS_INFO.TITLE,
        type: 'collection',
        ignore: ['node_modules', '.git'],
      },
      null,
      2,
    )}\n`,
  );

  files.set(
    'collection.bru',
    `${[
      dictBlock('auth', [{ key: 'mode', value: 'bearer' }]),
      dictBlock('auth:bearer', [{ key: 'token', value: '{{accessToken}}' }]),
      textBlock('script:post-response', COLLECTION_SCRIPT),
      textBlock(
        'docs',
        [
          `# ${doc.info.title} ${doc.info.version}`,
          '',
          '> Generated from the OpenAPI docs by `npm run docs:bruno`. Do not edit by hand.',
          '',
          'Select the **Local** environment, then run **Auth / Register** or **Auth / Log in**:',
          'the tokens are stored as runtime variables and sent by every Bearer request.',
          '',
          doc.info.description,
        ].join('\n'),
      ),
    ].join('\n\n')}\n`,
  );

  files.set(
    'environments/Local.bru',
    `${dictBlock('vars', [{ key: 'baseUrl', value: LOCAL_BASE_URL }])}\n`,
  );

  const byTag = new Map(doc.tags.map((tag) => [tag.name, []]));
  for (const [apiPath, pathItem] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(pathItem)) {
      byTag.get(op.tags[0]).push({ method, apiPath, op });
    }
  }

  doc.tags.forEach((tag, tagIndex) => {
    const folder = fileName(tag.name);
    files.set(
      `${folder}/folder.bru`,
      `${[
        dictBlock('meta', [
          { key: 'name', value: tag.name },
          { key: 'seq', value: tagIndex + 1 },
        ]),
        ...(tag.description ? [textBlock('docs', tag.description)] : []),
      ].join('\n\n')}\n`,
    );

    byTag.get(tag.name).forEach((entry, index) => {
      const file = `${folder}/${fileName(entry.op.summary)}.bru`;
      if (files.has(file)) {
        throw new TypeError(
          `generate-bruno: two "${tag.name}" routes share the summary "${entry.op.summary}"`,
        );
      }
      files.set(file, requestFile(doc, { ...entry, seq: index + 1 }));
    });
  });

  return files;
}

async function main() {
  const doc = new DocsService({
    rootModules: documentedRootModules,
    apiModules: documentedApiModules,
    apiPrefix: config.app.apiPrefix,
  }).getDocument();
  const files = buildCollection(doc);

  await mkdir(OUT_DIR, { recursive: true });
  for (const entry of await readdir(OUT_DIR)) {
    if (!PRESERVED_ENTRIES.has(entry)) await rm(path.join(OUT_DIR, entry), { recursive: true });
  }
  for (const [file, content] of files) {
    const target = path.join(OUT_DIR, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }

  const requests = [...files.keys()].filter(
    (f) => f.includes('/') && !f.startsWith('environments/') && !f.endsWith('/folder.bru'),
  );
  process.stdout.write(
    `Bruno collection written to bruno/ (${requests.length} requests, ${doc.tags.length} folders)\n`,
  );
}

main().catch((err) => {
  process.stderr.write(`${err.stack ?? err}\n`);
  process.exitCode = 1;
});
