# BadgerPlan 统一发现与学术机会规划

状态：P0 已完成并逐条核对（见“实施进度”）；P1 已确定“链接官方来源 + 准备指南”的路线并完成指南部分，Student Jobs / Research Opportunity 的数据实体仍未开始；P2 尚未开始  
更新日期：2026-12-13（P0 验收标准已逐条核对）

## 实施进度（2026-12-13）

| P0 项 | 状态 |
|---|---|
| 一级导航 Plan / Discover / Opportunities，Discover 下有 Labs | 已完成 |
| 主页统一搜索返回 Course 与 Lab，并追加实时 Event（today.wisc.edu） | 已完成 |
| 课程页“相关实验室”，实验室页“相关课程”及理由、来源与核验日期 | 已完成 |
| Opportunities 页：加入实验室的官方途径、其他研究入口、与你的计划相关的实验室、相关活动 | 已完成 |
| 实验室数据质量检查（`scripts/validate_discovery.py` 与 `tests/test_discovery.py`） | 已完成 |
| 收藏 Lab / Event：Lab 页和活动行的 Save、Opportunities 页的 Saved 区、刷新后保留、Undo；随计划 JSON 导出 / 导入 | 已完成（只存在本浏览器；活动是快照，结束后第二天自动移除） |
| Event 的 `.ics` 导出（活动行和 Saved 区的 Add to calendar） | 已完成；申请截止日期的导出要等 Research Opportunity 数据（P1） |
| 其余 P0 验收标准 | 已逐条核对，见下表 |

### P0 验收标准逐条核对（2026-12-13）

| 验收标准 | 结果 | 说明 |
|---|---|---|
| 同一查询返回 Course、Lab、Event 三类真实结果 | 通过，有一处未验证 | Course / Lab 来自 `/api/search`，Event 来自 `/api/events`。开发环境访问不到 today.wisc.edu，只用模拟数据验证了渲染和失败降级，没有对真实接口跑过 |
| 只有一个清晰的一级导航层，当前区域有文字和 active 状态 | 通过，有一处未验证 | 一级导航 Home / Plan / Discover / Opportunities，当前项有 `active` 和 `aria-current="page"`。手机上的实际外观没有在真机上看过 |
| 旧 `/explore/*` 重定向保留查询参数；返回恢复筛选和滚动位置 | 通过 | 重定向保留参数；筛选在 URL 里；滚动位置按历史条目记录，返回和刷新后恢复（本次新增） |
| 每个 Course–Lab 关系显示理由与来源 | 通过（本次补上） | 之前只显示“related topic”徽章。现在课程页和 Lab 页都显示理由、可信度和来源链接 |
| 区分 prerequisite / recommended / related | 通过 | 现有数据只有 related topic，页面显示类型并声明“不是先修要求”。需要其他类型时必须先有核验过的数据 |
| 收藏 Lab / Event，刷新后保留，可 Undo | 通过 | |
| Event `.ics` 能被常见日历客户端读取 | 通过，有一处未验证 | 用独立的 iCalendar 解析库验证了 UTC 时间、转义、折行的中文标题、全天多日活动。没有在 Apple / Google / Outlook 里实际导入过 |
| 无结果、过期、取消、缺时间、数据不确定都有可操作说明 | 部分通过 | 无结果、日历不可用、列表过期（stale）、Lab 和加入页超过 90 天未核验、日期缺失都有说明。日历接口没有“取消”字段，无法检测，页面提示去活动页核对。**上游缺开始时间的活动会被直接丢弃，页面没有提示** |
| 键盘可完成搜索、打开结果、收藏和导出日历 | 通过（本次修复两个问题） | 之前搜索结果在失焦 180ms 后关闭，且实时活动到达时会重画列表导致焦点丢失。现在方向键可在结果间移动，Esc 回到输入框；收藏和导出是原生按钮 |

结论：P0 可以视为完成，剩下的是一处缺口（缺开始时间的活动被静默丢弃）和三处需要真实环境才能确认的项目（真实活动接口、手机外观、真实日历客户端）。

下文是 2026-12-08 写下的原始方案，保持不变。

## 1. 决策摘要

