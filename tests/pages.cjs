const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const excluded = new Set(['dist','node_modules','tests','scripts','test-results','playwright-report']);
function pages(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    if (entry.name.startsWith('.') || excluded.has(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? pages(file) : file.endsWith('.html') ? [path.relative(root,file)] : [];
  });
}
module.exports = {pages,root};
