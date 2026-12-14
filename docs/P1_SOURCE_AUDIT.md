# P1 数据来源审计（Student Jobs 与研究机会）

日期：2026-12-13  
对应计划：[UNIVERSAL_DISCOVERY_PLAN.md](UNIVERSAL_DISCOVERY_PLAN.md) 第 9 节“实施前应完成 source audit”

## 方法与局限

- 通过网页搜索和网页摘要读取各站点，**不是原始 HTML**。开发环境的网络白名单访问不到这些站点，所以没有写任何解析器，也没有验证过选择器。
- 没有打开具体岗位的详情页：一次尝试打开岗位详情链接时，返回的仍是列表页，所以**详情页有哪些字段尚未验证**。
- 下面“未发现”的意思是“在读到的页面里没有看到”，不是“站点一定没有”。

## 1. Student Jobs（studentjobs.hr.wisc.edu，入口 studentjobs.wisc.edu）

| 项目 | 结果 |
|---|---|
| robots.txt | 只有一个 `User-agent: *` 块，32 条 `Disallow`，全部是 admin、uat、staging、ci 等内部目录；没有 `Allow`、`Crawl-delay`、`Sitemap`。列表页本身没有被禁止 |
| 列表页结构 | 两个表（Search results / Current opportunities），每行 6 个字段：Position（链到岗位页）、Division/Organization、Department、Salary/Wage Range、Job Type、Closes。第二个表多一行 summary |
| 规模与分页 | 每页 20 条，“More Jobs 194”链到 `?page=2&page-items=20`；194 可能是总数，页面没有明说 |
| 过滤器 | 远程性（All Remote / Not Remote / Partially Remote）、Job Type（5 种）、约 27 个类别、8 个 outcomes |
| 数据接口 | 没有 RSS、JSON 或 API。只有邮件 Job Alerts（带 reCAPTCHA） |
| 使用条款 | 页面没有针对列表数据的 terms-of-use；页脚只链接 UW 隐私声明 |

字段可用性（按计划“缺失值不能推断”的规则）：

| 字段 | 状态 |
|---|---|
| 标题、雇主、部门、薪资、岗位类型、截止日期 | 列表里有明确标签 |
| 每周工时 | 只在部分岗位的自由文本里（如“10-20 hours”）。**多数岗位没有** → 显示 unknown |
| Work-study | 岗位类型能区分（Local Work Study 等）；UW 官方 FAQ 另说明校内按小时计酬的 student help 岗位都符合 work-study。不要把别的类型推断成 work-study |
| 地点 | 只在部分自由文本里 → unknown |
| 资格 / 技能要求 | 列表页没有 → unknown，不能根据标题推断 |

岗位类型含义（来自 UW 官方导航指南）：UW Student Jobs（校内学生小时工）、Local Student Jobs（校外）、UW Student Assistant（研究生岗位，如 TA/RA）、Local Work Study。**UW Student Assistant 是研究生岗位，不应出现在本科生的 Student Jobs 结果里，或至少要默认过滤**。

未决问题：

1. **授权**：站点没有声明数据可否被第三方抓取和再展示。计划要求“官方或获得授权的数据源”，官方来源是满足的，“获得授权”目前没有。
2. **稳定性**：没有 API，页面结构变化会让解析器失效。
3. 解析器必须用真实 HTML 开发和测试，目前做不到。

## 2. 研究机会

| 项目 | 官方页面读到的内容 | 当前周期截止日期 |
|---|---|---|
| Undergraduate Research Scholars（URS） | 2026–27 申请 2026-05-01 开放，优先截止 07-19，最终截止 08-21；面向一二年级；需要每周三 5:30–6:30pm 研讨课，每学期约 4–6 小时/周。报酬或学分页面未说明，页面也没有直接的申请链接 | 已过期；下一轮日期未公布 |
| Hilldale / Holstrom / Sophomore Research Fellowships | 在 awards.advising.wisc.edu 和 research.wisc.edu 有项目页。研究总览页没有写截止日期和金额。搜到的日期都是往年的（如 2018、2020、2024、2025） | **未公布**（只有往年日期） |
| Wisconsin Idea Fellowships | 年度奖项；总览页没有金额和截止日期 | 未公布 |
| Summer Research Opportunity Program（SROP） | 研究生院页面写明 2026 年申请已关闭 | 已关闭 |
| Undergraduate Research Opportunities in Science | WISCIENCE 的资源汇编，不是项目 | 不适用 |