BadgerPlan 的下一步不应是给 `Lab`、`Event` 再增加两个互不相干的导航页，而应把产品扩展成一个以学生计划为上下文的 UW 学术关系网络：

- **Course** 告诉学生可以学什么，以及它如何满足学位和准备未来机会。
- **Professor** 连接课程、研究方向、实验室和活动。
- **Major** 连接学位要求、课程路径和相关研究方向。
- **Lab** 说明研究什么、由谁带领、需要什么准备、目前有哪些机会。
- **Research Opportunity** 说明学生可以申请什么、何时申请、需要哪些技能和课程。
- **Student Job** 说明学生可以在校内做什么工作、需要哪些技能、时间投入和申请期限。
- **Event** 说明何时何地可以参与，并能直接进入学生日历。

核心产品承诺从“查到一个对象”升级为：

> **发现一个方向，理解它与自己的关系，并把下一步放进计划。**

第一阶段应以一个小而完整的纵向切片为目标：主页统一搜索能同时返回 Courses、Labs、Events；课程详情能解释相关 Lab；Lab 详情能解释推荐准备课程；用户能收藏 Lab/Event，并把 Event 或申请截止日期导出到日历。Student Jobs 使用相同的 Opportunity 基础能力在 P1 接入，而不是再建立一套孤立产品。

## 2. 当前基础与数据边界

### 已有、可以复用

| 能力 | 当前实现 | 下一步用途 |
|---|---|---|
| 统一搜索 | `GET /api/search?q=` 已按 `groups` 返回 Course、Professor、Major | 在保持响应结构的前提下加入 Lab、Research Opportunity、Student Job、Event |
| 课程详情 | 课程、先修树、成绩、教师、开课历史、专业计入关系 | 增加“相关实验室”和“为什么相关” |
| 教授详情 | 教师历史授课、汇总评价信息 | 增加 Lab、Research Opportunity、Event 关系 |
| 专业详情 | 结构化要求块与置信度 | 增加相关研究方向，不把推断当成官方要求 |
| 当前计划上下文 | 已修课程、计划课程、专业、学期、审计结果 | 判断学生对 Lab/Opportunity 的准备情况 |
| 浏览器持久化 | 公开站点已有 `localStorage` 草稿和保存方案 | P0 先保存收藏和状态，不要求账户系统 |
| 日历导出 | 课程 section 与关键日期已有 `.ics` 生成能力 | 复用为 Event 和 Opportunity deadline 的日历导出 |
| 来源与置信度 | 课程、专业要求已有来源与置信度表达 | 所有新关系也必须记录来源、更新时间和可信度 |

### 当前没有，不能伪造

当前数据库没有以下结构化数据：

- Lab 名称、简介、研究方向、负责人、成员、网站和招募状态；
- Research Opportunity 的职位类型、资格、技能、申请链接和截止日期；
- Student Job 的雇主、工作类别、工时、薪资、work-study 资格、地点、申请链接和截止日期；
- Event 的时间、地点、主办方、线上链接和取消/变更状态；
- Course 与 Lab 之间经过核验的关系；
- Lab 推荐课程及其理由；
- Professor 与 Lab 的正式隶属关系；
- 跨对象共用的 Topic / Skill 分类体系。

在这些数据进入受控数据管道前，界面不应显示虚构的推荐、匹配度或“适合你”分数。

## 3. 产品信息架构

### 导航问题

上一版 `Home / Plan / Explore` 看似简洁，但 `Explore` 同时承担课程目录、人物目录、专业目录、Labs、Research Opportunities 和 Events，层级过宽。它把“浏览对象”和“完成任务”混在一起：寻找课程是在理解学术路径，寻找工作或申请机会是在采取行动，两者不应塞进同一个万能菜单。

同时，`Saved & opportunities` 放在 Plan 内是合理的，但如果没有独立的 Opportunities 入口，学生必须先知道某项内容已经被收藏，才能理解从哪里寻找它，发现性不足。

### 推荐顶层导航：按学生任务组织

```text
Home
Plan
  Degree plan
  Degree audit
  Double major
  Saved & applications
Discover
  All
  Courses
  People
  Majors
  Labs
Opportunities
  Research opportunities
  Student jobs
  Events
```

实际桌面顶栏建议为：

