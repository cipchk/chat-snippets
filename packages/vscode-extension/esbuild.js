const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');

const isWatch = process.argv.includes('--watch');
const isMinify = process.argv.includes('--minify');
const sharedIconDir = path.resolve(__dirname, '../../assets/logo');
const resourceDir = path.resolve(__dirname, 'resources');

// VSCode 扩展清单只能引用包内文件；构建时从仓库统一图标目录复制。
function syncIcons() {
  fs.mkdirSync(resourceDir, { recursive: true });
  // Marketplace 图标使用品牌 PNG；活动栏要求 24×24 单色透明 SVG。
  fs.copyFileSync(path.join(sharedIconDir, 'icon.png'), path.join(resourceDir, 'icon.png'));
  fs.copyFileSync(path.join(sharedIconDir, 'activitybar.svg'), path.join(resourceDir, 'icon.svg'));
}

/** @type {esbuild.BuildOptions} */
const config = {
  entryPoints: ['src/extension.ts'],
  outfile: 'out/extension.js',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'ES2021',
  sourcemap: true,
  minify: isMinify,
  external: ['vscode'],
};

async function main() {
  syncIcons();

  if (isWatch) {
    const ctx = await esbuild.context(config);
    await ctx.watch();
    console.log('[esbuild] watching...');
  } else {
    const result = await esbuild.build(config);
    if (result.errors.length > 0) {
      console.error('[esbuild] build failed:', result.errors);
      process.exit(1);
    }
    console.log('[esbuild] build complete');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
