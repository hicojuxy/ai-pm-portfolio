# 三个字段都对，才算一条通过

[交互查看每次输出](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#lab) · [先于首轮结果提交的方案和样本](https://github.com/hicojuxy/ai-pm-portfolio/tree/d18e48bdd0b688fe959ae395ab1ae3d996a8742c/projects/labelproof/evaluation) · [本轮协议](protocol.md) · [返回产品案例](../README.md)

这里分别回答两个问题。第一项用像素输入，判断识别补救是否有用。第二项直接输入文字，判断格式或事实错误会不会让模型输出无法接入。数据均为本项目构造，未用生产图片或真实订单。两个分母不可相加。

## 1　识别不到时，重试哪里？

[24 组标签](labels.json) 通过 [Canvas 脚本](render.js) 画成四种版式，识别器只接收像素。每种策略先取英文 OCR 行，分别抽取单瓶容量、件数和颜色。三项均唯一，相关证据均达到 0.80 且没有范围警告，才算达到检查门槛。分数来自识别引擎，未做概率校准。

| 测试结果 | 只读整图 | 不足时重找文字区 |
| --- | ---: | ---: |
| 达到门槛且三项都对 | 13 / 24 | 17 / 24 |
| 达到门槛但有错误 | 1 / 24 | 1 / 24 |
| 证据不足，无法确认 | 10 / 24 | 6 / 24 |
| 发生区域重试 | 0 | 10 |

**决定保留重试。** I10、I13、I14、I16 由此通过。原先通过的 13 张都保留，未新增高分误读。两次识别都保留证据，若相互矛盾就转人工。两张用于调整字形检测的 AI 样图[另行记录](samples.json)，未进入分母。

**决定保留人工确认。** I21 把 1 PACK 读成 4 PACK，行分数 0.896。第一次已经达到门槛，自动重试没有触发。给这个错误配上一条同样写成 4 件的标题，核对规则反而会显示三项文字相同。[打开 I21 原图](https://hicojuxy.github.io/ai-pm-portfolio/labelproof/#i21) 可手动改成 1 PACK，观察表格从相符变为冲突。已知样例会显示专门的教学提示，未知图片没有这条先验信息。

[完整首轮记录](image-runs.json) 含识别行、坐标、分数、选区及全图和合并后的判断。这个实验只能说明合成版式上的恢复情况。未评估反光、实拍模糊、非英文标签等真实分布。

## 2　提示词 B 好了多少？

相同的 [36 条中英文包装文字](text-set.json) 用 [A、B 两个提示词](prompts.json) 各跑一次，共 [72 次本地请求](model-runs.jsonl)。交替先后顺序。每条输入单独调用，无重试或挑选。12 条常规、12 条缺项、12 条易混。判断目标是能否按约定结构正确表达已有事实，缺项必须填 null。

| 解析口径 | 提示词 | 三项均对 | 结构失败 | 正确结构中无依据填值的字段数 | 正确结构中取值错误的字段数 |
| --- | --- | ---: | ---: | ---: | ---: |
| 预先约定，直接解析 | A | 0 / 36 | 36 | 无有效结构 | 无有效结构 |
| 预先约定，直接解析 | B | 16 / 36 | 11 | 13 | 0 |
| 事后分析，只去外层代码围栏 | A | 17 / 36 | 3 | 23 | 1 |
| 事后分析，只去外层代码围栏 | B | 19 / 36 | 7 | 13 | 1 |

前两列分数以**条**计，最后两列以**字段**计。格式无效不会评为事实正确，也不会被拿去计算填错了几个字段。事后分析只在同一批原始回复上重算，无重试、补键、改值或从说明文字中截取答案。

- A 的严格得分看似为零，去掉外层代码围栏后有 17 条完全正确。接入格式会显著左右这个指标。
- 宽松口径下，B 改对 T11、T14、T16，却把 T09 的 500 mL 写成 500000 mL。缺项组 B 只对 2 / 12。T13 只说明蓝色，B 补出了 125 mL 和 2 件。
- 本次 CPU 运行中，A 和 B 的本地请求中位耗时分别为 1006 和 1895.5 毫秒。只描述同一轮请求，不推算线上吞吐或用户等待。

**产品决定**　两版均触发[预先设定的拒绝条件](protocol.md)。浏览器使用 OCR 和可解释的规格规则，操作者确认后用模板写标题。Qwen 只参与这项离线文字评测。若后续增加结构化输出约束，需另开一轮测试，单独检查缺失、多选与单位换算。

## 复核方法

以下均从仓库根目录执行。只重算分数需要 Python 3.11+，无需下载权重。加 --write 会重建网页使用的 results.js。

~~~sh
python projects/labelproof/evaluation/measure.py
~~~

重新识别需要 Playwright 和 Chromium。首轮使用 Windows 与 Chrome 159.0.8154.113，字体和光栅化会影响读数。仓库已含识别引擎，重跑不用联网。为保护原始记录，采集脚本要求新的文件名。

~~~sh
python -m pip install playwright
python projects/labelproof/evaluation/ocr.py --channel chrome --out new-images.json --pictures new-photos.json
python projects/labelproof/evaluation/measure.py --images new-images.json
~~~

重新运行模型需要 [llama.cpp b6999](https://github.com/ggml-org/llama.cpp/releases/tag/b6999) 的 llama-server 与 [Qwen3-0.6B-GGUF 的 Q8_0 文件](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/blob/23749fefcc72300e3a2ad315e1317431b06b590a/Qwen3-0.6B-Q8_0.gguf)。脚本先校验文件 SHA-256，再短暂启动仅监听 127.0.0.1 的服务。CPU 4 线程，温度 0，种子 42，关闭思考，上限 96 个输出 token。运行环境与计算后端差异可能影响输出。

~~~sh
python projects/labelproof/evaluation/run_model.py --server /path/to/llama-server --model /path/to/Qwen3-0.6B-Q8_0.gguf --out new-runs.jsonl
python projects/labelproof/evaluation/measure.py --text new-runs.jsonl
~~~

[采集程序](run_model.py) · [评分程序](measure.py) · [模型调用结果](model-runs.jsonl) · [图像识别结果](image-runs.json)
