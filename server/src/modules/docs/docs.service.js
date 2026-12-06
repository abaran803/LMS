import { API_DOCS_INFO, OPENAPI_VERSION } from '#common/constants/index.js';
import { COMMON_COMPONENTS } from '#common/docs/openapi.components.js';

import { DOCS_DESCRIPTION } from './docs.constants.js';

const HTTP_METHODS = Object.freeze(['get', 'post', 'put', 'patch', 'delete']);

/**
 * @typedef {object} ModuleDocs What every documented module exposes as `module.docs`
 *   (its `<module>.docs.js` default export).
 * @property {{ name: string, description?: string }} tag Groups the module's routes in the UI.
 * @property {Record<string, Record<string, object>>} paths OpenAPI path items, keyed by the path
 *   relative to the module's mount path (`/`, `/me`, `/{id}`), built with `operation()`.
 * @property {Record<string, object>} [schemas] Added to `components.schemas`.
 */

/**
 * @typedef {{ path: string, docs?: ModuleDocs }} DocumentedModule
 */

/**
 * Joins mount prefix, module path and route path: `('/api/v1', '/users', '/{id}')` →
 * `/api/v1/users/{id}`, `('', '/health', '/')` → `/health`.
 * @param {...string} parts
 */
function joinPath(...parts) {
  const joined = parts
    .filter((part) => part && part !== '/')
    .join('')
    .replace(/\/{2,}/g, '/');
  return joined || '/';
}

/**
 * Builds the OpenAPI document once, from the `docs` of every registered module, and fails fast
 * (a `TypeError` at startup) when a module has no docs or two modules collide. That way a module
 * can't be added without documenting it.
 */
export default class DocsService {
  #document;

  /**
   * @param {object} deps
   * @param {readonly DocumentedModule[]} deps.rootModules Mounted at `/`.
   * @param {readonly DocumentedModule[]} deps.apiModules Mounted under `apiPrefix`.
   * @param {string} deps.apiPrefix
   */
  constructor({ rootModules, apiModules, apiPrefix }) {
    this.#document = Object.freeze(
      this.#build([
        ['', rootModules],
        [apiPrefix, apiModules],
      ]),
    );
  }

  /** The OpenAPI 3.0 document. */
  getDocument() {
    return this.#document;
  }

  /** @param {Array<[string, readonly DocumentedModule[]]>} mounts */
  #build(mounts) {
    const tags = [];
    const paths = {};
    const schemas = { ...COMMON_COMPONENTS.schemas };

    for (const [prefix, modules] of mounts) {
      for (const module of modules) {
        const { docs } = module;
        if (!docs?.tag?.name || !docs.paths) {
          throw new TypeError(
            `DocsService: the module mounted at "${module.path}" has no docs. Add ` +
              '<module>.docs.js and set `this.docs` in the module (see CLAUDE.md §8.7).',
          );
        }
        tags.push(docs.tag);

        for (const [name, schema] of Object.entries(docs.schemas ?? {})) {
          if (name in schemas) throw new TypeError(`DocsService: duplicate schema "${name}"`);
          schemas[name] = schema;
        }

        for (const [subPath, pathItem] of Object.entries(docs.paths)) {
          const fullPath = joinPath(prefix, module.path, subPath);
          if (fullPath in paths) throw new TypeError(`DocsService: duplicate path "${fullPath}"`);
          paths[fullPath] = this.#tagOperations(fullPath, pathItem, docs.tag.name);
        }
      }
    }

    return {
      openapi: OPENAPI_VERSION,
      info: {
        title: API_DOCS_INFO.TITLE,
        version: API_DOCS_INFO.VERSION,
        description: DOCS_DESCRIPTION,
      },
      // Relative: "Try it out" calls the server that serves the docs.
      servers: [{ url: '/', description: 'This server' }],
      tags,
      paths,
      components: { ...COMMON_COMPONENTS, schemas },
    };
  }

  /**
   * Adds the module's tag to each operation and checks the operation is complete.
   * @param {string} fullPath
   * @param {Record<string, object>} pathItem
   * @param {string} tag
   */
  #tagOperations(fullPath, pathItem, tag) {
    const tagged = {};
    for (const [method, op] of Object.entries(pathItem)) {
      if (!HTTP_METHODS.includes(method)) {
        throw new TypeError(`DocsService: unknown method "${method}" on "${fullPath}"`);
      }
      if (!op?.summary || !op.responses || Object.keys(op.responses).length === 0) {
        throw new TypeError(
          `DocsService: ${method.toUpperCase()} ${fullPath} needs a summary and responses ` +
            '(build it with operation())',
        );
      }
      tagged[method] = { tags: [tag], ...op };
    }
    return tagged;
  }
}
