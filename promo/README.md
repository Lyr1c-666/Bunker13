# Bunker 13 Promo Reels

两版 1920×1080 / 30 fps、52.8 秒的风格化宣传短片，共用同一条确定性时间轴与原创配乐：

- 浅色版（当前 UI 风格）：`../Bunker13-promo-light-1080p.mp4`
- 浅色版封面：`../Bunker13-promo-light-cover.jpg`
- 旧暗色版：`../Bunker13-promo-1080p.mp4`
- 旧暗色版封面：`../Bunker13-promo-cover.jpg`

浅色版沿用当前应用的浅色蓝白档案风格：白卡片、圆角、蓝色主操作、衬线大字、浅蓝 HUD 与琥珀色品牌徽标。旧版保留暗场琥珀视觉作历史版本。

## 成片

- 浅色版：`../Bunker13-promo-light-1080p.mp4`
- 浅色版封面：`../Bunker13-promo-light-cover.jpg`
- 旧暗色版：`../Bunker13-promo-1080p.mp4`
- 旧暗色版封面：`../Bunker13-promo-cover.jpg`

## 制作方式

- `index.html` + `promo.css` + `promo.js`：纯前端动效舞台。所有动画由 `renderPromo(t)` 统一驱动，保证帧精确；`light.css` 是浅色主题覆盖。
- `render.mjs`：通过 Edge DevTools Protocol 逐帧截图（1920×1080、30 fps）。
- `audio.py`：用 NumPy 合成原创配乐与音效，不包含任何外部采样或参考视频音频。
- 物品图标：来自项目自身 `public/items/`，即 tarkov.dev 提供的原版塔科夫物品渲染图。

## 本地重建

```powershell
python promo/audio.py                    # 生成共用原创配乐 promo/promo-score.wav

# 预览浅色版关键帧
$env:PROMO_THEME='light'
node promo/snap.mjs

# 渲染浅色版全部帧
$env:PROMO_FRAME_DIR="$env:TEMP\bunker13-promo-light-frames"
node promo/render.mjs
ffmpeg -y -framerate 30 -i "$env:TEMP\bunker13-promo-light-frames\f%05d.png" `
  -i promo\promo-score.wav -c:v libx264 -preset slow -crf 17 `
  -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart `
  Bunker13-promo-light-1080p.mp4
```

暗色旧版去掉 `PROMO_THEME='light'` 并用 `promo-score.wav` 按原命令输出 `Bunker13-promo-1080p.mp4` 即可。

渲染需要 Edge，配乐脚本需要 Python + NumPy，合成需要 FFmpeg。

## 画面编排

1. 冷开场：一束光 / 战局开始前，先让运气替你选
2. BUNKER 13 品牌揭示
3. 483 件真实物品、17 份档案、36 张挑战卡
4. 拉一下摇杆：七件配装 + 隐藏挑战「最远撤离」
5. 失败罚单：手滑、进贡
6. 配装码、分享链接、海报、发给队友
7. 17 种 dossier 与 36 张挑战卡
8. 收束：下一局，交给运气

配乐为 D 小调 100 BPM 的原创合成器 / 鼓组 / 音效层；无版权外部音频。
