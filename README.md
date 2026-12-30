# ARCANA / 01 — 三张牌占卜

从 78 张塔罗牌中抽出过去、现在与未来三张牌，支持正逆位和任意顺序翻牌。解读涵盖关系、选择、事业、学业和财务五个主题，共 780 条牌义和 38 个问题场景。

## 打开与使用

`index.html` 已内嵌牌图、字体、样式和脚本，可以直接放在静态站点的根目录或子目录。解读页沿用 `?reading` 地址。问题只存于当前标签页的会话存储中，解读在浏览器本地完成，无需 API 密钥。

## 修改与构建

使用 Node.js 22.13 或更高版本，在项目根目录运行以下命令。

```sh
npm ci
npm test
npm run build
```

- `app/page.tsx` 和 `app/reading/page.tsx` 负责牌阵和解读页面。
- `app/readings/` 保存五个主题的语料、问题场景及牌面关联规则。解读入口在 `app/interpret.ts`。
- `app/FlameReveal.tsx` 和 `app/flame.ts` 负责流焰翻牌效果。
- 第一次构建时，`build.mjs` 会按 `artwork.json` 的校验值从 `index.html` 提取素材到 `public/`，保留已有文件。`engravings.webp` 包含前八张牌和牌背，其余牌图在 `public/deck/`。
- 请保留仓库里的 `index.html`。修改源码或本地素材后，运行构建命令，将更新后的 `index.html` 和 `artwork.json` 与源码一起提交。

React 与 Uncial Antiqua 的许可文件分别见 [React-LICENSE.txt](React-LICENSE.txt) 和 [uncial-OFL.txt](uncial-OFL.txt)。
