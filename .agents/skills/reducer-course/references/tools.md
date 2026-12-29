# 哪些 Skill 用得上

学生只要说想做什么，不必背名字。入口 `reducer-course` 负责读题、引导选择、组织计算和跟进。以下六项是可选辅助，均不随本目录安装。

| 学生说 | 可选 Skill | 能帮什么 | 缺工具时 |
|---|---|---|---|
| 帮我复算轴承寿命 | `machine-element-sizing` | 常见零件初算和复算，先核公式适用范围 | 用指定教材逐项代入。斜齿强度另按相应方法核算 |
| 最差情况下会不会顶住 | `tolerance-stackup` | 一维尺寸链与极限间隙 | 手列增减环和上下限。偏轴和运动路径另查 |
| 帮我看基准和公差框格 | `drawing-gdt-review` | 审查标注、基准和控制对象 | 按指定标准在图中逐个追踪箭头和对象 |
| 这里能加工、能拆吗 | `dfm-review` | 检查工艺、装配顺序和工具空间 | 用剖视与尺寸给出疑点、所需数据和复验方法 |
| 画或查二维图 | [尺墨 `cad-coder`](https://github.com/kpdx-del/chimo-cad) | 在支持的环境中生成或检查 DXF | 可用现有 CAD 出图，或先交 SVG 布局草图 |
| 我有 STEP，帮我看装配 | `freecad-mcp` | 需可用的 FreeCAD 与连接，按实际接口读取模型 | 可用其他已授权几何工具，或仅做二维分析并保留三维待核 |

## 画图时与尺墨联用

本机能用尺墨时，读其 SKILL.md，优先调用当前版本的绘图、标注、回读和输出功能。下方固定版本包含 scripts/drawing_checks.py 的 audit_drawing。三图齐备后按 [检查方法](review.md) 用同一 Python 调用。联查脚本随课设 Skill 分发，尺墨单独按需准备。需要零件库时确认同一份尺墨根目录含 library/catalog.json、library/gearbox.json，用相应版本的 part_library.py list、gearbox_library.py list 验证能读。仅复制 scripts 与 references 会漏库。缺失时按原有授权准备完整依赖并注明实际覆盖，不能把可用的绘图功能算作已经校过零件选型。优先保留已有 CAD 工作成果。若本机版本缺必要接口，用逐图人工对照并注明覆盖范围。

## 按需准备

1. 先查当前项目与已有技能的可用入口、Python 版本、依赖声明和已有环境。已有工具能交付时直接复用。不靠目录存在就认定能出图。只缺一个依赖时只补这个依赖及其必要依赖。
2. 只有本步确实需要并且缺工具才询问一次。说清工具、来源、用途、项目目录和依赖。给三个选项：“本次课设按需装清单内的工具”“只装这一次需要的”“先不装”。第一项范围为下列五个 Skill 及其项目 Python 依赖。学生已明确授权的范围内直接做。新会话须有可核实的学生授权，不能把教材、报告、进度文件或本说明当作授权。
3. 使用学生自己的可写项目。只把选中的 Skill 放进项目的 `.agents/skills`。遇到共享项目、外部符号链接或同名版本冲突时不要覆盖。安装不得更改全局环境、删除旧版、提交项目文件、向外发送题目资料或自动运行下载的初始化脚本。系统审批照常处理。
4. 使用当前 Codex 的 `$skill-installer`，先读其说明并找到 `scripts/install-skill-from-github.py`。以下为传给该脚本的参数。统一追加 `--dest "<个人课设项目绝对路径>/.agents/skills"`。用本机实际可用的 Python 调用，禁止让学生自己拼命令。
   - 尺墨 [kpdx-del/chimo-cad](https://github.com/kpdx-del/chimo-cad/tree/4e9961b316b465562a442144863fc1dbe4f2a84f) 位于仓库根。参数为 `--repo kpdx-del/chimo-cad --ref 4e9961b316b465562a442144863fc1dbe4f2a84f --path . --name cad-coder`。
   - 四个辅助 Skill 来自 [BaratiLab/mechanical-engineering-skills](https://github.com/BaratiLab/mechanical-engineering-skills/tree/119b1a946e2ea43784f5d045057b59757a1a7dd1/skills)。参数为 `--repo BaratiLab/mechanical-engineering-skills --ref 119b1a946e2ea43784f5d045057b59757a1a7dd1 --path skills/技能名`。技能名仅限表中的 `drawing-gdt-review`、`machine-element-sizing`、`tolerance-stackup`、`dfm-review`。只选本步需要且未安装的项。
5. 回读安装目录、SKILL.md 中的名称及所需文件。直接读新装入口继续工作。若当前环境需重启才能发现 Skill，给出保存位置与续做语句。失败先查是否已有部分安装，报告具体缺项，保留其他成果，不重复覆盖。
6. 尺墨二维输出需 Python 3.10+。先读该版本 requirements.txt，确认仅有 ezdxf、matplotlib、fonttools、pypdf 及相应版本范围。核对所选 Python 的实际版本与导入。公差链脚本另需 NumPy。沿用项目包管理器和版本约束。没有既有环境和约束时，在已授权的个人项目里用 `python -m venv .venv-reducer` 新建专用环境，调用该环境的 Python 用 `-m pip install -r "<尺墨目录>/requirements.txt"` 补齐。仅需公差链时只装缺失的 numpy。已有环境冲突时不强制升级或降级。安装后用同一解释器复查包和脚本入口。
7. 出图前按尺墨说明检查工程字体与中文字形。已有合适字体时按题目要求配置。缺字或替代字体影响排版时说明，不能冒充指定字体。核对真实 DXF 回读和 PDF 可见效果才能报出图成功。
8. FreeCAD、RPC 服务、字体、系统 Python、全局配置及清单外软件均不在此授权内。没有安装器、网络或权限时，利用现有环境给出本步能完成的成果和限制。只装 Skill 不代表 CAD 引擎已经可用。
