# BadgerPlan / CourseOptimizer

面向 UW–Madison 学生的个人定制版 DARS + 四年选课规划器：覆盖全部本科专业，支持双专业重合课程优化、新生 / 转学生、自选毕业学期、拖拽换学期实时校验，并整合 Madgrades 成绩分布和 Rate My Professors 教授评分。

> BadgerPlan 不是 UW–Madison 官方产品，不能替代 DARS 或 academic advisor。正式选课前请以 DARS、Course Search & Enroll 和你的 advisor 为准。

## 功能

| 功能 | 说明 |
|---|---|
| 全部专业 | 262 个项目（204 个本科专业 + 58 个 named option），要求从 UW Guide 2026–27 解析 |
| 结构化要求 | 每个专业解析成要求块：全部必修 / 任选 N 门 / N 学分 / 学科编号规则（如“15 credits of A A E 200+”）/ 选一个 emphasis |
| 学院 & 通识要求 | L&S BA/BS/BM、工程、CALS、商学院 BBA、教育、SoHE、护理、药学；新版 Core GenEd（Summer 2026 起）与旧版 Gen Ed 自动按入学时间切换 |
| 先修关系 | 7,830 门课的 AND/OR 先修树：placement、年级（junior standing）、同学期 co-requisite、“Not open to students with credit for …” 互斥课 |
| 双专业 | 优先选择两个专业都能算的课；显示共享课程和节省学分；“Double major” 页按重合度给第一专业排序推荐第二专业 |
| 新生 / 转学生 | 起始学期、毕业学期、AP/IB/转学分（映射到 UW 课程或仅学分）、入学前第一个大学学期（决定 Gen Ed 版本） |
| Transcript 导入 | 上传 PDF/TXT/CSV/TSV/JSON 或粘贴课程记录；先匹配本地 UW 目录并人工复核，再转入 prior credit；原文件不持久化、不发送到第三方 |
| 拖拽规划 | 课程卡片可跨学期拖动或用 ⋯ 菜单移动/固定/删除；每次移动后端重新校验先修、开课季节、学分上限、互斥课，并刷新 audit |
| DARS 式审计 | 每个要求显示 已完成 / 已计划 / 部分 / 缺失；缺失块直接列出可选课程一键加入；解析置信度低的块标记 “verify” 并链接 Guide |
| Madgrades | 8,536 门课的历史成绩分布（累计 + 最近 10 学期 GPA 走势），课程卡片显示平均 GPA，可选 “GPA-friendly” 规划偏好 |
| RMP | 2,195 位授课教师的评分 / 难度 / would-take-again / 评价数（只存汇总，不存评论），附 RMP 链接 |
| 开课季节 | 由 5 年开课记录推断 Fall / Spring / Summer 和频率 |
| 保存 | 本地 SQLite 保存方案、浏览器自动保存草稿、导出/导入 JSON、打印 |

## 快速开始

```bash
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/init_db.py         # 从 data/snapshot/*.json.gz 生成 data/badgerplan.db（约 2 秒，无需联网）
python -m uvicorn web_app:app --app-dir src --host 127.0.0.1 --port 8501
```

打开 <http://127.0.0.1:8501>。

下学期真实课表（section、时间、教室、余座）：在能访问 public.enroll.wisc.edu 的电脑上运行时，BadgerPlan 会按课程实时获取并缓存到 `data/enroll/cache/`；也可以一次性保存整个学期：

```bash
python scripts/fetch_enroll.py --term 1274     # Spring 2027 全部课程的 section（约 6 千次请求，十几分钟）
python scripts/fetch_enroll.py --offered-only   # 只更新每学期开课列表和 add/drop 日期（几秒）
```

离线使用时设置 `BADGERPLAN_OFFLINE=1`，只用已保存的快照。

测试：

```bash
python -m unittest discover -s tests -v
node --test tests/js/*.mjs
for f in web/static/*.js; do node --check "$f"; done      # PowerShell: Get-ChildItem web/static/*.js | % { node --check $_ }
python scripts/validate_discovery.py                      # 检查实验室数据的来源、日期和课程代码
```

