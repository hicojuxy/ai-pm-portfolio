# 怎么复核这份作品集

[中文主页](README.md) · [English](README.en.md) · [交互页面](https://hicojuxy.github.io/ai-pm-portfolio/)

## 只想看演示

首页的项目名称旁有「设计笔记」。展开后可操作示例、查看测试记录。指向项目的直达链接（例如 [阿团](https://hicojuxy.github.io/ai-pm-portfolio/#atuan)）会自动打开相应笔记。

标题字使用 Noto Serif SC 的静态子集，附[字体许可](docs/assets/serif-license.txt)。离线包会把这份字体内嵌到样式中。网页分享预览可用 `python print/preview.py --channel chrome` 重新导出。

下载[离线作品集](https://hicojuxy.github.io/ai-pm-portfolio/offline.zip)后完整解压，打开最外层的 `index.html`。随附的 `notes/index.html` 汇总了十三份产品文档、原始数据和可读的代码文本。也可以从源码仓库打开 [docs/index.html](docs/index.html)。九个演示页面不需要模型密钥、账户或本地推理服务。若浏览器限制本地文件下载，可在仓库根目录运行以下命令后访问 [本地页面](http://127.0.0.1:8000/)。

~~~sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
~~~

[对版](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/) 在浏览器中运行英文 OCR。若要重新识别内置样图，请使用完整解压的离线版或本地 HTTP 服务，直接双击仓库源码里的 HTML 可能受浏览器图片权限限制。

评审台默认回放固定快照。导入自定义样例和导出报告在浏览器内完成。点击「重新核对公开版本」才会尝试请求公开发布记录和 PatchLens 公开索引。网络不可用时可以继续查看快照。原项目、GitHub 文档、邮件及外部链接需要相应的网络或客户端。

## 离线检查数据

在仓库根目录用 Python 3.11 或更新版本运行。下列检查只需要标准库。

~~~sh
python experiments/run.py
python -m unittest discover -s experiments -v
python analytics/check.py
python projects/labelproof/evaluation/measure.py
~~~

- 第一条重算[三个检索策略](experiments/)。核对 12 道有依据题、12 道缺证题和 8 道普通题，确认 B 和 C 均未达到预设门槛。
- 第二条核对逐题变化、五条推理路径和网页数据的一致性。更新实测快照后用 `python experiments/export.py` 重建 [docs/evidence.js](docs/evidence.js)。
- 第三条用 [SQLite](analytics/funnel.sql) 处理 42 行合成事件。检查重复、缺失、观察窗口等边界。两组首次正确人数均为 2/4。
- 第四条从存档重算对版的 24 张图像和 72 次文本调用。[完整评测说明](projects/labelproof/evaluation/)包含重跑方法。[工作流与工具](projects/labelproof/TOOLKIT.md)另有 Dify 节点、Skill 及 MCP 的验收命令。
- 想重新请求 PatchLens 并保存一份新的检索记录，可按[采集说明](experiments/README.md)运行。线上语料后续有可能变化。

## 测试网页和生成印刷版

以下示例假定已安装 Chrome，使用 Edge 时替换为 `--channel msedge`。也可以用 `python -m playwright install chromium` 安装 Chromium 后省略 `--channel chrome`。中文字体会影响分页，请检查输出。

~~~sh
python -m pip install playwright qrcode Markdown
python tests/browser.py --channel chrome --widths 1280 390 320
python tests/study.py --channel chrome
python tests/labelproof.py --channel chrome
python tests/compare.py --channel chrome
python print/build.py --channel chrome
python print/offline.py
~~~

[浏览器测试](tests/browser.py)覆盖问题切换、待办冲突、首段计时、筛选、导入错误、报告导出、成本试算和三项演示。加上 `--url https://hicojuxy.github.io/ai-pm-portfolio/ --live` 可以检查已发布的页面和公开版本列表。[任务测试](tests/study.py)另查两种版式、跳过、超时、依据选错与本地导出。[商品核对测试](tests/labelproof.py)启动本地服务，实际执行图片识别、批量导入、导出与逐例复核。静态网页部署目录为 `docs/`。

[六页 PDF](docs/portfolio.pdf) 和 [两页电商选集](docs/ecommerce.pdf) 来自 [排版源文件](print/portfolio.html)。首页二维码链接到公开作品集，第 2、3 页各有项目二维码。生成脚本会检查用图、计时表和页脚空间。生成后还需逐页确认中文和二维码是否清晰。

[离线打包脚本](print/offline.py)按公开文件清单打包，将本仓库产品文档转成 HTML，并逐项检查本地链接。页面、数据或 PDF 更新后需重建压缩包。

## 原始项目与使用范围

| 材料 | 来源与边界 |
|---|---|
| 比较报价 | [比到手](projects/compare/) 的 12 条报价为虚构。浏览器用规则推荐工具，另附 [56 条模型实测与两轮客户端记录](projects/compare/eval/)。用 Node.js 20+ 运行 `node projects/compare/test.cjs` 可重查规则和工具输出。 |
| 图文核对 | [对版](projects/labelproof/) 在浏览器中使用 [Tesseract WASM](docs/labelproof/licenses.txt)，两张 AI 商品图只用于开发，24 张合成标签独立报告。Qwen 仅用于离线实验，仓库不含其权重。 |
| 知识库问答 | [PatchLens 固定版本](https://github.com/hicojuxy/patchlens/tree/aab5ff9ac18923e859988f3aba584db55411ebe5)的公开语料与检索流程。新实验固定题目后通过网页采集 A、B，C 在 B 的首段上检查措辞。没有更改在线问答服务。 |
| 开发回归 | [54 题评估与报告生成程序](https://github.com/hicojuxy/patchlens/tree/1531c9281972143d13f47eaa72a676235c14c732/eval/review)。题目参与过开发，与新实验分开。 |
| 本地工作助手 | [Atuan](https://github.com/hicojuxy/atuan) 的确认机制、截图和测试。网页将两条路径简化为界面模拟，不会读写访客的真实任务。 |
| 交班和报名 | [工单交班](https://github.com/hicojuxy/atuan/tree/430cb946110627cb6fd1ab57df8a22cd264d458a/examples/handover)与[报名核对](https://github.com/hicojuxy/atuan/tree/2b7e659ea101db69e6813ae7bcf73d2d3a1abcd4/examples/registration)的生成结果，采用虚构数据，补充了返回导航。保留[许可说明](docs/examples/LICENSE-Atuan.txt)。 |
| 推理计时 | [胖胖 AI 测量方法](https://github.com/hicojuxy/punpun-ai/blob/main/docs/measurements.md)与[五组原始 JSON](experiments/runs/)。首次只测一次，预热后分别取三次中位数，不能当作跨硬件排名。 |
| 研究与试点 | [用户任务脚本](research/discovery.md)、[指标验算](analytics/)和[试点模型](research/pilot.md)用于展示验证方法，未把模拟数据当作业务结果。 |