```text
[BadgerPlan]   Plan   Discover   Opportunities           [Search UW…]  [Saved]
```

- 品牌标志返回 Home，因此不需要再占一个 `Home` 文字项。
- `Plan` 回答“我需要完成什么、何时完成”。
- `Discover` 回答“UW 有什么课程、专业、教授和研究方向”。
- `Opportunities` 回答“我现在可以申请、参加或工作的事项”。
- 全局 Search 始终可达，但不与一级导航争夺视觉层级。
- Saved 是一个有文字标签的 utility action；进入后落在 `Plan → Saved & applications`。

顶层依据学生任务，而不是依据数据库表命名。Course、Professor、Major、Lab 是 Discover 的对象范围；Research Opportunity、Student Job、Event 是 Opportunities 的行动范围。它们仍然全部参与首页统一搜索。

### 二级导航与响应式规则

- 桌面端：进入 `Plan`、`Discover` 或 `Opportunities` 后，在页面标题下使用稳定的二级 tab/本地导航；不要同时再出现同层级 sidebar。
- 移动端：底部只保留 `Home / Plan / Discover / Opportunities` 四个顶层入口；二级范围在页面内部切换。
- 当前顶层和二级位置都必须有文字与可见 active state，不能只靠图标或 UW 红色。
- Course、Lab、Job 等详情页使用 breadcrumb；返回搜索结果时恢复原查询、筛选和滚动位置。
- 深层页面都有稳定 URL，便于收藏、分享和未来通知跳转。

`Saved & applications` 仍属于 Plan，因为它表达的是“我接下来准备做什么”。`Opportunities` 是发现入口；`Saved & applications` 是个人进度入口，两者职责不同，不是重复导航。

### 不采用的结构

- 不在首页放七张相同的圆角功能卡片；这会弱化对象之间的关系，并形成通用 AI/SaaS 仪表盘感。
- 不为每种对象复制一套完全不同的搜索体验。
- 不把 Labs、Jobs 和 Events 放进与 Degree Plan 无关的内容孤岛。
- 不把所有对象都堆进一个超长 `Explore` 下拉菜单。
- 不以“匹配百分比”替代可解释的课程、技能、截止日期和来源证据。

### 首页结构

首页继续以一个主要搜索/行动表面为中心：

```text
What are you looking for at UW?
[ CS 400, machine learning, robotics lab, student job, seminar... ]

Courses
  COMP SCI 532 — Matrix Methods in Machine Learning       View · Add to plan

Labs
  Example Lab — Machine learning, accessibility           Save · View preparation

Student jobs
  Example Assistant — 10 hr/week · Apply by Dec 18        Save · View job

Events
  Example Seminar — Dec 12, 4:00 PM                       Add to calendar
```

结果使用按类型分组的紧凑行，而不是卡片网格。每行必须有：对象类型、标题、1–2 个关键元数据、匹配原因和一个与对象对应的主操作。自动补全保留；无结果时提供纠正建议、相关类别或进入完整搜索的路径，避免死胡同。

## 4. 核心对象与关系模型

```mermaid
graph LR
  Major -->|requires or recommends| Course
  Professor -->|teaches| Course
  Professor -->|leads or affiliates with| Lab
  Lab -->|offers| Opportunity[Research Opportunity]
  Lab -->|may employ| Job[Student Job]
  Lab -->|hosts| Event
  Course -->|builds preparation for| Lab
  Course -->|builds| Skill
  Lab -->|uses| Skill
  Opportunity -->|requires or prefers| Skill
  Job -->|requires or prefers| Skill
  Course -->|may build preparation for| Job
  Event -->|covers| Topic
  Course -->|covers| Topic
  Lab -->|researches| Topic
```

### 共享分类

`Topic` 和 `Skill` 应成为跨对象关系层，而不是分别塞进每张表的自由文本标签。

- Topic 示例：machine learning、human-computer interaction、public health。
- Skill 示例：Python、wet-lab techniques、statistical modeling。
- Department / academic unit 保留为组织维度。

Topic 用于“研究什么”，Skill 用于“需要或培养什么”。二者不能混用。

### 每条关系必须可解释

Course → Lab 或 Lab → Course 关系至少包含：

