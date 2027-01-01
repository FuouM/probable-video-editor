// pve as a dependency: the page then lies in node_modules/pve/app/ and the projects lie in the repository that installed it.
import { normalizePath, type Plugin } from 'vite';
import path from 'node:path';
import { PROJECTS, PVE, REPO } from 'pve/core/projects';

const GLOB = '../../projects/';

/** Points the project globs of the page (app/src/project.ts, app/site/player.ts, a player in site/) at the projects of the repository. */
export function repoProjects(): Plugin {
  return {
    name: 'pve-repo-projects',
    enforce: 'pre',
    transform(code, id) {
      if (PVE === REPO || !code.includes(GLOB) || !/\.ts(?:\?|$)/.test(id)) return;
      const from = path.dirname(id.replace(/\?.*$/, ''));
      return { code: code.replaceAll(GLOB, `${normalizePath(path.relative(from, PROJECTS))}/`), map: null };
    },
  };
}

/** Vite bundles no dependency that only a file in node_modules imports, and the page imports these. */
export const DEPS = PVE === REPO ? {} : {
  include: [
    'three', 'opentype.js', 'codemirror', '@codemirror/commands', '@codemirror/lang-markdown', '@codemirror/state', '@codemirror/view',
    'marked', 'mediabunny', '@mediabunny/aac-encoder', '@dimforge/rapier3d-deterministic-compat',
  ],
};
