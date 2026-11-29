const fs = require('node:fs');
const path = require('node:path');

// Explicit public assets: do not publish source tools, audits, tests or Git metadata.
const PUBLIC_FILES = [
  'index.html',
  'config.json',
  'config_praha_baterie.json',
  'config_praha_okno.json',
  'config_stanice3.json'
];
const CONCEPT_ASSETS = ['lab-concepts.js', 'lab-concepts.css'];

function readRegularFile(source, name) {
  const file = path.join(source, name);
  if (!fs.lstatSync(file).isFile()) {
    throw new Error(`Expected a regular public file: ${file}`);
  }
  return fs.readFileSync(file);
}

function buildPages(production, development, output) {
  // Read and validate both versions before creating any output. A missing development
  // branch or asset must fail the build instead of replacing it with production.
  const files = [];
  for (const [source, prefix] of [[production, ''], [development, 'dev']]) {
    const index = readRegularFile(source, 'index.html');
    for (const name of PUBLIC_FILES) {
      files.push([path.join(prefix, name), name === 'index.html' ? index : readRegularFile(source, name)]);
    }
    if (index.includes('id="labVariantX"')) {
      const assets = index.includes('data-collection="atlas"') ? [...CONCEPT_ASSETS,'lab-atlas.js'] : CONCEPT_ASSETS;
      for (const name of assets) files.push([path.join(prefix, name), readRegularFile(source, name)]);
    }
  }

  // Require a fresh directory so old artifacts cannot leak into a deployment.
  fs.mkdirSync(output);
  fs.mkdirSync(path.join(output, 'dev'));
  for (const [name, content] of files) {
    fs.writeFileSync(path.join(output, name), content);
  }
  fs.writeFileSync(path.join(output, '.nojekyll'), '');
}

if (require.main === module) {
  const [production, development, output] = process.argv.slice(2);
  if (!production || !development || !output) {
    console.error('Usage: node scripts/build-pages.js <main-directory> <codex-dev-directory> <new-output-directory>');
    process.exitCode = 1;
  } else {
    buildPages(production, development, output);
  }
}

module.exports = { buildPages };