- `relationship_type`：prerequisite、recommended preparation、related topic、frequently used；
- `rationale`：一句可读说明；
- `source_url` 与 `source_name`；
- `last_verified_at`；
- `confidence`：official、curated、inferred；
- `review_status`：pending、verified、retired。

界面必须用文本标签表达关系性质，不能只靠颜色。`inferred` 关系不得显示成官方先修要求。

## 5. 建议数据模型

以下为新增表的逻辑模型；实际迁移应沿用现有 SQLite 与 `catalog_db.py` 约定。

### 实体表

| 表 | 必要字段 |
|---|---|
| `labs` | `id`, `name`, `summary`, `department`, `website_url`, `recruiting_status`, `source_url`, `last_verified_at` |
| `research_opportunities` | `id`, `lab_id`, `title`, `summary`, `opportunity_type`, `eligibility`, `compensation`, `application_url`, `deadline_at`, `status`, `source_url`, `last_verified_at` |
| `student_jobs` | `id`, `title`, `employer`, `department`, `job_category`, `employment_type`, `work_study_eligible`, `hours_per_week`, `compensation_text`, `location`, `term`, `application_url`, `deadline_at`, `status`, `source_url`, `last_verified_at` |
| `events` | `id`, `title`, `summary`, `event_type`, `starts_at`, `ends_at`, `location`, `online_url`, `organizer`, `source_url`, `last_verified_at`, `status` |
| `topics` | `id`, `name`, `slug` |
| `skills` | `id`, `name`, `slug` |

### 关系表

| 表 | 作用 |
|---|---|
| `lab_professors` | Professor 与 Lab 的负责人/成员/合作关系 |
| `lab_courses` | Lab 推荐或相关课程，带关系类型、理由和来源 |
| `entity_topics` | Course、Lab、Opportunity、Student Job、Event 的 Topic 关系 |
| `entity_skills` | Course 培养、Lab 使用、Opportunity/Student Job 要求的 Skill 关系 |
| `opportunity_courses` | 明确的 required / preferred coursework |
| `job_courses` | Student Job 明确要求或推荐的课程，带理由和来源 |
| `event_entities` | Event 与 Lab、Professor、Course、Major 的主办或相关关系 |

`entity_type + entity_id` 的多态关系在 SQLite 中缺少完整外键保障。若采用通用关系表，导入验证必须检查引用；若优先追求数据库完整性，则按实体类型拆成显式 join 表。P0 建议对高价值关系使用显式表，对 Topic/Skill 使用受测试的通用表。

### 收藏与计划状态

P0 使用一个通用客户端对象：

```json
{
  "entityType": "lab",
  "entityId": "example-lab",
  "status": "saved",
  "note": "Interested in HCI research",
  "savedAt": "2026-12-06T18:00:00Z"
}
```

状态控制在少数可理解的值：

- Lab：`saved`；
- Opportunity：`saved`, `planning-to-apply`, `applied`；
- Student Job：`saved`, `planning-to-apply`, `applied`, `closed`；
- Event：`saved`, `attending`。

先保持浏览器本地存储，并纳入现有计划 JSON 的导入/导出。账户和跨设备同步属于 Future，不能在 P0 为此引入完整身份系统。

## 6. 统一搜索设计

### API 契约

扩展现有接口，不另建主页专用搜索：

```http
GET /api/search?q=machine+learning&types=course,lab,student_job,event&limit=6
```

保持分组响应，并统一结果最小契约：

```json
{
  "type": "lab",
  "id": "example-lab",
  "title": "Example Lab",
  "meta": "Computer Sciences · machine learning",
  "href": "/labs/example-lab",
  "matchReasons": ["Research topic: machine learning"],
  "actions": ["save", "view-preparation"]
}
```

首页只取每组少量结果；中立的 `/search` 页面承接所有类型的完整结果，Discover / Opportunities 页面分别负责本范围的分页、筛选和排序。新类型没有真实数据时不返回空占位卡，也不显示虚假的“Coming soon”结果。

### 排序原则

不要把不同实体的原始分数直接混成一个不可解释的总榜。推荐做法：

