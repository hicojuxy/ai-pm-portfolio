# 对版 · 把同一套规格核对规则放进三种工作环境

[在线试用](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/) · [下载工具包](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/kit.zip) · [产品取舍](https://github.com/hicojuxy/ai-pm-portfolio/tree/main/projects/labelproof)

运营在浏览器里选图、定位原文、确认规格。如果已有包装文字，可以把下列三个入口接入内部流程。它们都不需要大模型密钥，没有店铺操作权限。**只有浏览器原型提供图片识别**。这三种入口都接收文字，无法验证输入的 OCR 本身是否正确。

## 用一个例子验收

| 输入 | 内容 |
| --- | --- |
| sku | FJ-500-O |
| label | FJORA 500 mL, 1 Pack, Orange |
| title | FJORA Water Bottle, 750 mL, 2 Pack, Orange |

容量与件数冲突，颜色相符。若把包装中的 1 Pack 删掉，件数需要人工核实，不能默认成 1。自带的 [CSV](../../docs/labelproof/example.csv) 有 12 条模拟记录，预期 3 条冲突、4 条待核、5 条相符。

### 1. 给运营的 Dify 工作流

在 Dify 工作室中通过 DSL 文件导入 [workflow.yml](../../docs/labelproof/workflow.yml)，进入调试。依次填写「包装文字」「待刊登标题」「人工确认状态」。不要把客户资料粘贴到未获准使用的服务中。

| 场景 | 预期 |
| --- | --- |
| 使用表中的输入，选「尚未核实」 | 返回逐项核对结果 |
| 对照原图后改为「已逐项核实包装」 | 返回冲突报告和待审双语草稿，草稿按 500 mL、单件、橙色填写 |
| 删除包装件数，仍选已核实 | 只返回报告，标出缺项 |
| 包装有两种不同的容量 | 交给人先确定商品变体 |

六个节点包括开始、JS 核对、条件分支、JS 生成草稿与两个输出。没有模型节点，不会自动调用任何外部接口。工作流执行位置由所用 Dify 实例决定。选项是操作者声明，无法替代采购或品控签字。

使用 DSL 0.3.1。已用本地脚本核验节点、连线、变量以及两段实际 JS。12 条记录各跑两种确认状态，10 次附草稿、14 次只给核对报告。未在 Dify 云端做导入验证。不同实例的代码沙箱或导入版本可能不同。参见 [Dify 导入说明](https://docs.dify.ai/en/cloud/use-dify/workspace/export-import-apps) 和 [代码节点](https://docs.dify.ai/en/self-host/use-dify/nodes/code)。

### 2. 给智能助手的 Skill 与本地脚本

[技能目录](skills/labelproof-review/) 内含 SKILL.md、调用说明与独立规则副本。支持 Agent Skills 的客户端可以按自身说明加载整个 labelproof-review 目录。也可只用 Node.js 20+，在仓库或解压目录根部执行以下命令验证样例，无需安装 SDK。

~~~sh
node projects/labelproof/tools/smoke.cjs
~~~

[review.cjs](skills/labelproof-review/scripts/review.cjs) 从标准输入读取一个对象或 1–100 个对象的数组，均含 sku、label、title 三个字符串。输出 JSON，含状态、两侧证据和待复核标志。脚本不自动生成标题。

### 3. 给智能体的本地 MCP 服务

Python 3.11+ 和 Node.js 20+，建议在虚拟环境中运行。以下命令以项目或工具包根目录为工作目录。

~~~sh
python -m pip install -r projects/labelproof/mcp/requirements.txt
python projects/labelproof/mcp/check.py
~~~

[客户端测试](mcp/check.py) 使用 [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk)，通过标准输入输出启动 [server.py](mcp/server.py)，完成协议握手、工具发现、单条与批量调用、异常输入验证。测试结束后退出，不监听网络端口。

客户端选择 stdio 传输，command 为已安装依赖的 Python 可执行文件绝对路径，args 为上面 server.py 的绝对路径组成的数组。确保该环境的 PATH 中有 node。

| 工具 | 调用参数 | 返回值 |
| --- | --- | --- |
| review_bottle_listing | 一条 sku、label、title | 逐项核对结果与原句 |
| review_bottle_batch | rows 数组，最多 100 条，sku 不重复 | totals 及 results |

工具均只读。工具进程本身不联网，宿主模型或 Dify 实例是否保留输入需另行确认。拒绝空批次、重复 SKU、超过 100 条或缺少必要文字的请求。

## 防止三个入口得出不同结论

[浏览器核对规则](../../docs/labelproof/core.js) 是共同来源。修改后同步复制到 skills/labelproof-review/scripts/rules.cjs，重建工作流，运行 MCP、Skill 和工作流测试，最后再打包。

~~~sh
python -m pip install PyYAML==6.0.5
python projects/labelproof/tools/build_workflow.py
python projects/labelproof/tools/check_workflow.py
node projects/labelproof/tools/smoke.cjs
python projects/labelproof/mcp/check.py
python projects/labelproof/tools/build_kit.py
~~~

重建工作流需要源码目录中的 core.js，运行已导出的工作流不需要项目目录。
