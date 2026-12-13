// Builds the GitHub Pages deploy files: index.html + assets/kkamangi.js (three.js bundled in, no CDN)
const fs = require('fs'), path = require('path'), esbuild = require('esbuild');
const root = __dirname;
const tpl = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');
fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
esbuild.buildSync({
  entryPoints: [path.join(root, 'src/scene.js')], bundle: true, format: 'iife', minify: true, outfile: path.join(root, 'assets/kkamangi.js'),
  target: ['chrome70', 'safari12', 'firefox68', 'es2018'], legalComments: 'none',
  alias: { 'three/addons': path.join(root, 'node_modules/three/examples/jsm') },
});
const hash = require('crypto').createHash('md5').update(fs.readFileSync(path.join(root, 'assets/kkamangi.js'))).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(root, 'index.html'), tpl.replace('%%SCRIPT%%', '<script defer src="assets/kkamangi.js?v=' + hash + '"></script>'));
console.log('built', hash);