1. 先在各实体类型内部排序；
2. `All` 视图按类型分组展示；
3. 顶部可展示少量 exact / strong matches，但必须显示匹配原因；
4. 排序信号按优先级使用：精确课号或名称、标题命中、Topic/Skill 命中、与当前计划的已核验关系、时间有效性；
5. Event 必须降权或排除已结束、取消和数据过期项；Opportunity 与 Student Job 必须明确 deadline 是否已过。

当前计划相关性只能作为次级排序信号，不能隐藏不符合用户既有专业的探索结果。

### 筛选

| 范围 | 首屏筛选 | 展开筛选 |
|---|---|---|
| All | Type、Topic | Department |
| Labs | Research area、Professor、Skill | Department、Recruiting status |
| Research opportunities | Deadline、Skill、Opportunity type | Paid/credit、eligibility、location mode |
| Student jobs | Job category、Deadline、Hours/week | Work-study、Pay、Term、Department、location mode |
| Events | Date、Topic、Event type | Organizer、location/online |

筛选随活动类型渐进展示；不要在 `All` 视图一次呈现所有字段。移动端采用可打开的 Filter 面板，并在关闭后显示活动筛选数量。

## 7. 关键用户流程

### 7.1 首页统一搜索

1. 用户输入课程号、主题、Lab、Student Job 或活动关键词。
2. 自动补全返回分组的 Courses、Professors、Majors、Labs、Research Opportunities、Student Jobs、Events。
3. 用户可以直接执行一个对象专属操作，或进入详情。
4. 搜索结果保留当前 plan context，用于显示“已在计划中”“已完成相关课程”等事实。

### 7.2 从课程发现 Lab

课程详情新增紧凑的 `Related labs` 区域：

| Lab | 关系 | 证据 | 操作 |
|---|---|---|---|
| Example Lab | Recommended preparation | Lab page lists this course | View lab / Save |

不使用无解释的“你可能也喜欢”。如果只有 Topic 推断，应标注 `Related topic` 和 `Inferred`，并与官方/人工核验关系分开。

### 7.3 从 Lab 查看准备路径

Lab 详情按任务顺序组织：

1. Lab 概览：研究方向、所属单位、负责人、官方链接、数据更新时间；
2. `Your preparation`：将推荐课程与用户已完成/已计划课程对照；
3. Recommended courses：紧凑表格显示关系类型、理由、学分和先修；
4. Skills：区分 required、preferred、commonly used；
5. Open opportunities：状态、截止日期、资格和申请入口；
6. Upcoming events：日期、地点与加入日历；
7. Save Lab。

“Your preparation”只陈述可验证事实，例如“2 of 3 recommended courses completed or planned”。它不应宣称用户已具备某项技能，除非数据来源支持。

### 7.4 收藏 Lab 或 Opportunity

- 收藏后立即反馈，并提供 Undo；
- 收藏结果进入 `Plan → Saved & applications`；
- 收藏不会自动把课程塞入学位计划；
- Lab 推荐课程可以逐门 `View` 或 `Add to plan`，每次都显示加入哪个学期；
- Opportunity 可以记录 `planning-to-apply` 和 `applied`，但 P0 不做完整申请管理系统。

### 7.5 Event 加入日历

- 复用现有 `.ics` 下载能力；
- 文件包含标题、开始/结束时间、地点、官方 URL、描述和稳定 UID；
- Opportunity deadline 也可以生成全天日历项；
- 时间、时区或地点不完整时禁用导出并解释缺少什么；
- 活动取消或变更必须在页面上显示状态和最后更新时间。

### 7.6 Student Job 发现与申请计划

1. 用户从 `Opportunities → Student jobs` 或首页统一搜索进入。
2. 结果行优先显示雇主/部门、每周工时、薪资信息（若来源提供）、地点和截止日期。
3. 详情页区分 `required` 与 `preferred` 的技能/课程，并显示来源；不能根据课程标题擅自宣称学生“符合资格”。
4. 用户可以 Save、标记 `Planning to apply` / `Applied`，并把截止日期加入日历。
5. 如果 Job 与 Lab 或 Professor 有明确关系，详情页提供返回研究上下文的链接。
6. 如果结构化工时和地点可靠，未来可在 semester workload 中显示提示，但 Student Job 不作为学分课程进入 timetable。

