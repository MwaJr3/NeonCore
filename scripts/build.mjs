import { cpSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(projectRoot, 'dist');
const files = ['index.html', 'styles.css', 'app.js', 'validation.js', 'manus-routes.json'];

mkdirSync(outputDirectory, { recursive: true });

for (const file of files) {
  const source = path.join(projectRoot, file);
  if (!existsSync(source)) {
    throw new Error(`Cannot create static output: required file is missing (${file}).`);
  }
  copyFileSync(source, path.join(outputDirectory, file));
}

cpSync(path.join(projectRoot, 'assets'), path.join(outputDirectory, 'assets'), { recursive: true });

if (!existsSync(path.join(outputDirectory, 'index.html'))) {
  throw new Error('Static output must contain a root index.html.');
}

console.log(`NEONCORE static output written to ${path.relative(projectRoot, outputDirectory)}.`);
