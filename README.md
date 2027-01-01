# 减速器课设绘图

## 三组减速器图纸与交互复核

[打开图纸复核网页](https://kpdx-del.github.io/reducer-course/) · [九图合订 PDF](docs/01-三组图纸/三组九图.pdf) · [八处画法与国标](docs/八处画法与国标.pdf)

按组下载　[A 组 ZIP](docs/R27-A.zip) · [B 组 ZIP](docs/R27-B.zip) · [C 组 ZIP](docs/R27-C.zip)

每包有装配图、中间齿轮轴和高速级大齿轮各一张，提供 PDF、可编辑 DXF 和三图合订 PDF。下载仓库后可离线打开 `docs/index.html`，对照改图前后，查看装配关系与滑座 B。键与联轴器试算只适用于 C 组所列工况。

图纸供课程评图与识图练习。材料、配合、公差和实际负载要按各自任务书确认。

## 个人课设六图

[在线查看双级斜齿减速器](https://kpdx-del.github.io/reducer-course/个人六图.html) · [六图合订 PDF](docs/personal/JS-六图合订.pdf) · [个人图纸 ZIP](docs/R26-JS.zip)

R26 参考图含总装、三根轴与两个大齿轮。JS-05 左挡肩的公差下限仍需复核，详见网页读图提示。

## 绘图流程

**[按部位看 22 张制图图例](.agents/skills/reducer-course/references/atlas.md)**　[拆盖后哪里留白](.agents/skills/reducer-course/references/atlas.md#a21) · [轮毂和平键](.agents/skills/reducer-course/references/atlas.md#a22) · [齿轮怎么剖](.agents/skills/reducer-course/references/atlas.md#a04) · [轴承与端盖](.agents/skills/reducer-course/references/atlas.md#a06) · [尺寸链](.agents/skills/reducer-course/references/atlas.md#a14) · [键槽断面](.agents/skills/reducer-course/references/atlas.md#a15) · [图框和明细栏](.agents/skills/reducer-course/references/atlas.md#a18)

![过两根轴线的啮合区与放大图](.agents/skills/reducer-course/references/figures/04-mesh.png)

可以直接问 Codex “对照图例 04、05，指出我的两处啮合各要画哪几条线，再把改前改后放大给我看。” 每张图旁都列了黄皮书对应位置、相关国标和检查要点。

[课设 Skill](.agents/skills/reducer-course/SKILL.md) ｜ [画图顺序与黄皮书索引](.agents/skills/reducer-course/references/drawing.md) ｜ [可选绘图与校核工具](.agents/skills/reducer-course/references/tools.md)

整套按任务书交图。常见组合为一张装配图、中间轴和高速级大齿轮各一张。Codex 会用可用的尺墨核对图框、原题数据、轴孔和键槽，另核剖视与实际打印效果。详见 [三张图一起查什么](.agents/skills/reducer-course/references/review.md)。缺少设计依据时先给审阅稿并标出未决项。

想提高零件图质量，可以直接说“先给我看总装、轴、轮三张的整页排法，再放大键槽、啮合、基准和检验表。对照我提供的例图指出还缺什么，改后把原图和新图并排。” 具体见[工作图怎么排、怎么验](.agents/skills/reducer-course/references/workdrawings.md)。Codex 会复核实际 PDF 的画幅和粗细线，区分理论尺寸和可用的检验范围。

已有图纸可以直接说“逐张检查两级啮合、哪些地方要剖、平键和轴向尺寸链，给我改前改后截图”。Codex 会按实际图纸选取检查位置，与尺墨一起回读适用的 DXF，标出仍需人工判断的部位。详见[齿轮怎么剖、尺寸怎么查](.agents/skills/reducer-course/references/sections.md)。

在 Codex 里打开自己的课设文件夹，先发送下面这句安装绘图流程。已安装的同学可跳过。

```text
$skill-installer install https://github.com/kpdx-del/reducer-course/tree/main/.agents/skills/reducer-course
```

安装后若未显示，请重启 Codex。把下面两个示例数字换成自己的，也可以直接发题表照片。

> $reducer-course 拉力 2400 N，带速 1.5 m/s。按黄皮书先画装配草图，参考我提供的学长报告，遇到需要我决定的再问我。

按本题交图单推进装配图、中间轴和高速级大齿轮。其他同学的报告只作绘图参考。仓库不收录教材、个人计算说明书或学生报告。编辑 DXF 和导出 PDF 需要可用的绘图工具，只有两项输入时可先试排示意图。

## 资料怎么给

在 Codex 打开自己的课设文件夹，直接发附件、给出本地路径，或把已有文件放在里面。文件名随意，不用整理成固定格式。建议用个人工作目录，别把教材或报告提交到公开仓库。

- **题目**　先给拉力（N）和带速（m/s），有题表就拍上表头与自己那一行。
- **黄皮书**　《机械设计课程设计》第 3 版。有可用的本地 PDF 就指出位置。纸质书只拍用到的页，保留表头、单位、脚注和页码。换版请说明版次。
- **学长报告**　提供有权使用的 PDF、Word 或清晰照片，可遮住姓名与学号。44 页范例优先给 PDF 第 27、42、43 页。版本不同就找三轴装配简图、总装和零件图。有装配数据表再补。不写报告。

可以只说“资料都在当前目录，你先找”。缺资料时先排无比例草图，后续只问影响定尺寸的那一项。要让 Codex 读到资料，需要在自己的会话或项目中提供，安装 Skill 不会把别人的文件带过来。

## 工具怎么装

第一次要用缺少的工具时，Codex 会说明用途并让你选。你也可以直接说：

> 本次课设允许按需安装工具清单中的尺墨和四个校核 Skill，以及对应的项目内 Python 依赖。只在我的个人课设项目里装，已有的不要重装。

只想先看布局就说“先不装，给我示意草图”。已有尺墨就直接联用。缺少时按授权准备，也可沿用现有 CAD，注明哪些检查尚未完成。审图、算轴承和检查尺寸链分别按需要补。新会话无法确认授权时会再问。系统可能另行提示网络或写入授权。不会自动安装桌面软件、下载字体或启动三维服务。
