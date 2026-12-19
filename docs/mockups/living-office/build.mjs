// Puts everything into one file that opens with a double click.
import { readFileSync, writeFileSync } from 'node:fs';
const V = 'C:/Users/bjm77/Downloads/RAM AGENT OFFICE/public/', read = (f) => readFileSync(f, 'utf8'), js = (t) => 'data:text/javascript;base64,' + Buffer.from(t).toString('base64'), lib = (f) => js(read(V + 'vendor/' + f).replaceAll(/from\s*['"][^'"]*three\.module\.min\.js['"]/g, "from 'three'"));
const map = { imports: { three: js(read(V + 'vendor/three.module.min.js')), orbit: lib('OrbitControls.js'), utils: lib('BufferGeometryUtils.js'), rounded: lib('RoundedBoxGeometry.js'), ...Object.fromEntries(['kit', 'house', 'people', 'site', 'walk', 'talk', 'life', 'dog', 'main'].map((n) => [n, js(read(`src/${n}.js`))])) } };
const logo = 'data:image/png;base64,' + readFileSync(V + 'logo.png').toString('base64'), font = 'data:font/woff2;base64,' + readFileSync(V + 'vendor/archivo-latin.woff2').toString('base64');
const html = read('page.html').replaceAll('%LOGO%', () => logo).replace('%FONT%', () => font).replace('%MAP%', () => JSON.stringify(map));
writeFileSync('office-preview.html', html); console.log((html.length / 1e6).toFixed(1), 'MB');
