# Bunker 13 Promo Reel

一个 1920×1080 / 30 fps 的风格化宣传短片，参考了 B 站视频 `BV1U7CRzhEzP` 的「代码演出」气质：深色空间、单点光束、旋转 HUD、衬线大字、卡片透视、节奏化转场。

## 成片

- 画面：`../Bunker13-promo-1080p.mp4`
- 封面：`../Bunker13-promo-cover.jpg`

## 制作方式

- `index.html` + `promo.css` + `promo.js`：纯前端动效舞台。所有动画由 `renderPromo(t)` 统一驱动，保证帧精确。
- `render.mjs`：通过 Edge DevTools Protocol 逐帧截图（1920×1080、30 fps）。
- `audio.py`：用 NumPy 合成原创配乐与音效，不包含任何外部采样或参考视频音频。
- 物品图标：来自项目自身 `public/items/`，即 tarkov.dev 提供的原版塔科夫物品渲染图。

## 本地重建

```powershell
python promo/audio.py
node promo/render.mjs

ffmpeg -y -framerate 30 -i "$env:TEMP\bunker13-promo-frames\f%05d.png" ^
  -i promo\promo-score.wav -c:v libx264 -preset slow -crf 17 ^
  -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart ^
  Bunker13-promo-1080p.mp4
```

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
