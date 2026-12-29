# 多找回两道题，值得发布吗？

**保留原版。** 两种改法都找回了已有修复记录的两道题，也都新增了会误导用户的引文。变更只在评测中运行，未改动线上 PatchLens。

[打开发布评审台](https://hicojuxy.github.io/ai-pm-portfolio/review.html) · [先于采集提交的验收条件](https://github.com/hicojuxy/ai-pm-portfolio/tree/e1418b30950451bc539c23665bd44f1fa2b4624e/experiments) · [返回作品集](../README.md)

| 分组 | A 完整问题 | B 只搜故障 | C 再核对修复句 |
|---|---:|---:|---:|
| 12 道有记录的题，首段和引文均命中 | 10 | 12 | 12 |
| 12 道缺证题，仍返回原文（越少越好） | 5 | 11 | 9 |
| 8 道普通题，与 A 的首段和引文相同 | 8 | 8 | 8 |
| 新增误返回，相对 A 逐题检查 | — | 6 | 5 |

**净差会藏起问题。** C 相比 A 从 5 次误返回增加到 9 次。它纠正了 N12，又在 N01、N02、N05、N06、N07 上新犯了错。比较总数只会看见净增 4 次。先查看 [N01 的原句](https://hicojuxy.github.io/ai-pm-portfolio/review.html#N01)，再切到 C。

## 如何复核

在作品集仓库根目录用 Python 3.11 或更新版本运行。离线复核只使用标准库。

~~~sh
python experiments/run.py
python -m unittest discover -s experiments -v
~~~

- [题目与标注](cases.csv)含 12 个修复问题、12 个相近但无证据的问题及 8 个对照。12 个修复问题共享 6 个来源段，不能当作独立随机抽样。
- [快照](snapshot.json)记录实际网页给出的首段和引文。原版输入完整问题，第二次只替换命中尾问规则的查询。未命中规则时复用原输出。C 只读 B 的首段正文，不读取标准答案。另在移动端视口对全部 8 条普通题分别提交两次，首段与摘录一致。
- 输入问题后等待网页进入 BGE + BM25 模式。通过版本链接和全文反查[语料](corpus.json)中的唯一段落 ID，并校验引文确实出现在段落中。Chrome 与 Edge 在这次快照上的 32 道题返回一致。没有调用生成模型。
- [导出脚本](export.py)把评分与[五种推理计时记录](runs)编入浏览器使用的数据。修改快照后运行 `python experiments/export.py`。网站使用本地脚本，不需要上传评测数据。

重新采集需要 Playwright 和 Chrome。使用个人测试目录中的新文件名，不会覆盖已发布快照。

~~~sh
python -m pip install playwright
python experiments/run.py --channel chrome --record replay.json
python experiments/run.py --snapshot replay.json
~~~

公网页面可能更新。若语料数量、来源、检索方式或页面结构发生变化，采集检查会中止或结果可能有别。先审阅新旧语料，再更新标注，切勿仅为通过测试改动期望值。

## 资料本身覆盖了多少版本？

截至 2026-12-29，[源仓库](https://github.com/hicojuxy/eu5-1261-releases/releases)公开列表中有 17 条记录，其中 2 条为预发布。此实验固定的语料覆盖 15 个正式版中的 14 个，共 34 段。发布页已有 [v1.2.0](https://github.com/hicojuxy/eu5-1261-releases/releases/tag/v1.2.0)，快照只到 v1.1.9。问最新版本时要先明确这个范围。

[当日版本清单](release-list.json)只保留标签、状态、时间和公开链接。[查版本覆盖](https://hicojuxy.github.io/ai-pm-portfolio/review.html#coverage)可手动重新比对两个公开来源。标签在库里不能证明正文完整或所有问题都能回答。尤其要单独检查新增条目里的繁简体、数字、安装路径和存档要求。

## 复用到其他项目

下载[JSON 示例](../docs/sample.json)，替换题目、标注和两版预测，再在评审台选择「导入我的样本」。`fix` 表示有依据题，`absent` 表示缺证题，`control` 检查不应变化的提问。每个预测是首段编号和引文，拒答用 `null`。评审台按填入的信息判定，无法核实外部材料是否真实。

本次专项测试与[原有 54 道开发回归题](https://hicojuxy.github.io/ai-pm-portfolio/examples/retrieval.html)采用不同任务和分母，两者都不代表线上准确率。人机协作与工具调用也需要单独验收。