推荐的 Job 详情顺序：职位概要 → 工时/薪资/地点 → 资格与技能 → 与当前计划的可验证准备情况 → 截止日期与申请入口 → 来源和更新时间。

## 8. 页面与路由计划

| 路由 | 责任 |
|---|---|
| `/search?q=` | 全局完整搜索；跨 Discover 与 Opportunities 返回分组结果 |
| `/discover` | Course、Professor、Major、Lab 的统一发现入口 |
| `/discover/courses` | 保留现有课程发现能力；旧 `/explore` 与 `/explore/courses` 重定向到相应 Discover 路由 |
| `/discover/professors` | 保留教师发现，逐步连接 Lab/Event |
| `/discover/majors` | 保留专业浏览 |
| `/discover/labs` | Lab 专用筛选与列表 |
| `/opportunities` | Research、Student Jobs、Events 的统一行动入口 |
| `/opportunities/research` | Research Opportunity 搜索与截止日期筛选 |
| `/opportunities/jobs` | Student Job 搜索、工时和资格筛选 |
| `/opportunities/events` | Upcoming Events 搜索、日期筛选 |
| `/labs/{id}` | Lab 详情与准备路径 |
| `/research-opportunities/{id}` | Research Opportunity 详情、资格、截止日期和申请入口 |
| `/student-jobs/{id}` | Student Job 详情、工时、资格、截止日期和申请入口 |
| `/events/{id}` | Event 详情、关系和日历操作 |
| `/plan/saved` | 收藏、准备申请、已申请、准备参加的项目和工作 |

列表页以紧凑结果行和表格为主；详情页只在确有独立信息层级时使用 section 容器。避免为每个元数据创建小卡片。

## 9. 数据获取与治理

### 数据来源策略

新数据源必须先经过小范围验证，再扩大抓取。候选来源需要逐一确认使用权限、结构稳定性和更新频率，包括：

- UW 官方部门、研究中心和 Lab 页面；
- UW 官方 Events 数据源或可授权 feed；
- UW 官方或获得授权的 Student Jobs 数据源；
- 教授/实验室官方页面公布的开放机会；
- 人工维护的少量课程—Lab 准备关系。

本计划不假设任何候选来源已经提供稳定 API。实施前应完成 source audit，并把来源注册到现有 `sources` 体系。

### 新数据的最低质量门槛

- 所有对象必须有 canonical URL 和 stable ID；
- Event 必须有时区明确的起止时间；
- Opportunity deadline 必须允许 `unknown`，不能猜日期；
- Student Job 的薪资、work-study、工时和地点只在来源明确提供时展示；缺失值不能由职位类别推断；
- 已关闭或截止的 Job 默认不进入活跃结果，并保留失效原因用于数据审计；
- Lab 招募状态必须带更新时间，过期后显示 `Status not recently verified`；
- Course–Lab 推荐必须有来源或人工审核记录；
- 删除/合并对象时保留 redirect 或 alias，避免收藏失效；
- 每次导入输出新增、更新、失效和无法匹配记录的审计报告。

## 10. 实施优先级

### P0 — 可验证的统一发现纵向切片

目标：让用户从一次搜索完成“发现 → 理解关系 → 保存/加入计划或日历”。

| 类型 | 改动 |
|---|---|
| UX CHANGE | 将主导航重组为 Plan / Discover / Opportunities；首页混合结果；Course → Lab；Lab → preparation courses；收藏；Event 日历导出；清楚显示来源、关系类型和更新时间 |
| FRONTEND CHANGE | 新导航与二级 tab；旧 `/explore/*` 路由重定向；扩展分组搜索渲染；新增 Lab/Event 详情；Plan 内 Saved 区域；复用 Add-to-plan 与 `.ics` 工具 |
| BACKEND CHANGE | 新实体查询与详情 API；扩展 `/api/search`；统一结果 adapter；关系查询 |
| DATA CHANGE | 建立 Lab/Event/Topic/Skill 及关键关系 schema；先导入一个可人工核验的小数据集 |

P0 验收标准：

