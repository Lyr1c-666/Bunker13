# 在线地址

GitHub Pages（主地址）：**https://lyr1c-666.github.io/Bunker13/**

BrewPage 镜像：**https://yxdqaivtx9.brewpage.app/**（免费发布有效期至 2027-01-24）

- GitHub Pages 从 `gh-pages` 分支发布，源码在 `main` 分支。
- 更新线上版本：重新构建 `dist-online/index.html` 后，替换 `gh-pages` 分支的 `index.html`（同时保留 `.nojekyll` 与 `favicon.svg`）。
- BrewPage 镜像于 2026-12-25 发布；当前免费发布有效期至 **2027-01-24**（30 天）。
- 在线版为单个 HTML（约 4.86 MB），物品图标以 224px 内嵌，避免依赖额外文件；本地 `dist/` 与桌面版仍使用 512px 原图。
- 在线版发布产物保存在 `dist-online/index.html`。

## 管理信息

BrewPage 的 ownerToken、manageUrl 等保存在 `_private/brewpage-publish.json`，**不要公开分享或提交到公开仓库**。

## 本地完整质量版本

- 网页：`dist/index.html` + `dist/items/`（512px 图标）
- 桌面：`release/Bunker13-1.0.0-portable.exe`
