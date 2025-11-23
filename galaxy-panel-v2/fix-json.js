const fs = require('fs');
const path = require('path');

// Reescrever package.json
const pkgPath = path.join(__dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
console.log('package.json reescrito');

// Reescrever tsconfig.json
const tsPath = path.join(__dirname, 'tsconfig.json');
const ts = JSON.parse(fs.readFileSync(tsPath, 'utf8'));
fs.writeFileSync(tsPath, JSON.stringify(ts, null, 2) + '\n', 'utf8');
console.log('tsconfig.json reescrito');

console.log('Arquivos corrigidos!');

