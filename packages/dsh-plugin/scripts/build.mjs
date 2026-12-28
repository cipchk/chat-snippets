import { build } from 'esbuild';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
mkdirSync(dist, { recursive: true });

// DSH 插件要求图标位于包内；构建时从仓库统一图标目录复制。
copyFileSync(resolve(root, '../../assets/logo/icon.png'), resolve(root, 'icon.png'));

// Host 打包为 ESM；核心、js-yaml 与 schemastery 一并打入，安装后不依赖 profile 解析。
await build({
  entryPoints: [resolve(root, 'src/host.ts')],
  outfile: resolve(dist, 'index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  // core/js-yaml 等 CJS 依赖会通过 require 读取 Node 内置模块；
  // ESM 产物需要显式提供 require 才能运行。
  banner: {
    js: "import { createRequire as __dshCreateRequire } from 'node:module';\nconst require = __dshCreateRequire(import.meta.url);",
  },
  sourcemap: false,
  logLevel: 'silent',
});

// Client 先打成 CJS，再包进 DSH 的模块加载器工厂；React 由 DSH 模块表提供。
const client = await build({
  entryPoints: [resolve(root, 'src/client.tsx')],
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  external: ['react'],
  // 输入框按钮直接使用统一 logo；构建时把 SVG 内嵌到 Client bundle，避免运行时请求包外文件。
  loader: { '.svg': 'dataurl' },
  write: false,
  sourcemap: false,
  logLevel: 'silent',
});

const code = client.outputFiles[0].text;
const indented = code.split('\n').map((line) => `    ${line}`).join('\n');
const wrapper = `window.__ModuleLoader__.load({
  id: "chat-snippets-dsh",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
${indented}
    return module.exports;
  }
});
`;

writeFileSync(resolve(dist, 'client.js'), wrapper);
console.log('built DSH Host and Client');