- 主页同一查询可返回至少 Course、Lab、Event 三类真实结果；
- 桌面和移动端都只呈现一个清晰的一级导航层，当前区域有文字与 active state；
- 旧 Explore 深链重定向后仍能保留查询参数；浏览器返回能恢复筛选和滚动位置；
- 每个 Course–Lab 关系显示理由与来源；
- Lab 页面明确区分 prerequisite、recommended 和 related；
- 用户可以收藏 Lab/Event，刷新后仍存在，并可 Undo；
- Event `.ics` 可被常见日历客户端正确读取；
- 无结果、过期、取消、缺时间和数据不确定状态都有可操作说明；
- 键盘可以完成搜索、打开结果、收藏和导出日历。

### P1 — Research Opportunity、Student Jobs 与申请计划

| 类型 | 改动 |
|---|---|
| UX CHANGE | Research/Job 详情、资格/技能/工时/截止日期筛选、planning-to-apply/applied 状态 |
| FRONTEND CHANGE | Research 与 Job 列表/详情；deadline 加入日历；Saved 视图按状态分组 |
| BACKEND CHANGE | Research Opportunity 与 Student Job API、deadline/status 过滤、失效规则 |
| DATA CHANGE | 结构化机会与工作、资格、技能、工时、薪资、申请 URL、截止日期与来源 |

实验室方向（2026-12-14）：实验室按领域分组并可筛选；数据来自院系官方的 research groups 页面，逐个核对后加入；联系记录（状态、日期、备注、跟进提醒）已实现，并有表格视图 `/opportunities/tracker`（行内编辑、跨标签页同步、CSV 导出、可手动添加不在名单里的实验室）；领域可用 `also_fields` 表示重叠。教师卡片（2026-12-14）：`/discover/faculty` 按系、标签和关键词浏览 CS、ECE、遗传学、化学、神经科学、动物与乳品科学、心理学、统计、物理、生物医学工程、食品与营养科学、生物化学和数学的 572 位教师，卡片只放首字母头像、方向、标签和系里主页链接，不存放照片。教师卡片还有跨系主题（按各人页面上的原文关键词匹配，不存进数据）和入门页 `/discover/research`。后续计划接入 AI 助手，帮助查教授的论文和人脉；现有的实验室 id、教授名字、联系状态和备注就是它的输入，接入前需要先确认论文数据源（如 PubMed、Crossref、OpenAlex）的使用条款，并且 AI 给出的内容必须标明来源和生成方式，不能直接写入 `discovery.json`。

P1 路线调整（2026-12-13，依据 [P1_SOURCE_AUDIT.md](P1_SOURCE_AUDIT.md)）：Student Jobs 官方站没有 API 或数据使用条款，研究项目的当前周期截止日期通常不公布，所以 P1 先不抓取、不再展示岗位，改为跳转官方页面并配四篇准备指南（找实验室、学生岗位含义、简历、面试；已实现，见 `web/static/guides.js`）。下面的验收标准里依赖岗位数据的几项（岗位筛选、已截止隐藏、截止日期 `.ics`）暂缓，直到取得授权或有可用数据；与数据无关的“申请状态”可以先做。

P1 验收标准：

- Student Job 可以通过关键词、类别、工时、work-study、地点和 deadline 筛选；
- 缺失的薪资、工时或资格显示为 unknown，不进行推断；
- 已关闭或已截止 Job 默认不进入活跃结果；
- Save、Planning to apply、Applied 状态刷新后仍存在，并能与计划 JSON 一起导出/导入；
- deadline `.ics` 包含稳定 UID、来源 URL 和正确日期；
- Job 不会被错误地加入课程 timetable 或计入学位学分。

### P2 — 关系网络深化

| 类型 | 改动 |
|---|---|
| UX CHANGE | Professor ↔ Lab、Major ↔ Topic、Event ↔ Course 的可解释浏览路径 |
| FRONTEND CHANGE | 教授和专业详情的关系区域；更完整的 Discover / Opportunities filters |
| BACKEND CHANGE | 跨对象关系查询、搜索索引优化、分页与缓存 |
| DATA CHANGE | 扩展到更多院系；建立 taxonomy 合并和人工审核工具 |

### Future — 账户、提醒与机会管理

- 账户与跨设备收藏同步；
- 截止日期或活动变更提醒；
- advisor/team sharing；
- 更完整的申请跟踪；
- 经授权的个人日历写入；
- 在数据质量足够时提供个性化排序，但继续展示原因并允许关闭。