要点：这些项目按学年循环，**官方页面通常不给当前周期的机器可读截止日期**，常见的是往年日期或没有日期。

## 3. 对 P1 的影响

1. **截止日期筛选和 `.ics` 导出对研究机会几乎没有数据可用**。按计划规则，deadline 必须允许 `unknown`，不能猜；往年日期不能当作当前日期。
2. 研究机会适合做成**少量人工维护的“项目”条目**：名称、资格、报酬（有就写）、申请入口、来源、核验日期、周期年份；deadline 默认 unknown，并写明“上一轮日期”。
3. Student Jobs 才有真正的截止日期、薪资和类型，但前提是解决上面的授权和解析问题。
4. 与数据无关、可先做的部分：Opportunity 的状态（Saved / Planning to apply / Applied）及其随计划 JSON 导出导入、带稳定 UID 和来源链接的截止日期 `.ics`、deadline 为 unknown 或已过期的显示规则。

## 4. 决定（2026-12-13）

按用户的方向：**学生岗位不抓取，直接跳转学校官方页面，下方给准备建议；实验室需要自己搜，只给搜索方法。** 因此：

- 没有写任何岗位或研究项目的解析器，上面的授权和稳定性问题不再阻塞。
- 在 Opportunities 页加入四篇指南（找实验室、学生岗位含义、简历、面试），左图右文，每一步附 UW 官方来源，见 `web/static/guides.js`。
- 指南来自对官方页面的转述。这些页面是通过搜索摘要读到的，没有逐页完整打开，所以每篇指南的底部都提示“以来源为准”，核对日期记在 `GUIDES_CHECKED`。
- 数据依赖项（岗位筛选、已截止隐藏、截止日期 `.ics`）暂缓；取得授权或确认某个来源有稳定数据后再做。

## 5. 实验室数据来源（2026-12-14）

| 来源 | 结果 | 用法 |
|---|---|---|
| Research at UW–Madison（原 Wisconsin Discovery Portal，`wisc.discovery.academicanalytics.com`） | 页面是动态渲染的，读到的文字里没有研究者或实验室数据，也没看到使用条款、API 或下载说明。校方 2021 年的公告说它的数据来自 Academic Analytics 和 CrossRef | **不抓取**；作为搜索入口链接给学生（已在“找实验室”指南里）。将来 AI 助手如果要用，需要先确认授权 |
| 学校和学院的本科研究页（research.wisc.edu、工程学院、WISCIENCE、统计系） | 列的是项目、方法和目录，**没有实验室名单**；统计系页面有一份“正在找本科生的教师”表格，但在 Google 表格里，没有读取 | 只作为指南的来源 |
| 院系的 research groups 页面 | CS（15 个方向，大部分有官网链接）和 Physics（按领域列出各组及主页）有名单，两页都没有说明哪些组在招本科生 | **实验室数据的主来源**：逐个核对后加入，来源写在每条记录里，招募状态记为 unknown |
| 教授个人网站 / 实验室官网 | 每个实验室自己的页面，格式各不相同 | 只记录链接，招募信息以实验室页面为准；以后可以按需逐个核对 |
| ECE 研究页（engineering.wisc.edu 的 ECE research 页） | 列出 8 个研究方向和 10 个研究中心及链接 | 取其中 5 个中心作为实验室条目（WEMPEC、PSERC、MOCVD 实验室、MRSEC、WCNT），WQI 加为 ECE 的第二领域 |
| BME 的 Biomedical Imaging and Optics 页 | 列出 LOCI、MERI、Forward BIO 等机构及链接；教授只链到院系目录，没有各自的实验室网站 | 取 LOCI、MERI、Forward BIO；教授名字只在页面写明的地方使用（LOCI：Kevin Eliceiri） |
| 统计系的 collaborative network 页 | 列出合作项目，没有本科实验室名单 | 只取 Data Science Institute 一条 |
| 数学系 research-for-students 页和 MXM 本科生页 | 点名了 MXM（每学期的本科生研究项目）和 Madison Applied Mathematics Laboratory | 两个都收为实验室条目 |
| 食品科学系 Sensory Analysis Laboratory 页 | 一个提供感官评价服务并参与研究项目的实验室 | 收为条目；是否接收本科生页面没写，状态 unknown |
| 生物化学系教师页（biochem.wisc.edu/faculty/） | 名单是动态加载的，抓取工具只读到“Loading…”；用内置浏览器打开后读到 26 位教授及各自的研究方向，再读每人的个人页，其中 13 位带 “Lab Website” 链接 | 这 13 个实验室收为条目（教授名、研究方向的转述、实验室网址来自系里个人页）；Senes 实验室的链接是 http，不符合数据规则，网址暂用系里个人页；Grant 的链接指向 Morgridge 的个人页而不是实验室网站，没收。实验室自己的网站没有逐个打开核对 |
| 化学、遗传学、神经科学、动物与乳品科学系的本科研究页 | 都是“怎么找实验室”的说明，没有读到可点名的实验室名单（神经科学训练项目只有研究生项目） | 只加官方入口链接，不录入实验室；其中名单是动态页面的，可以像生物化学一样用浏览器读 |
| 心理学系本科研究页 | 实验室名单是一份表格（哪些在招本科生、怎么申请），页面里读不到内容 | 只记链接，不录入实验室 |

