import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@hey-api/openapi-ts';
import config from './config.json' with { type: 'json' };

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryDirectory = path.resolve(sourceDirectory, '..');
const outputDirectory = path.resolve(sourceDirectory, config.output_folder);
const localSpecification = path.resolve(sourceDirectory, config.local_specification_path);
const input = fs.existsSync(localSpecification) ? localSpecification : config.specification_url;
const imports = /(from\s+|import\s+)(['"])(\.{1,2}\/[^'"]+)\2/g;
const addJavaScriptExtensions = (directory) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) { addJavaScriptExtensions(filePath); continue; }
    if (!entry.name.endsWith('.ts')) continue;
    const source = fs.readFileSync(filePath, 'utf8');
    fs.writeFileSync(filePath, source.replace(imports, (match, prefix, quote, specifier) => {
      if (/\.(?:js|ts|mjs|cjs)$/.test(specifier)) return match;
      const resolved = path.resolve(path.dirname(filePath), specifier);
      const target = fs.existsSync(resolved + '.ts') ? specifier + '.js' : fs.existsSync(path.join(resolved, 'index.ts')) ? specifier + '/index.js' : specifier;
      return prefix + quote + target + quote;
    }));
  }
};
await createClient({ input, output: { path: outputDirectory, clean: true, format: false, lint: false }, plugins: ['@hey-api/client-fetch'] });
addJavaScriptExtensions(outputDirectory);
fs.copyFileSync(path.join(repositoryDirectory, 'templates', 'core.ts'), path.join(outputDirectory, 'core.ts'));
fs.copyFileSync(path.join(repositoryDirectory, 'templates', 'index.ts'), path.join(outputDirectory, 'index.ts'));