## 11. 推荐实施顺序

1. **先固定导航与路由契约**：确认 Plan / Discover / Opportunities 的职责、移动端入口、深链和旧 `/explore/*` 重定向；先不制作空页面。
2. **定义实体契约**：确定 Lab/Event/Research Opportunity/Student Job 字段、Topic/Skill 词表、关系类型、来源和失效规则。
3. **建立小型可信数据集**：选择一个院系或 10–20 个 Lab，人工核验 Course 关系和少量 Event。
4. **扩展数据库与查询**：迁移 schema、导入器、质量报告和 detail API。
5. **扩展现有统一搜索**：保持 `groups` 契约，加入类型过滤、匹配原因、全局 `/search` 结果页和各范围的 Discover / Opportunities 页面。
6. **完成 Course ↔ Lab 纵向流程**：从课程进入 Lab，从 Lab 查看准备课程并加入计划。
7. **加入收藏与 Plan 连接**：本地持久化、Undo、JSON 导入/导出、Saved 视图。
8. **完成 Event 流程**：详情、状态、`.ics`、关联 Lab/Course。
9. **加入 Research Opportunity**：资格、技能、deadline 与申请状态。
10. **加入 Student Jobs**：工时、薪资、work-study、地点、deadline 与申请状态；复用 Opportunity 基础能力。
11. **扩大覆盖范围**：只有数据质量报告稳定后，才扩展到更多院系和来源。

每一步都应形成可测试的纵向功能，不先创建大量空页面。

## 12. 测试计划

### 数据测试

- stable ID、canonical URL、关系引用和去重；
- 时区、跨日活动、取消活动、未知 deadline、已关闭 Job；
- 来源缺失、过期记录和 alias 合并；
- Course–Lab 关系的 confidence 与 review status。

### API 测试

- 搜索分组向后兼容；
- `types`、Topic、Skill、Professor、日期、工时、work-study 和 deadline 过滤；
- 过期/取消项目的默认行为；
- 结果的 `matchReasons`、`actions` 与详情路由完整。

### 前端测试

- 键盘自动补全、Escape、焦点返回和 screen-reader label；
- 空结果建议和错误恢复；
- 收藏、Undo、刷新恢复和导入/导出；
- Add-to-plan 不重复加入课程；
- `.ics` 的 UID、时区、日期和链接；
- 桌面紧凑列表与移动端筛选面板。

## 13. 成功指标

不以页面数量作为成功指标。建议跟踪：

- 统一搜索后进入详情或执行操作的比例；
- Course → Lab 与 Lab → Course 的有效转化；
- 收藏后 30 天内再次访问、加入课程、加入日历或进入 Research/Job 申请状态的比例；
- 无结果率和搜索改写率；
- 过期 Event/Opportunity/Student Job 被用户看到的比例，应接近零；
- 关系缺少来源或超过验证周期的比例；
- 键盘和移动端任务完成率。

## 14. 明确不做

P0 不做以下内容：

- 自动替学生申请 Lab 或发送邮件；
- 用历史 GPA、专业或课程列表生成不可解释的“研究适合度”；
- 把收藏 Lab 自动当成学位要求；
- 抓取整个 UW 后再解决数据质量问题；
- 为 Labs/Events/Student Jobs 套用与课程无关的营销卡片模板；
- 在缺少官方/人工证据时声称某课程是 Lab 的 prerequisite；
- 为未来可能需要的功能提前引入账户、通知和复杂权限系统。

## 15. 下一次实现前需要确认的四项产品决定

1. **P0 试点范围**：建议先选一个院系和 10–20 个 Lab，而不是全校同时上线。
2. **数据维护责任**：明确哪些关系由官方来源导入，哪些允许人工编辑，谁负责过期复核。
3. **收藏持久化**：建议 P0 延续浏览器本地保存，并在引入账户前保证 JSON 可导出/导入。
4. **Student Jobs 数据范围**：先确认可合法、稳定使用的数据来源，再决定 P1 覆盖全部校内职位，还是先做与学术部门、Lab 和 research assistant 相关的岗位。

这些决定确认后，即可按第 11 节开始实施，无需重构现有 planner、课程详情或首页搜索协议。
