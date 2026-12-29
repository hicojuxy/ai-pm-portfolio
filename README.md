# AI 产品经理作品集

[**在线作品集**](https://hicojuxy.github.io/ai-pm-portfolio/)　 [六页 PDF](https://hicojuxy.github.io/ai-pm-portfolio/portfolio.pdf)　 [电商选集 PDF](https://hicojuxy.github.io/ai-pm-portfolio/ecommerce.pdf)　 [离线版](https://hicojuxy.github.io/ai-pm-portfolio/offline.zip)　 [English](README.en.md)

我是 hicojuxy，学电子信息，做过开发和数据运营。这里收录了我的五个个人项目。打开网页可以直接试用，仓库里有需求文档、代码和测试记录。

## 对版 LabelProof

对照英文包装图，检查中英文商品标题里的容量、件数和颜色。测试时，OCR 曾把 1 件读成 4 件，碰巧和错误标题一致。我把原图和识别结果放在一起，方便运营人员复核、改正，再生成双语草稿。

[在线试用](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/)　 [57 秒演示](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/demo.mp4)　 [需求与验收](projects/labelproof/)　 [识别与模型评测](projects/labelproof/evaluation/)

<details>
<summary>测试记录与工具下载</summary>

在 24 张合成标签上，整图漏读时重找文字区，三项都读对且置信度达标的标签从 13 张增至 17 张。[查看一次误读](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#i21)。

我让本地 Qwen3-0.6B 用两版提示词各读 36 条中英文商品信息。只去掉外层代码围栏后，两版分别答对 17 和 19 条，第二版仍凭空补了 13 个字段。[核对原始输出](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#lab)。

[批量核对](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#batch)　 [Dify、Skill 和 MCP 说明](projects/labelproof/TOOLKIT.md)　 [下载工具包](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/kit.zip)

MCP 工具已通过本地客户端调用测试。Dify 工作流在本地检查了节点逻辑，尚未导入云端。

</details>

## 比到手

比较跨境商品时，先核对规格、库存和购买条件，再按汇率和运费换算单价。标价 8.90 美元的商品加上 3 美元运费，比 10.20 美元包邮的还贵。

[在线比价](https://hicojuxy.github.io/ai-pm-portfolio/compare/)　 [42 秒演示](https://hicojuxy.github.io/ai-pm-portfolio/compare/demo.mp4)　 [产品说明与本地 Agent](projects/compare/)　 [工具评测](https://hicojuxy.github.io/ai-pm-portfolio/compare/#review)

<details>
<summary>模型如何选错查询工具</summary>

首轮本地模型把 8 道询问降幅的题都当作查最低价。第二组 24 道新题中，模型配合拦截规则答对 12 道，按关键词和相似问法选工具答对 19 道。改进后仍有一次越界建议，所以我保留了用户改选和确认的步骤。

[原始题目和结果](projects/compare/eval/)　 [三个只读 MCP 工具的调用记录](projects/compare/eval/mcp-metric-traces.json)

</details>

## PatchLens

我在 Steam 维护游戏模组，玩家常问更新后能否接着用旧存档。我把公告按段落整理成知识库，让玩家并排看两个版本的改动和出处。

[在线问答](https://hicojuxy.github.io/patchlens/)　 [检索对照](https://hicojuxy.github.io/ai-pm-portfolio/review.html)　 [需求与验收](cases/patchlens.md)　 [数据与复现](experiments/)

<details>
<summary>两轮检索测试</summary>

[首轮 54 题](https://hicojuxy.github.io/ai-pm-portfolio/examples/retrieval.html)中，混合检索配合引文校验，在 14 道资料外问题上把误答从 8 道降至 1 道。40 道有答案的问题里，首条结果少命中 2 道。

另一轮测试专看版本追问。先固定[题目和通过条件](https://github.com/hicojuxy/ai-pm-portfolio/tree/e1418b30950451bc539c23665bd44f1fa2b4624e/experiments)，再用 32 道题比较三种方案。

| 检索方式 | 段落与引文均正确 | 无依据仍返回结果 | 普通题输出不变 |
| --- | ---: | ---: | ---: |
| 保留原问题 | 10 / 12 | 5 / 12 | 8 / 8 |
| 删除“哪版修好了”再搜 | 12 / 12 | 11 / 12 | 8 / 8 |
| 删除尾问后再核对修复句 | 12 / 12 | 9 / 12 | 8 / 8 |

两种改法都增加了误返回。我保留了原来的方案。这组题只用来比较检索方式，不能据此推断线上准确率。

</details>

## 阿团 Atuan

从 Git 提交、文档和笔记整理日报。会议里的讨论先列为建议，勾选后才写入待办。用户已经修改的记录不会被旧建议覆盖。

[体验待办确认](https://hicojuxy.github.io/ai-pm-portfolio/#atuan)　 [模拟交班](https://hicojuxy.github.io/ai-pm-portfolio/examples/handover.html)　 [工作流与验收](cases/atuan.md)　 [代码](https://github.com/hicojuxy/atuan)　 [测试](https://github.com/hicojuxy/atuan/actions/runs/51623646437)

## 胖胖 AI

桌面端支持加载本地模型，也能连接 Ollama 和 LM Studio。一次测试中，接口已返回成功，但窗口里没有正文。我加了空回复检查，分别记录首段正文的等待时间和完整请求耗时。

[下载桌面版](https://github.com/hicojuxy/punpun-ai/releases/tag/v0.1.0)　 [对比五种运行方式](https://hicojuxy.github.io/ai-pm-portfolio/#punpun)　 [首次使用流程](cases/punpun.md)　 [原始记录](experiments/runs/)

## 其他记录

- [用户研究与竞品分析](research/discovery.md)和[四个试用任务](https://hicojuxy.github.io/ai-pm-portfolio/study.html)
- [埋点与 SQL 验算](analytics/)和[双渠道报名核对](https://hicojuxy.github.io/ai-pm-portfolio/examples/registration.html)
- [企业试点计划](research/pilot.md)和[成本测算](https://hicojuxy.github.io/ai-pm-portfolio/pilot.html)
- [微调前后的两种评分方法](https://github.com/hicojuxy/local-inference-lab/tree/main/training)

商品样图、报价和任务场景用于演示。OCR、模型调用、检索和运行时间有实测记录。用户研究和企业试点是设计方案。项目整理、开发和测试使用了 AI 辅助。

[运行说明](REPRODUCE.md)　 [个人网站](https://punpunmaau.com/)　 [GitHub 主页](https://github.com/hicojuxy)　 [邮件联系](mailto:hicojuxy31@gmail.com)
