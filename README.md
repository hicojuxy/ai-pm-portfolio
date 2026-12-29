<a href="https://hicojuxy.github.io/ai-pm-portfolio/"><img src="./docs/assets/cover.png" width="100%" alt="hicojuxy 的 AI 产品经理作品集 · 商品图文核对、检索评测、工作 Agent、本地推理"></a>

<p align="center"><a href="https://hicojuxy.github.io/ai-pm-portfolio/"><b>打开交互作品集 ↗</b></a>　·　<a href="https://hicojuxy.github.io/ai-pm-portfolio/portfolio.pdf">六页 PDF</a>　·　<a href="https://hicojuxy.github.io/ai-pm-portfolio/offline.zip">离线版</a>　·　<a href="./README.en.md">English</a>　·　<a href="mailto:hicojuxy31@gmail.com">联系我</a></p>

我是 **hicojuxy（punpunmaau）**，电子信息背景，求职方向是 **AI 产品经理**。我做能直接试用的 AI 工具，也保留让自己改变产品决定的失败样例。下面是五个个人项目。

[**两页跨境电商选集 PDF**](https://hicojuxy.github.io/ai-pm-portfolio/ecommerce.pdf)　·　收录「对版」与「比到手」，两页均附原型二维码和操作录屏。

## 01　新作 · 对版 LabelProof · 标题与识别结果一致，就能上架吗？

[**试用核对台**](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/)　·　[57 秒操作录屏](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/demo.mp4)　·　[亲手校正一次误读](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#i21)　·　[需求与验收](projects/labelproof/)　·　[评测和原始输出](projects/labelproof/evaluation/)

跨境运营复制同系列商品的标题时，可能把容量和件数一起带过来。对版在浏览器里识别英文包装，定位文字证据，检查中英文标题，人工确认后三项规格才进入双语草稿。已有的商品表也能[批量核对并导出](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#batch)。

[![对版实际界面。包装写 500 mL 单瓶，标题误写 750 mL 两瓶。点击进入可操作版本。](projects/labelproof/interface.png)](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/)

- **为什么保留原图？** 整图漏读时重找文字区，24 张合成标签中，三项正确且达标的张数从 13 增至 17。I21 仍把 1 件读成 4 件，识别分数达 0.896，碰巧和错误标题一致。
- **为什么用模板写稿？** 本地 Qwen3-0.6B 对 36 条中英文样本做了 72 次抽取。只移除外层代码围栏后，两版提示词分别全对 17 和 19 条。B 仍有 13 个字段凭空填值。[切换评分口径看原文](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#lab)。
- **怎样交给别的团队？** 同一套文字核对规则提供了 [Dify 工作流、Agent Skill 与两个 MCP 工具](projects/labelproof/TOOLKIT.md)。[下载工具包](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/kit.zip)。MCP 已完成本地客户端验证，Dify 已检查节点逻辑，未做云端导入。

## 02　新作 · 比到手　谁的现价最低，谁又降得最多？

标价 8.90 美元的海岬商店另收 3 美元运费，实际比 10.20 美元包邮的澄河百货贵。同一组模拟报价里，海岬每瓶比上次便宜了 14.40 元，降额却排在第一。

我做了一个只读比价助手，让人确认先查什么，再按同款、件数、库存、运费和会员条件计算。本地 Qwen 首轮把 8 道降幅题全选成最低价。增加规则后，换 24 条新题测得 19 条正确，仍有 1 次超范围建议。**所以保留了人工改选，三个 MCP 工具均只读。**

[操作报价台](https://hicojuxy.github.io/ai-pm-portfolio/compare/) · [42 秒录像](https://hicojuxy.github.io/ai-pm-portfolio/compare/demo.mp4) · [看 56 道工具选择题](https://hicojuxy.github.io/ai-pm-portfolio/compare/#review) · [产品方案与本地 Agent](projects/compare/) · [调用记录](projects/compare/eval/mcp-metric-traces.json)

## 03　PatchLens · 多答对两题，该上线吗？

删掉「哪版修好了」再检索，能找回两道题的正确引文。我先固定了[题目和放行条件](https://github.com/hicojuxy/ai-pm-portfolio/tree/e1418b30950451bc539c23665bd44f1fa2b4624e/experiments)，再用 32 道自建题对照三种方案。

| 检索策略 | 有依据，段落与引文均正确 ↑ | 缺证据，仍给出结果 ↓ | 普通题保持原输出 |
|---|---:|---:|---:|
| A　原问题 | 10 / 12 | **5 / 12** | 8 / 8 |
| B　只搜故障 | **12 / 12** | 11 / 12 | 8 / 8 |
| C　再核对修复句 | **12 / 12** | 9 / 12 | 8 / 8 |

**决定保留 A。** B 新增 6 次误返回。C 改对了 1 题，也新错了 5 题。下一轮先补查未收录的版本，再验证怎样区分「相关记录」和「确实修复了这个故障」。本次只评检索与引文，12 道有依据题共用 6 个来源段，不能推断线上准确率。

[操作评审台](https://hicojuxy.github.io/ai-pm-portfolio/review.html) · [真实问答工具](https://hicojuxy.github.io/patchlens/) · [产品需求与验收](cases/patchlens.md) · [原始数据与复现](experiments/) · [另附 54 题开发回归](https://hicojuxy.github.io/ai-pm-portfolio/examples/retrieval.html)

## 04　阿团 Atuan · 笔记里写了两件事，我只想接一件

我把工作 Agent 的「读取材料」「提出建议」和「写入待办」拆开。模型可以规划调用只读工具，用户能展开提交、笔记和文档逐项核对。勾选后才写入，重复确认不会生成两条任务。若原记录已经被改过，旧提议会被拦下。

[体验两种确认流程](https://hicojuxy.github.io/ai-pm-portfolio/#atuan) · [工作流与验收](cases/atuan.md) · [模拟工单交班](https://hicojuxy.github.io/ai-pm-portfolio/examples/handover.html) · [运行本地版](https://github.com/hicojuxy/atuan) · [自动化测试](https://github.com/hicojuxy/atuan/actions/runs/51623646437)

## 05　胖胖 AI · 接口返回了，用户看到正文了吗？

接入 llama.cpp、Ollama 和 LM Studio 时，模型可能把输出额度用在推理片段上，让对话窗口一片空白。我将「有可见正文」列为成功条件，分开记录首段等待和完整请求耗时。在同一台 Windows 设备上，Vulkan 路径首次完整请求 **5.79 秒**，预热后三次的中位数是 **0.25 秒**。只展示后者会低估首次使用的等待。

[切换五条实测路径](https://hicojuxy.github.io/ai-pm-portfolio/#punpun) · [首次使用流程](cases/punpun.md) · [下载桌面预览版](https://github.com/hicojuxy/punpun-ai/releases/tag/v0.1.0) · [计时原始记录](experiments/runs/)

## 从需求到试点

| 我想确认的问题 | 可以核对的材料 |
|---|---|
| 玩家能否依据公告判断旧存档怎么用？ | [亲手做四个任务](https://hicojuxy.github.io/ai-pm-portfolio/study.html) · [三种替代方案与访谈计划](research/discovery.md) |
| 原文打开率上升，判断也更准确了吗？ | [指标定义、42 行合成事件与 SQLite 验算](analytics/) |
| 两个渠道、16 行报名记录，能确认多少人报名？ | [逐项处理冲突和重复记录的模拟演示](https://hicojuxy.github.io/ai-pm-portfolio/examples/registration.html) |
| 节省的时间能覆盖复核和返工吗？ | [修改假设，重算保本点](https://hicojuxy.github.io/ai-pm-portfolio/pilot.html) · [试点与退出条件](research/pilot.md) |
| 微调后严格匹配从 0/30 到 30/30，模型更懂数字了吗？ | [对比首个数字与完整输出](https://github.com/hicojuxy/local-inference-lab/tree/main/training) |

在东软教育科技集团参与环境巡检桌面端开发，在医脉通实习期间用 Power Query 和数据透视表复盘公众号 2024 年的 281.8 万次阅读，分析 63 篇阅读过万的文章。

**材料说明**　商品图文与比价使用 AI 商品样图、构造样本及虚构报价，文字识别、模型调用、检索与推理均有实测记录。网页中的待办、交班和报名为交互模拟，用户研究和企业试点为方案，未声称有线上转化或客户收益。作品集整理、代码实现和测试使用了 AI 辅助。

[运行说明与来源](REPRODUCE.md)　·　[个人网站](https://punpunmaau.com/)　·　[GitHub 综合主页](https://github.com/hicojuxy)　·　[邮件联系](mailto:hicojuxy31@gmail.com)
