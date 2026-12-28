// 构建脚本将共享目录中的 SVG 以 data URL 方式内嵌进 Client bundle。
declare module '*.svg' {
  const src: string;
  export default src;
}