| CS research groups 页、ECE 的 8 个研究方向页、遗传学 PhD mentors 页（教师卡片） | CS 页的名单是动态加载的，用内置浏览器读到 58 位教师及各自所属研究组；ECE 8 个方向页各列出 faculty advisors；遗传学页列出 84 位导师（所在系和一行研究方向），其中 Gluck-Thaler 没有研究方向文字，没收 | 收为教师卡片（`faculty`）：方向和标签只来自这些页面；每人链接系里的个人页，不存放也不链接照片；ECE 目录页（directory.engr.wisc.edu）上有照片地址和只属于非常规教师的研究兴趣文字，没有用。个人和实验室网站没有逐个核对，所以暂时不放 |

| 化学、神经科学、动物与乳品科学、心理学的教师页（教师卡片） | 化学：faculty 页有 8 个 division 子页，各自列出教师，共 58 位；神经科学：NTP 的 Faculty Trainers 页 102 人，5 个研究方向页里有 71 人；动物与乳品科学：people 页（需点 Next Page）faculty 31 人，职称里写了方向的 23 人；心理学：faculty 页 36 人带实验室名和网站，5 个研究领域页给出领域，34 人有领域 | 收为教师卡片。没有方向信息的人（化学的 Remucal、Weeks、Yesilköy 和名单里的 affiliate / emeriti，动物与乳品科学里职称没写方向的 8 人，心理学的 Bennett、Jolink，神经科学没有方向页的 31 人）没收。化学 Boydston 的个人页链接是系里的 faculty-template 占位页，改用系的 faculty 页；Otten 的名字页面上多了一个 t，按正确拼写写。神经科学名单是研究生培养项目的导师，不是本科生找实验室的名单，卡片页的说明里已写明 |
| 统计、物理、生物医学工程、食品与营养科学、生物化学的教师页（教师卡片） | 统计：Research Interests 页给 19 位现任教师一行研究方向，另 9 位在个人页的 Research interests 里有文字（共 28 位，其余 8 位两处都没有）；物理：研究页按 17 个领域列教师，和教师页对照后 50 人；BME：系网站 7 个研究方向页的 core faculty，23 人；食品与营养科学：research faculty 页 20 人，每人主页有一行研究方向；生物化学：faculty 页 27 人，13 个研究领域筛选，每人有一行研究摘要 | 收为教师卡片。没收：统计里没有研究方向一行的现任教师和 teaching faculty；物理研究页里出现但教师页上没有的人（可能是荣休）；BME 的附属教师和 teaching faculty；食品与营养科学主页上的招生状态（每学期变，不抄）。数学：名单页 62 人，名单页没有方向，逐个读了个人页（每页一次，间隔不到一秒），46 人有系里标注的 specialization 收为标签，其余 16 位（新教师、affiliated）没有，没收；研究领域 wiki 在另一个域名，条款没读，没用 |

这一轮新增 22 个实验室（Physics 11 个，CS 2 个，ECE 5 个，BME 3 个，Statistics 1 个），都只写了官方页面上有的内容；Physics 和 CS 页面上教授只有姓氏，所以 `professors` 留空，没有用记忆补全；只有 LOCI 的页面写明了全名，就填了这一个。
