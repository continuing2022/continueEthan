// Full text for the resume reader. The portfolio cards use shorter summaries.
export const resumeDetails = {
  email: '1545620489@qq.com',
  website: 'https://continuing2022.github.io/continueEthan/',
  weigou: [
    ['H5 宿主架构重构', '负责将 Kotlin/JS 实现的 H5 容器迁移至原生 JavaScript + Webpack，构建“共享渲染核心—页面 Bundle—JS 宿主”三层架构；迁移网络、路由、媒体、IM 等桥接模块，统一 Module、Component、Prop 注册机制，封装 Kotlin/JS 回调及嵌套数据转换，保留共享业务能力，提升 Web 侧独立迭代与工程化优化能力。'],
    ['SPA 路由', '基于 History API 实现 Kuikly 单页导航，为各页面维护独立 DOM 容器和渲染委托器，支持前进回退、页面恢复及最多三个页面实例的缓存；通过 pause/resume/detach 管理生命周期，修复全局事件持有旧委托器导致的切页事件错发。'],
    ['微信小程序包体积优化', '参与共享版与专享版小程序的包体积治理，基于 Taro 2 和 Webpack，启用 Babel 辅助函数复用，在构建期隔离微购与种草的产品依赖，将部分 UI 组件和低频 JS 工具迁入分包并按需加载，配套跨包组件占位和 CI 体积校验。优化后，共享版主包下降 11.15%（202.9 KB）、整包下降 7.35%（1,585 KB）；专享版主包下降 7.06%（138.4 KB）、整包下降 7.41%。'],
    ['页面分包与按需加载优化', '针对全局公共包体积过大、无关依赖进入首屏的问题，设计 runtime / foundation / shared / entry 分层加载方案；开发 Webpack 插件，基于入口依赖图生成 Manifest，实现页面资源按需加载，并通过加载去重及 contenthash 优化缓存复用。优化后，本地开发环境典型页面 JS 体积减少约 24%–68%，沙盒环境减少约 25%–83%，其中新增仓库页面由 9.89 MB 降至 1.65 MB，降幅达 83.32%。'],
    ['AI Code Review 智能代码审查系统', '基于 Node.js、Fastify 和工蜂 Webhook 构建自动化代码审查流程，实现 MR 变更获取、AI 审查、报告生成及飞书通知；引入红线规则、专家 Skills 和项目知识库三层上下文机制，结合 LLM Tool Calling 实现关联源码与业务知识的按需获取，增强跨文件风险识别能力；通过 Nacos 实现模型及多项目审查策略的动态配置，支持 H5、小程序、Kuikly 等多端项目接入，为研发质量管控与自动化合并提供支持。'],
  ],
  hikvision: [
    ['ID 卡编辑器引擎', '基于 interact.js 构建可视化拖拽引擎，封装 Drag/Resize 行为层，支持字段排序、定位与尺寸调整；通过 modifiers + 二次边界保护机制实现强约束布局控制；采用配置驱动渲染（Schema → Render）模式解耦字段配置与展示逻辑，增强系统可扩展性与可维护性。'],
    ['大文件上传引擎', '封装可复用上传引擎模块，抽象分片策略、并发调度器与重试机制；采用 Web Worker + 分片 Hash 校验实现非阻塞式处理；基于 IndexedDB 构建本地断点缓存系统，支持页面刷新后自动恢复上传状态；实现基于 Promise.race 的动态并发池控制算法，结合指数退避重试策略提升异常网络环境下的稳定性。'],
    ['跨版本功能迁移', '基于 Vue3 响应式 Proxy 机制重构数据流，拆解大体量组件为领域化子模块，封装基础 UI 与业务抽象层组件，统一 Props/Emits 规范；将原有 deep watch 全量依赖追踪改造为精细化字段监听与按需触发机制，降低渲染开销与副作用风险。'],
  ],
  jiawei: [
    ['组件化与复用', '针对 5 种节点类型重复代码率高（>60%）、多处同步改动等问题主导重构；将表单列结构抽离为 Columns Schema 配置文件，数据驱动渲染替代模板堆叠，通过 condition 控制显隐，render/slot 扩展特殊逻辑；filter/map 动态生成差异化列配置，结合分页器与 computed 缓存优化列表渲染性能；统一采用 Props 注入 + Emit 上报构建单向数据流，针对 Vue2 响应式局限使用 $set 触发视图更新。'],
    ['问题诊断与 Bug 修复', '运用 Chrome DevTools 断点调试与性能分析，定位修复数据渲染异常、交互逻辑错乱、状态不同步等核心问题；封装自定义指令 v-lazy 优化懒加载时序；基于 SSE 构建实时数据同步机制替代 localStorage 轮询；引入 AbortController 统一管理请求生命周期，主动取消请求，提升系统稳定性。'],
  ],
  foliora: [
    ['全栈流式对话', '前端基于 Fetch 封装 POST SSE 客户端，通过流式 UTF-8 解码和缓冲区重组处理分片、多事件合并及多行 data。后端实现有界写入队列与 drain 背压，将断连和超时信号传递给模型调用，并保留已生成的正文和消息终态。'],
    ['多轮上下文与会话体验', '使用 LangGraph MemorySaver 管理会话运行状态，按 Token 阈值压缩历史，并在 MySQL 持久化摘要及其覆盖边界。运行状态缺失时，从摘要和边界后的历史消息恢复上下文。前端按会话维护草稿、流式消息与滚动位置，通过游标分页和滚动补偿保持历史消息的阅读位置。'],
    ['多模态附件与存储一致性', '实现图片粘贴、上传进度和预览，支持视觉模型识图和文档追问。后端使用私有 OSS 存储原文件，在 MySQL 事务内绑定附件与消息。删除会话时将对象清理任务一并写入数据库，支持 OSS 删除失败后重试。'],
    ['认证与并发续签', '实现 JWT 和 HttpOnly Cookie 双 Token 登录，前端合并并发刷新，并通过 Web Locks 协调同源标签页。后端在 MySQL 事务内轮换 Refresh Token，根据并发窗口区分重复刷新与重放，并通过会话版本在改密或检测到重放时撤销旧凭据。'],
  ],
  strengths: [
    ['前端框架', '熟练使用 Vue2、Vue3、React 及其生态 Pinia、Vuex、Redux、Element Plus、React Hooks。'],
    ['工程化与性能优化', '熟悉前端工程化流程，掌握 Webpack 配置与优化，了解浏览器渲染原理及性能优化手段。'],
    ['数据交互与异步编程', '熟练运用 axios 进行 HTTP 接口请求，熟悉 Promise 异步模式及 async/await 语法糖。'],
    ['跨端与移动端适配', '了解 uni-app、Kuikly 跨端框架，具备 H5、taro、小程序开发经验，以及移动端适配方案。'],
    ['后端能力', '熟练使用Java、SpringBoot、express、Redis、Mysql等后端技术'],
    ['算法', '掌握数组、链表、栈、队列、树、图等基础数据结构，掌握贪心、动态规划、背包问题等算法'],
    ['AI Agent 开发', '具备大模型应用开发能力，了解使用 LangChain、LlamaIndex 框架构建智能 Agent，掌握 RAG 检索增强生成、流式输出、多轮对话等核心功能开发。'],
  ],
} as const
