# 弈策研习 - 围棋战略复盘 App 原型

这是一个围绕“引擎层 / 知识层 / 讲解层”设计的围棋学习产品原型。当前版本是零依赖静态 Web，包含复盘页、对弈练习页、学习中心，重点展示棋盘复盘、候选点、胜率时间线、知识点命中、教学解释、训练课、免费资料库和历史策略类比。

## 本地运行

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

打开：

```text
http://127.0.0.1:8000/
```

如果本地服务没有启动，也可以直接打开 `D:\codex\index.html`。

## 第一版产品定位

产品名称：弈策研习

一句话：用 AI 引擎评估棋局，用知识库解释棋理，用历史策略帮助记忆，训练围棋能力和战略决策能力。

## 三层架构

引擎层：接入 KataGo 等成熟围棋引擎，产出候选落点、胜率变化、目数变化和变化图。

知识层：把棋谱、定式、手筋、死活、战略和常见错误结构化，形成可检索的知识条目。

讲解层：把引擎结果和知识命中转成用户能读懂的复盘解释，并可选加入历史策略类比。

## 页面

复盘页 `index.html`：

- 顶部：对局信息、引擎配置、重新分析、导出报告。
- 左侧：棋盘、候选点、变化图、播放控制、胜率时间线。
- 右侧：当前手评价、错误解释、最佳点变化、相关知识点、历史策略类比。
- 学习模式：新手讲规则和胜负，中级讲厚薄与先手，高级讲引擎指标和战略。
- 训练课：点击“去训练”后显示对应知识点、练习题和谋略类比。
- 资料库：链接到公开免费围棋学习资料。

对弈页 `play.html`：

- 玩家执黑，电脑执白。
- 使用 9 路教学棋盘，支持点击落子、停一手、重开。
- 自动给出推荐落点、胜率倾向、棋理原因。
- 电脑使用启发式原型算法，优先考虑角、边、连接、攻击弱棋和补强。

学习页 `learn.html`：

- 新手规则：怎么落子、什么是气、怎么提子、怎么胜出。
- 棋理知识：先手、厚薄、手筋、弃子。
- 谋略类比：孙子兵法和三十六计作为记忆辅助。
- 免费参考资料：公开围棋入门网站和百科。

## 后续工程化建议

前端：Next.js + TypeScript，把当前静态页面拆成 `ReviewBoard`、`MoveTimeline`、`ExplanationPanel`、`KnowledgeLinks`。

后端：FastAPI + SQLModel，先实现注册登录、SGF 上传解析、分析任务和报告导出。

任务队列：Celery + Redis，用于调用 KataGo 并写入 `move_evaluations`、`move_variations`。

数据库：PostgreSQL，沿用用户提供的 users、games、game_moves、analysis_runs、move_evaluations、knowledge_items、move_explanations 等表。

小程序版本：保留同一套后端 API，小程序只做复盘页、训练页、报告页和付费入口。

LLM 接入：当前页面用模板模拟“AI 重讲”。正式版建议后端增加 `/generate-explanations`，把当前局面、引擎候选、知识命中、用户等级、是否开启历史类比传给 LLM，再把结果落库到 `move_explanations`。

## 免费参考来源

- British Go Association: An Introduction to Go
- British Go Association: How to Play
- Sensei's Library
- Go Magic
- Go Global: Learn Go for Free

## 商业化节奏

1. 先做“上传 SGF → 自动复盘 → 生成报告”的付费工具。
2. 再做“知识点训练”和“错题本”，提高留存。
3. 最后加入教练端、课程包、团队 workspace 和历史策略专题内容。
