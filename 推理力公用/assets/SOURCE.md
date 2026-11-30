# 图像与音频来源

## 图像
- arena.jpg：复用本项目二维大厅 `assets/ui/lobby-brain-arena-v1.jpg`。
- office-title.png：复用二维大厅 `assets/ui/project-office-title-art.png`。
- logic.png：复用二维大厅 `assets/abilities/logic.png`。
- 图像沿用项目已有资产，未对第三方授权作新推定。

## 背景音乐
- 文件：bgm.mp3，Nia Mi，《Space Music》，25.6 秒循环曲。
- 来源：https://opengameart.org/content/space-music-3
- 原文件：https://opengameart.org/sites/default/files/Space%20Music_1.mp3
- 来源页 2026-10-29 核实标记 CC0。可商用、改编，无强制署名；保留来源便于追溯。
- 优先尝试读取已登录 Suno 页面，但浏览器连接两次超时，无法可靠完成生成和下载。已向用户说明后改用 CC0 文件音频。
- 建议未来 Suno 定制提示词：Instrumental sci-fi mathematical puzzle game loop, focused and curious, 90 BPM, restrained soft electronic pulse, warm analog bass, crystalline sparse motifs, no vocals, no dramatic drops, no piercing highs, seamless loop, leave room for interface sound effects.

## 操作音效
- tap.wav / success.wav / win.wav：Robin Lamb，《UI Sound Effects (Button Clicks, User Feedback, Notifications)》，对应原包 click_2.wav / Ding.wav / chimes.wav。
- https://opengameart.org/content/ui-sound-effects-button-clicks-user-feedback-notifications
- CC0，来源页 2026-10-29 再次核实。复用本地数字幻想内已记录来源的相同文件。
- 未采用 WebAudio/振荡器临时合成。

## 测量与混音
使用 afconvert 将 MP3 解码为 WAV，再运行 game-audio-mix 的 analyze_audio.py。

| 文件 | 时长 | 峰值 dBFS | RMS dBFS | HTMLAudio 音量 |
| --- | ---: | ---: | ---: | ---: |
| bgm.mp3 | 25.6 s | -0.0 | -13.8 | 0.14 |
| tap.wav | 0.222 s | -3.65 | -22.88 | 0.55（错误反馈0.42） |
| success.wav | 0.999 s | -1.14 | -27.27 | 0.70 |
| win.wav | 2.005 s | -10.45 | -30.39 | 0.80 |

背景音乐在点击开始的用户手势内启动；全局静音可用且记住选择，页面进入后台时暂停。操作音效90毫秒节流避免快速叠加。
