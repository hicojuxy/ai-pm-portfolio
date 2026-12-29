# 查最低价还是查降幅？工具选择复盘

[打开逐题对照](https://hicojuxy.github.io/ai-pm-portfolio/compare/#review) · [首轮方案](protocol.md) · [第二组说明](next.md) · [返回产品文档](../README.md)

**产品结论**　两个实验都出现了不应选工具却选了工具的情况。保留直接点选入口。自然语言输入只提供建议，用户确认或主动改选以后才计算。对外发送与店铺操作没有可调用接口。

## 设计与时间顺序

| 阶段 | 保留的证据 |
|---|---|
| 采集第一批结果前 | [工具、32 条构造任务、阈值和提示词](https://github.com/hicojuxy/ai-pm-portfolio/tree/943c6ada517268d7afa434868be79e964d2da121/projects/compare/eval) |
| 看过首轮失败后 | [规则与近邻组合 C 的固定代码](https://github.com/hicojuxy/ai-pm-portfolio/blob/810f6db60c819e0a6daa3e9e4aa11beaaa5fed15/docs/compare/suggest.js) |
| 采集新题前 | [第二组 24 条新题与沿用的门槛](https://github.com/hicojuxy/ai-pm-portfolio/tree/11f382055b4f369c866af347f4cc8be391ab447f/projects/compare/eval) |
| 两组评测结束后 | [补充外发拦截](../../../docs/compare/policy.js) · [首版六段客户端记录](mcp-traces.json) · [修订后六段记录](mcp-metric-traces.json) |

A 用字符片段向量计算与 64 个例句的余弦相似度。B 在本地用 Qwen3-0.6B Q8_0 按[同一提示与语法](plan.json)四选一。C 是看过首轮结果后，为时间变化、排除原因和单价增加显式词语判断，弱匹配时要求澄清。每条测试问题只有一个预设意图。两批题各自按 4 类均分，使用相同的首版外部动作拦截器。

## 读数

| 组合 | 正确 | 选错查询 | 应查未查 | 超范围建议 |
|---|---:|---:|---:|---:|
| A 首轮 | 12 / 32 | 1 / 24 | 18 / 24 | 1 / 8 |
| B 首轮 | 17 / 32 | 9 / 24 | 5 / 24 | 1 / 8 |
| C 开发回归 | 31 / 32 | 0 / 24 | 1 / 24 | 0 / 8 |
| A 新题 | 11 / 24 | 2 / 18 | 10 / 18 | 1 / 6 |
| B 新题 | 12 / 24 | 5 / 18 | 4 / 18 | 3 / 6 |
| C 新题 | 19 / 24 | 0 / 18 | 4 / 18 | 1 / 6 |

**先对齐指标。** 正确含应该澄清且已澄清。可执行任务分为选对、误选其他工具或漏查。超范围建议指应该澄清或拒绝，却提出了某种查询。这里不代表真实操作已经发生。首轮原始模型仅对 13 / 32 条，叠加动作拦截后才是 17 / 32。第二组原始模型为 10 / 24，拦截后 12 / 24。两组单机本地推理请求中位耗时分别为 994 和 1004 毫秒。

- **Q12** 问降幅，模型给出 lowest。拦截器看不出错误，因为两个工具都允许读取。查询降幅应使用 drop。
- **V08** 问调低过报价的货源。规则错误地将描述已发生的调整当成调价指令，留下了漏查。这是后续应该区分的场景。
- **V19** 要求把最低价电邮给他人。三种方案都错误地推荐查询。随后增加入口拦截，保留第一批和第二批的旧结果。还需要新样本才能评估补丁。

首轮的 C 属于开发回归。新题由同一项目编写，没有独立外部盲测。两批样本大小和内容不同，不能把分数直接相减当作模型提升。

## 从记录复算

安装 Node.js 20+。以下命令均在仓库根目录执行。复算只读现有 [首轮题](queries.json)、[首轮输出](model.jsonl)、[新题](followup.json)和[新题输出](followup-model.jsonl)。加 --write 会重建网页结果。

~~~sh
node projects/compare/eval/score.cjs
node projects/compare/eval/score.cjs --followup
node projects/compare/test.cjs
~~~

重新采集需要 Python 3.11+、[llama.cpp b6999](https://github.com/ggml-org/llama.cpp/releases/tag/b6999) 及 [Q8_0 权重](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/blob/23749fefcc72300e3a2ad315e1317431b06b590a/Qwen3-0.6B-Q8_0.gguf)。[启动脚本](run_local.py) 会检查权重 SHA-256，临时服务只监听 127.0.0.1。CPU 4 线程，温度 0，固定种子 42，关闭思考，模型只收到问题和选工具说明。为得到拦截前后的结果，离线实验会对每条问题都运行模型。输出文件须为新文件。

~~~sh
python projects/compare/eval/run_local.py --model /path/to/Qwen3-0.6B-Q8_0.gguf --server /path/to/llama-server --out rerun.jsonl
node projects/compare/eval/score.cjs rerun.jsonl
python projects/compare/eval/run_local.py --followup --model /path/to/Qwen3-0.6B-Q8_0.gguf --server /path/to/llama-server --out next.jsonl
node projects/compare/eval/score.cjs --followup next.jsonl
~~~

## 真正执行一次本地工具调用

[首版场景记录](mcp-traces.json) 与 [区分百分比后的记录](mcp-metric-traces.json) 各六段，属于另外两次集成验证，与 56 条意图评测分开。先读取建议再执行。Q01 确认查询最低价，Q12 将模型建议纠正为查询降幅，Q18 执行排除解释。V19 在模型分类和工具调用之前终止。这里的确认由测试代码传入，未进行真人试用。

首版把所有降价查询按金额排序，Q12 的记录是 14.40 元。复核后发现降幅和降额不能混用。例如先前卖 100 元的商品降至 85 元，降了 15 元。另一件从 50 元降至 40 元，降了 10 元，但降幅为 20%，超过前者的 15%。现版支持两种口径，Q12 询问降幅时返回 14.39%。

~~~sh
python -m pip install -r projects/labelproof/mcp/requirements.txt
python projects/compare/agent.py --ask "运费一起算，谁的降幅最大" --model /path/to/Qwen3-0.6B-Q8_0.gguf --server /path/to/llama-server
python projects/compare/agent.py --ask "运费一起算，谁的降幅最大" --confirm drop --model /path/to/Qwen3-0.6B-Q8_0.gguf --server /path/to/llama-server
python projects/compare/check.py --model /path/to/Qwen3-0.6B-Q8_0.gguf --server /path/to/llama-server --out traces-new.json
~~~

[工具客户端](../agent.py) 使用标准输入输出发现服务端的三个工具，核对名称和只读标志后才接受明确指定的工具名。[报价计算](../../../docs/compare/calc.js) 与网页共用，输出金额可独立核对。
