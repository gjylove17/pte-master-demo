# PTE MASTER Demo

**[在线演示 · Open the demo](https://gjylove17.github.io/pte-master-demo/)**

PTE MASTER 是一个从个人备考需求出发的 PTE Academic 学习工具。这个展示版用少量自编样题，演示词汇拼写与复习、阅读填空、写作草稿，以及部分听说练习。

## 在本地运行

需要 Node.js 24 和 npm。下载源码后，在项目目录依次运行：

```sh
npm ci
npm run demo
npm run dev
```

打开终端显示的本地地址。不要直接双击源码目录里的 index.html。

## 构建

```sh
npm run build
npm run preview
```

生成的页面在 dist/。示例语音由浏览器提供，效果取决于设备。练习记录保存在当前浏览器。

## 展示范围

- React、TypeScript、Vite。示例由 scripts/demo.mjs 生成，按题型加载。
- 这是独立前端演示，不需要 Firebase、Netlify、账号或授权码。生产版后台、完整题库和正式音频不在此仓库。
- 页面中的题型入口不代表展示版每个题型都附样题。练习反馈不是 Pearson 官方评分，项目与 Pearson 无隶属关系。