`requirements.txt` 已包含 `httpx`（API 测试需要它，缺少时测试会直接失败而不是跳过）。GitHub Actions（`.github/workflows/ci.yml`）在每次 push 和 PR 上运行同样的 Python / JS 测试。

## 部署成公开网站

仓库自带 `Dockerfile` 和 Render 的 `render.yaml`：

1. 把代码推到 GitHub。
2. 在 [Render](https://render.com) 用 GitHub 登录 → **New → Blueprint** → 选这个仓库 → **Apply**（免费档，不需要信用卡）。
3. 几分钟后得到 `https://badgerplan-xxxx.onrender.com`。之后每次 push 到 main 都会自动重新部署。

公开模式（`BADGERPLAN_PUBLIC=1`）下，保存的方案只存在每个访问者自己的浏览器里，服务器不保存任何人的方案或成绩单；下学期课表由服务器实时向 Course Search & Enroll 查询。免费档闲置 15 分钟后会休眠，下一次打开需要等约半分钟唤醒。其他 Docker 平台（Fly.io、Railway）用同一个 Dockerfile 即可，平台会通过 `PORT` 环境变量指定端口。

## 架构

```text
data/
  snapshot/badgerplan-2026-27.json.gz   # 已提交的规范化目录快照（4 MB，可 diff）
  enroll/<term>.json.gz                 # Course Search & Enroll 学期快照：学期日期、各 session 的 add/drop 截止日、开课列表、section
  academic_dates.json                   # 注册处公布的选课预约时间（按年级）与年级学分线
  discovery.json                        # 手工核验的实验室、院系、Lab–课程关系与加入途径（每条带来源和核验日期）
  badgerplan.db                         # 本地生成的 SQLite（git 忽略）
  raw/                                  # 原始抓取数据（git 忽略，可由脚本重建）
scripts/
  scrape_uw_guide.py     # 抓 UW Guide：全部课程 + 全部本科专业要求 + named options
  fetch_uwcourses.py     # 下载 uw-coursemap-data（Madgrades 历史 + RMP 汇总）
  build_snapshot.py      # 原始数据 → 规范化快照（解析要求、先修、开课季节、成绩、教师）
  init_db.py             # 快照 → SQLite
  fetch_enroll.py        # Course Search & Enroll → data/enroll/<term>.json.gz
  build_campus_map.py    # 首页校园地图数据
  fill_descriptions.py   # 补全旧快照中被截断的课程描述
  validate_discovery.py  # 检查 discovery.json：来源、日期、课程代码是否在目录里，并报告超过 90 天未核验的条目
src/
  ingest/
    codes.py             # 课程代码规范化；交叉列名（COMP SCI/MATH 240）别名
    guide_parser.py      # Guide 要求表 → 要求块（all / choose / credits / pattern / variants）
    designations.py      # Course Designation → 标签（comm_a, ethnic, hum, ge_ha …）
    uwcm.py              # Madgrades 分布、开课历史、RMP 汇总
  requisites.py          # 先修文本解析器 + 三值求值 + 最短先修链
  degree_rules.py        # 大学 / 学院层级学位要求（手工编码，附 Guide 链接）
  audit.py               # DARS 式审计（专业内一课一块；双专业间允许共享）
  planner.py             # 选课 + 先修展开 + gen-ed 填充 + 排学期 + 校验
  analysis.py            # 第二专业重合度排名
  catalog_db.py          # SQLite schema 与查询
  transcript.py          # Transcript 文本 → 本地课程目录的保守匹配（导入前复核）
  web_app.py             # Starlette API + 可扩展的分组 discovery search
  discovery.py           # 实验室索引：组织层级、课程关系、搜索；启动时校验来源与日期
  live_events.py         # today.wisc.edu 活动的按需查询 + 5 分钟缓存（失败时返回 stale / unavailable）
  enroll.py              # Enroll 学期数据：快照读取、开课确认（三值）、section 解析、实时查询 + 缓存
  timeline.py            # 选课预约窗口 + add/drop 截止日 → 个人化时间线
web/static/              # 无构建步骤的前端（index.html / styles.css / app.js / campus-map.json）
  transcript.js          # 浏览器内读取成绩单（PDF 用 vendor/pdfjs），只把课号发给服务器
  schedule.js            # 下学期课表求解 + .ics 导出
  labs.js                # 实验室列表 / 详情 / 课程页“相关实验室”的纯函数模板（Node 可测试）
  saved.js               # 收藏的 Lab / 活动：读写 localStorage、toggle、Undo、合并、过期清理，以及实验室联系状态（纯函数）
  opportunities.js       # Opportunities 页：加入实验室、其他途径、与你的计划相关的实验室、活动
  guides.js              # 四篇准备指南（找实验室 / 学生岗位含义 / 简历 / 面试）：左图右文，每步带 UW 官方来源，插图是内联 SVG
tests/                   # 90 个 Python 单元 / 集成测试 + 68 个 JS 测试（CI 每次 push 运行）
legacy/                  # hackathon 原型（Java optimizer、Streamlit、旧静态页）
```

### 数据库表

`courses` · `course_aliases` · `course_tags` · `course_prereqs` · `grade_distributions` · `instructors` · `course_instructors` · `programs` · `requirement_blocks` · `requirement_slots` · `requirement_options` · `saved_plans` · `sources` · `meta`

例：哪些专业要求 COMP SCI 400？

```sql
SELECT DISTINCT p.name FROM requirement_options o
JOIN requirement_slots s ON s.id = o.slot_id
JOIN requirement_blocks b ON b.id = s.block_id
JOIN programs p ON p.id = b.program_id
WHERE o.course_code = 'COMP SCI 400' AND b.section = 'major';
```

### API

| Method | Path | 用途 |
|---|---|---|
| GET | `/api/meta` | 目录年份、统计、数据来源、标签名称 |
| GET | `/api/search?q=` | 首页统一搜索；返回带 `type/label/results` 的实体分组，未来可追加 labs/events 而不改首页结构 |
| GET | `/api/labs` · `/api/labs/{id}` | 实验室列表（可按 q / topic / professor / org / area 过滤）与详情（含相关课程及理由） |
| GET | `/api/faculty` | 教师卡片（可按 q / program / tag 过滤）；返回 `programs`（各名单的来源与核验日期）和 `people` |
| GET | `/api/opportunities` | 全校范围的研究入口（如 URS，带核验日期）；各实验室的加入链接随 `/api/labs` 返回 |
| GET | `/api/events?q=` | 按关键词实时查询 today.wisc.edu 活动；`status` 为 live / stale / unavailable；`ends_at` 只在日历公布了结束时间时才有值 |
| GET | `/api/programs` · `/api/programs/{id}` | 专业列表 / 要求树 |
| GET | `/api/programs/{id}/second-majors` | 双专业重合排名 |
| GET | `/api/courses?q=&tag=` · `/api/courses/{code}` | 搜索 / 课程详情（成绩、教师、先修树、解锁课程、计入哪些专业） |
| POST | `/api/plan/generate` | 生成方案 |
| POST | `/api/plan/validate` | 校验用户编辑后的方案并返回完整 audit；`offerings` 标出已确认在已发布课表上的课 |
| POST | `/api/catalog/resolve` | 浏览器读成绩单后只发送课号猜测（如 `["COMP SCI 400","SCI 400"]`），返回目录课程；成绩不离开浏览器 |
| POST | `/api/transcript/parse` | 旧版服务器端解析（保留兼容） |
| GET | `/api/terms` | Enroll 学期：上课起止、常规 session 的 add / 无 DR 退课 / 退课 / 修改截止日 |
| GET | `/api/terms/{term}/sections?codes=` | 每门课的 section、时间、教室、余座（快照 → 缓存 → 实时） |
| GET | `/api/timeline?standing=` | 个人化关键日期：本年级的选课预约窗口 + add/drop 截止日（带来源） |
| GET/POST/DELETE | `/api/plans` · `/api/plans/{id}` | 保存的方案 |

## 更新数据（每学年一次）

```bash
python scripts/scrape_uw_guide.py      # → data/raw/guide/
python scripts/fetch_uwcourses.py      # → data/raw/uwcm/（约 215 MB，可断点续传）
python scripts/build_snapshot.py       # → data/snapshot/badgerplan-2026-27.json.gz
python scripts/init_db.py --force
python scripts/build_campus_map.py     # → web/static/campus-map.json（首页校园地图，Spring 2026 一周课表）
```

旧快照的课程描述曾被截断在 600 字符；`python scripts/fill_descriptions.py` 会从 uw-coursemap-data 补全（只在开头一致时替换），之后再运行 `init_db.py --force`。

## 数据来源与可信度

| 数据 | 来源 | 用法 |
|---|---|---|
| 专业要求、课程、学分、designation、先修文本 | [UW–Madison Guide](https://guide.wisc.edu/) 2026–27（官方） | 硬约束 |
| 成绩分布、学期历史、授课教师 | [Madgrades](https://madgrades.com/)，经 [uw-coursemap-data](https://github.com/twangodev/uw-coursemap-data)（MIT，uwcourses.com 的数据） | 软参考 / 排序偏好 |
| 教师评分 | Rate My Professors 汇总（同上来源） | 只显示汇总 + 链接，不存评论 |
| 开课季节 | 由最近 5 年成绩记录推断 | 排课约束（无记录时允许 Fall/Spring 并提示） |

**Madgrades API**：不需要单独申请 token —— 上述开源仓库已包含全部 Madgrades 历史分布。`src/integrations/madgrades.py` 保留为可选的官方 API 客户端。

### 已知限制

- 要求解析是启发式的：137 个专业高置信、92 个中等、24 个低（结构复杂，如音乐表演、亚洲语言各语种路线），9 个没有固定要求（Individual Major 等）或内容在 named option 页面。低置信的块在界面上标 “verify”。
- 回归测试：对 253 个可解析专业逐一自动生成四年方案，169 个专业要求满足 ≥ 90%，147 个 100%。
- 语言单元（高中外语）、GPA / residence、honors、“最多 N 学分可重复计算”这类规则需要在 audit 里手动勾选或以 DARS 为准。
- 双专业共享学分上限因学院而异，目前只显示共享量，不自动封顶。
- Transcript PDF 必须包含可选择的文字；扫描件需要先 OCR。课程匹配与学分值只是规划辅助，最终转入结果仍以 DARS / 官方 credit evaluation 为准。

### Labs / Events

首页搜索消费统一的 `groups[]` 结果：课程、教授、专业、实验室（`src/discovery.py`）和实时活动（`src/live_events.py`）。课程页会显示相关实验室，实验室页会列出相关课程及理由；这些关系只是“相关主题”，不是先修要求。

实验室数据放在 `data/discovery.json`，每个 lab 必须有简介、官方来源链接、核验日期和一个领域（`field`，取自文件顶部的 `fields` 列表，Labs 页按领域分组并可筛选），每条课程关系必须有理由。新增实验室的来源是院系官方的 research groups 页面（目前读过 CS 和 Physics），招募状态一律是 unknown，除非官方页面写明。修改后运行：

```bash
python scripts/validate_discovery.py                 # 结构、来源、日期、课程代码
python scripts/validate_discovery.py --strict --max-age-days 60   # 把过期条目也当作错误
```

可以在 Lab 页和活动列表里收藏 Lab / 活动（Opportunities 页的 Saved 区集中查看，支持 Undo），并把活动导出成 `.ics` 加入日历。收藏只保存在本浏览器的 localStorage，导出计划 JSON 时会一起带上；活动保存的是快照，结束后第二天自动移除。

### 实验室联系记录

已收藏的实验室在 Opportunities 页的 Saved 区有状态（Interested → Emailed → Followed up → Meeting set → Joined / Declined）和备注。改状态会记下当天（Madison 时区）的日期；状态是 Emailed 并且满 7 天没有变化时，会提示 “Follow up”，并排在最前面。备注只在输入完成时保存，不会打断输入。状态和备注存在本浏览器的 localStorage，随计划 JSON 导出导入（导入时已有的状态优先，只给还没有状态的实验室补上）。数据是简单的 `{id, status, updated, note}`，以后接 AI 助手（查教授论文、人脉）时可以直接读取。

### 申请追踪表格

`/opportunities/tracker` 把所有已收藏的实验室做成一张表（实验室、领域、状态、最近变化日期、距今天数、备注、官网），状态和备注直接在表里改，改完立即保存；同一浏览器的其他标签页会自动同步。收藏的实验室会自动出现在表里，不用另外导入；教授自己网站上的实验室可以在表下方手动添加（只接受 https 链接）。“Download CSV” 导出的文件可以用 Excel 或 Google Sheets 打开，以 `=`、`+`、`-`、`@` 开头的单元格会加前导撇号，避免被当成公式执行。数据只存在本浏览器里；表格不会自动同步到 Google Sheets，需要时重新导出 CSV。

### 实验室领域

每个实验室有一个主领域（`field`）。领域重叠时可以加 `also_fields`（其他领域的 id 列表），按任一领域筛选都能找到它，列表仍然只显示在主领域下。CS 不拆成多个大类，CS 内部的方向用 area 标签表示。目前领域：计算机、物理与天文、健康与医学影像、电子与计算机工程、生物医学工程、统计与数据科学、数学、食品科学、生物化学。化学、遗传学、神经科学、动物与乳品科学、心理学的官方页面只有“怎么找实验室”的说明，没有可读取的实验室名单，所以只在 Opportunities 页放了入口链接。心理学系只有一份“哪些实验室在招本科生”的表格，没有可读取的实验室名单，所以只放了官方入口链接（Opportunities 页），没有逐个录入。

### 教师卡片

`/discover/faculty` 列出 CS、ECE、遗传学、化学、神经科学、动物与乳品科学、心理学、统计、物理、生物医学工程、食品与营养科学、生物化学十三个名单里的教师（共 572 位，含数学），每张卡片有首字母头像、所在系、研究方向、标签，以及指向系里个人主页的链接；顶部是两行常驻的筛选条（没有 hover 菜单，手机和键盘都能用）：第一行是系，选中一个系后第二行展开它的研究领域（超过 8 个时有 More），再点一次取消；点卡片上的标签也一样。搜索框和筛选可以叠加，下面显示结果数和可以单独移除的筛选标签。没有筛选时每个系先显示 12 张，可以 Show all。卡片里名字就是系里主页的链接，标签最多显示 3 个。配色用学校品牌色（Badger Red #C5050C、Dark Red #9B0000、Light Gray #E1E5E7、Black #121212，来自 brand.wisc.edu），红色只用在选中的筛选和链接上。CS、ECE、化学、神经科学、动物与乳品科学、统计、物理、生物医学工程的卡片只显示领域标签，食品与营养科学和生物化学再多一行系里写的研究摘要，遗传学再多一行系里写的研究关键词，心理学多一行系里写的实验室名称并带实验室网站链接。数据来自各系官方页面，用内置浏览器读取：CS 来自 research groups 页（人名和所属研究组），ECE 来自 8 个研究方向页的 faculty advisors，遗传学来自 PhD mentors 页（人名、所在系、一行研究方向）；化学来自 8 个 division 页（分组即标签，一个人可以在几个组里）；神经科学来自 Neuroscience Training Program 的 5 个研究方向页（这是研究生培养项目的导师名单，不在任何方向页里的导师没收）；动物与乳品科学来自系的 people 页，标签是职称里写的方向，职称里没有方向的人没收；心理学来自系的 faculty 页，带各人自己列出的实验室名和网站，标签是 5 个研究领域，没有领域的人没收；统计来自系的 Research Interests 页（只收页面上有研究方向一行的现任教师，标签是那一行里的短语）；物理来自研究页的 17 个领域（也在教师页上的才收）；生物医学工程来自 7 个研究方向页的 core faculty；食品与营养科学来自系的 research faculty 页和各人主页上的一行研究方向（主页上的招生状态每学期变，不抄）；生物化学来自系 faculty 页和它的 13 个研究领域筛选，一个人可以属于很多领域，所以标签数上限放宽到 14。数学来自系的教师名单页，每人个人页顶部有系里标注的一个 specialization，就是标签（没有标注的新教师和 affiliated 教授没收，一人只有一个标签）；统计另外补了个人页里有 Research interests 文字的 9 位；食品与营养科学的第一个标签区分 Food Science 和 Nutritional Sciences，招生状态不抄，请看个人主页。标签只来自这些页面本身：CS 和 ECE 用研究组或方向名；遗传学用关键词规则从那一行研究方向里匹配（例如含 “plant” 记为 Plants），匹配不到时用所在系名。研究方向文字不是自己写的，页面上没有的就不写。

**不存放教授的照片**，也不链接照片地址：卡片用首字母头像，照片、论文和联系方式在系里的个人页，点链接就能看到。数据校验会拒绝 `photo`、`image` 一类的字段。个人或实验室网站只在 https 且来自官方页面时才加（现在还没有加）。同一个人在两个系都有名单时（如 Kassem Fawaz）会出现两张卡片。

### 主题标签和“Start research”入门页

教师卡片有两层分类：第一层是系里自己的研究方向，第二层是跨系的 8 个主题（ML and AI、Neuroscience、Imaging and Optics、Computational Biology、Quantum、Microbes、Health and Medicine、Sustainability and Energy）。主题不存进 `discovery.json`，也不是人工判断：`src/discovery.py` 里的 `FACULTY_THEMES` 是一组关键词，只有当这个人自己的标签或研究方向文字里出现关键词时才算（和遗传学的关键词规则同一思路），所以每个主题都能追溯到系里页面上的原话。`/api/faculty` 多了 `theme` 参数，返回的每个人带 `themes`，响应里还有各主题人数。教师页在系和研究领域下面多了一行主题筛选，可以和系、领域、搜索叠加。

`/discover/research`（导航里的 Start research）是给第一次接触科研的本科生看的入门页：为什么做科研（6 点）、怎么开始（6 步，左图右文）、按系浏览的方向（每个系一个图标卡，显示人数和最常见的 3 个研究领域）、按主题浏览。为什么做科研和开始的步骤是用自己的话改写的 [WISCIENCE Guide to Undergraduate Research](https://wiscience.wisc.edu/resources/undergrad-resources/guide-to-undergraduate-research/)（CC BY-NC 4.0）和已有的 “Find a research lab” 指南，页面里没有任何截止日期、薪资或职位，也不放人物照片；图标和插图都是原创的线条图。

页面后来加了两部分带直达链接的内容：**Meet people**（教授、做科研的同学、LinkedIn、Badger Bridge、邮件、讲座和活动、顾问，另附一份可改写的邮件骨架）和 **Programs and funding**（本科科研项目、Hilldale、Holstrom、本科生研讨会）。每张卡的链接都来自读过的学校官方页面（UW Academic and Career Advising、SuccessWorks、WISCIENCE、research.wisc.edu、Wisconsin Alumni Association、UW 活动日历）；每个系的方向卡还链到该系官网名单。页面只给链接，不写日期、金额或空缺，资格和时间以官方页面为准。

### 准备指南（学生岗位与研究机会）

BadgerPlan 不收录实验室招聘或学生岗位。Opportunities 页顶部的“Get ready to apply”链到官方 UW Student Jobs 列表，并提供四篇指南（`/opportunities/guides/<slug>`：`find-a-lab`、`student-jobs`、`resume`、`interview`）。内容在 `web/static/guides.js`，是对 UW 官方页面的转述（不是引文），每一步都带来源链接，页面底部写明最后核对日期；改内容时要同步更新 `GUIDES_CHECKED`，`tests/js/guides.test.mjs` 会检查每步有 https 来源、插图存在、站内链接可达。数据来源的核查结论见 `docs/P1_SOURCE_AUDIT.md`。

还没有做的部分（Student Jobs、研究机会的申请截止日期）见 [docs/UNIVERSAL_DISCOVERY_PLAN.md](docs/UNIVERSAL_DISCOVERY_PLAN.md) 的实施进度。当前版本不会展示没有真实数据的空入口。

更详细的审计与路线见 [docs/ANALYSIS.md](docs/ANALYSIS.md)。
