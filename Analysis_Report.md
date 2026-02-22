# 剧本生成分镜提示词系统综合分析报告

## 1. 项目概览与分析总结

本报告对 `Micro-Drama-Skills`、`Toonflow-app`、`huobao-drama` 和 `fenjing` 四个项目进行了深入的代码审查和技术分析。这四个项目代表了分镜提示词生成的不同演进方向：**脚本流程化**、**Agent 交互化**、**服务结构化** 和 **导演中心化**。

| 项目名称 | 技术栈 | 核心架构 | 提示词策略 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **Micro-Drama-Skills** | Python | 分阶段脚本流程 (Phase-based) | 模板字符串替换 + 配置文件 | 个人开发者、快速原型验证、离线批处理 |
| **Toonflow-app** | TypeScript/Node.js | AI Agent 代理体系 (Tool-use) | 动态 System Prompt + 工具调用 (Tools) | 交互式创作工具、SaaS 应用、需要人工介入微调的场景 |
| **huobao-drama** | Go (Golang) | 微服务架构 + 异步任务队列 | 结构化多类型模板 + 国际化 (I18n) | 高并发后端服务、企业级生产环境、对稳定性要求高的系统 |
| **fenjing** | TypeScript/Node.js | 导演中心制 (Director-Centric) | 视频专用提示词 (Seedance) + 贪婪分组 | 视频内容生成、长视频连贯创作、高精度资产控制 |
| **Seedance Skills** | Agent/Python | 纯 Agent 编排 (Agentic Workflow) | 工业化标准流程 (25集/6宫格) + 协议对接 | 标准化短剧生产、批量化媒体生成、自动化提交 |
| **Seedance Optimization** | TypeScript/Trae Skill | 约束驱动开发 (Constraint-Driven) | 动态规划 (Dynamic Planning) + 语义锚定 | 高质量分镜优化、代码级规则强制、动态时长适配 |

---

## 2. 项目详细技术拆解

### 2.1 Micro-Drama-Skills (Base)
**路径**: `D:\cankao\Micro-Drama-Skills`

*   **核心逻辑**: 采用“分阶段”（Phase）处理模式，将复杂的视频生成任务拆解为独立步骤。
    *   **Phase 1**: 剧本 -> 分镜配置 (Storyboard Config)。
    *   **Phase 2**: 分镜配置 -> 图像生成 (Image Generation)。
    *   **Phase 3**: 图像 -> 视频生成 (Video Generation)。
*   **提示词生成机制**:
    *   主要依赖 `generate_media.py` 中的逻辑。
    *   使用硬编码的 Python 字符串模板，结合 JSON 配置文件中的角色和场景信息进行填充。
    *   **上下文处理**: 通过读取 `storyboard_config.json`，将角色 ID (如 `[Role1]`) 映射到具体的 LoRA 或 Prompt 描述。
*   **优缺点**:
    *   ✅ **优点**: 逻辑简单直观，易于修改和调试；完全可控，无随机性（除 AI 生成部分）。
    *   ❌ **缺点**: 缺乏灵活性，难以处理复杂的剧本逻辑；扩展性差，每增加一种逻辑需修改代码。

### 2.2 Toonflow-app
**路径**: `D:\cankao\Toonflow-app`

*   **核心逻辑**: 基于 **AI Agent** 的交互式工作流。核心类 `Storyboard` (`src/agents/storyboard/index.ts`) 定义了一个状态机，管理 `segmentAgent`（分段师）和 `shotAgent`（分镜师）。
*   **架构特点**:
    *   **Tool-use 模式**: Agent 不直接输出文本，而是通过调用工具（`getScript`, `getAssets`, `addShots`, `updateShots`）来执行操作。
    *   **数据驱动 Prompt**: System Prompts 存储在数据库表 `t_prompts` 中，支持动态配置和热更新。
    *   **上下文构建**:
        *   `buildFullContext`: 动态组装 `<环境信息>`（项目、风格）、`<对话历史>` 和 `<当前任务>`。
        *   `getAssets` 工具: 强制 Agent 使用标准化的角色和场景名称，解决一致性问题。
*   **关键代码模式**:
    ```typescript
    // 定义工具供 Agent 调用，通过 Zod Schema 严格约束输出格式
    addShots = tool({
      description: "添加新的分镜...",
      inputSchema: z.object({
        shots: z.array(z.object({
          prompts: z.array(z.string()).describe("镜头提示词数组..."),
          assetsTags: z.array(...) // 关联资产
        }))
      }),
      execute: async ({ shots }) => { ... } // 执行具体业务逻辑
    });
    ```
*   **提示词模板详情 (Codebase Analysis)**:
    通过深度审查 `src/lib/initDB.ts` 和 `src/lib/fixDB.ts`，提取了核心 System Prompts：
    *   **片段分析师 (storyboard-segment)**: 引入了“片段强度判定矩阵”（低/中/高强度），用于精准识别故事中的关键转折点和情感高潮。
    *   **图像提示词优化师 (generateImagePrompts)**: 定义了严格的 Prompt 组合公式，确保生成质量：
        ```
        [景别英文] + [主体原名 + 动作英文] + [道具原名] + [场景原名 + 环境英文描述] + [风格标签] + 8k, ultra HD...
        ```
        特别强调**保留原始中文名称**（如人名、地名），这为后续的 LoRA 触发词或资产一致性匹配提供了关键支持。
*   **优缺点**:
    *   ✅ **优点**: 极高的灵活性，支持用户通过自然语言修改分镜（"把这个镜头改得悲伤一点"）；结构化输出（通过 Zod 保证）；支持流式交互。
    *   ❌ **缺点**: 依赖 LLM 的推理能力，成本较高；响应速度受限于 LLM 生成速度；系统复杂度高。

### 2.3 huobao-drama
**路径**: `D:\cankao\huobao-drama`

*   **核心逻辑**: 强类型的后端服务设计。通过 `FramePromptService` (`application/services/frame_prompt_service.go`) 处理分镜生成请求。
*   **提示词策略**:
    *   **精细化分镜类型**: 将分镜细分为 `FirstFrame` (首帧), `KeyFrame` (关键帧), `LastFrame` (尾帧), `ActionSequence` (动作序列/九宫格)。
    *   **Prompt I18n**: 通过 `PromptI18n` (`application/services/prompt_i18n.go`) 实现中英文提示词模板的动态切换。
    *   **结构化模板**: 针对不同帧类型设计了极度详细的 Prompt 模板（包含 Layout, Visual Anchoring, Action Evolution 等指令）。
*   **关键代码模式**:
    ```go
    // 动作序列生成逻辑
    func (s *FramePromptService) generateActionSequence(...) {
        // 获取专用模板
        systemPrompt := s.promptI18n.GetActionSequenceFramePrompt(dramaStyle)
        // 异步任务处理
        task, _ := s.taskService.CreateTask(...)
        go s.processFramePromptGeneration(...)
    }
    ```
*   **优缺点**:
    *   ✅ **优点**: 性能极高（Go 语言 + 异步任务）；业务逻辑严谨（针对不同镜头类型优化 Prompt）；支持国际化；易于水平扩展。
    *   ❌ **缺点**: 交互性较弱（偏向单向生成）；模板维护成本随着类型增加而增加。

### 2.4 fenjing (Toonflow-Enhanced)
**路径**: `D:\gongzuoliu\fenjing`

*   **核心逻辑**: 在 `Toonflow-app` 的 Agent 架构基础上进行了深度重构，转向 **"导演中心制" (Director-Centric)** 的视频生成工作流。引入了中间层 `DirectorGenerator`，将剧本到分镜的过程拆解为“叙事规划”和“提示词落地”两个独立阶段。
*   **架构升级点**:
    *   **新增导演代理 (Director Agent)**: 位于 `SegmentAgent` 和 `ShotAgent` 之间。负责根据叙事意图（Narrative Intent）估算表演时长，并基于 **Seedance 2.0** 的模型限制（15秒/片段）进行运镜规划。
    *   **贪婪分组算法 (Greedy Grouping)**: `ShotGenerator` 内置算法自动将多个短镜头组合成不超过 15 秒的镜头组（Shot Group），最大化利用视频生成的时长上限。
    *   **严格的阶段控制**: 实施了 "Fragment -> Select -> Grid -> Shot" 的强制状态机流程，禁止跳过步骤。
*   **提示词策略 (Seedance 2.0 Compact Style)**:
    *   **专用格式**: `> **开始-结束秒 [小标题]**：内容描述...`
    *   **台词强制保留**: Prompt 中明确要求 `必须逐字引用剧本中的台词`，解决了 AI 改写导致台词不一致的问题。
    *   **资产锚定**: 强制使用 `@角色名` 和 `@场景名` 语法，确保生成的 Prompt 能被后续系统准确识别并挂载 LoRA。
*   **优缺点**:
    *   ✅ **优点**: 极强的叙事节奏控制力；针对特定视频模型（Seedance）做了深度适配；解决了长视频生成的连贯性问题。
    *   ❌ **缺点**: 工作流僵化（牺牲了 Toonflow 的随意探索性）；系统复杂度显著增加。

### 2.5 Seedance Skills (New Extensions)
**路径**: `D:\cankao\Micro-Drama-Skills\.claude\skills`

*   **核心逻辑**: 基于 Agent 的全流程自动化生产线，由三个核心 Skill 串联而成，实现了从“一句话主题”到“成品视频提交”的端到端自动化。
    *   **Skill 1: produce-anime (导演/编剧)**: 负责顶层规划。它不依赖外部脚本，而是作为一个**纯 Agent 技能**，严格遵循工业化标准（25集 × 30秒），自动生成目录结构、剧本 (`full_script.md`)、角色设定 (`character_bible.md`) 以及每集的分镜配置 (`storyboard_config.json`)。
    *   **Skill 2: generate-media (制作/后期)**: 负责资产落地。它是一个**混合型技能**，Agent 会在项目目录中生成并执行 `generate_media.py`。
        *   **Phase 1**: 解析 `character_bible.md`，调用 Gemini 生成角色三视图（正/侧/特写）。
        *   **Phase 2**: 读取 `storyboard_config.json`，结合角色参考图生成 6 宫格分镜。
        *   **Phase 3**: (可选) 调用 Veo 生成视频。
    *   **Skill 3: submit-anime-project (发行/提交)**: 负责交付。遵循 `seedance-video-task-submit` 协议，读取生成的 `seedance_tasks.json`，批量 POST 到任务系统。

*   **架构特点**:
    *   **标准化的工业结构**: 强制规定了“25集、每集30秒、上下两部各15秒、6宫格分镜”的死格式。这种标准化极大地降低了 Agent 的决策复杂度，提高了生成的一致性。
    *   **配置驱动的视觉风格**: 通过 `.config/visual_styles.json` 注入摄影机参数（如 `Panavision Sphero 65`），实现了“换个配置就是一部新剧”的灵活性。
    *   **协议化对接**: 不再依赖本地复杂的数据库，而是通过标准的 JSON 文件 (`seedance_tasks.json`) 和 HTTP 协议 (`/api/tasks/push`) 与外部系统交互，解耦了生成端和渲染端。

*   **关键代码模式 (Python Script Generation)**:
    `generate-media` 技能的一大特色是 Agent **动态生成代码**。它将 Python 逻辑（API 调用、文件处理）封装在 Prompt 中，运行时写入项目目录。
    ```python
    # Phase 1: 角色参考图生成 (From generate_media.py)
    def generate_character_ref(char_name, char_prompt, output_dir):
        views = [
            {"suffix": "front", "label": "正面全身", "extra": "full body front view..."},
            {"suffix": "face", "label": "面部特写", "extra": "face close-up..."},
            {"suffix": "side", "label": "侧面半身", "extra": "upper body side view..."}
        ]
        # 调用 Gemini API 生成三视图，确保角色一致性基础
        response = client.models.generate_images(...)
    ```

*   **优缺点**:
    *   ✅ **优点**: **极致的自动化**（从头到尾无需人工干预）；**标准化程度高**，适合批量生产；**架构解耦**，技能之间通过文件协议通信。
    *   ❌ **缺点**: 灵活性极低（难以打破25集/30秒的结构）；严重依赖 Gemini/Veo 的模型能力；Debug 困难（因为代码是动态生成的）。

### 2.6 Seedance Optimization (New Skill)
**路径**: `D:\gongzuoliu\fenjing\.trae\skills\seedance-optimization`

*   **核心逻辑**: 这是一个**元技能 (Meta-Skill)**，专注于“生成代码的代码”。它不仅仅是生成 Prompt，而是生成能够**强制执行 Seedance 2.0 规范**的 TypeScript 代码（Builder, Validator, Schema）。
*   **提示词策略 (High-Density Formula)**:
    *   **核心公式**: `[Visual Description & Reference] + [Camera Movement] + [Style & Atmosphere]`
    *   **语义锚定**: 强制使用 `@RoleName` 和 `@SceneName`（如 `@韩雪`），严禁使用通用 ID（如 `@Image1`）。这与 `fenjing` 的资产锚定一脉相承，但更加严格。
    *   **动态分镜规划 (Dynamic Shot Planning)**: 彻底摒弃了“6宫格”或“4格”的固定思维。根据片段时长动态决定分镜数量：
        *   短片段 (<5s): 1-2 镜
        *   中片段 (5-10s): 3-4 镜
        *   长片段 (>10s): 5-6+ 镜

*   **代码级约束 (Code-Level Constraints)**:
    该技能通过生成以下代码结构来固化 Prompt 规则：
    *   **Builder Pattern**: `SeedancePromptBuilder` 类强制要求分别输入 `visual`, `camera`, `style`，防止遗漏。
    *   **Zod Schema**: 使用 `z.string().refine()` 配合 Regex (`/@[\u4e00-\u9fa5a-zA-Z0-9]+/`) 校验是否包含合法的资产引用。
    *   **Keyword Dictionaries**: 内置 `REQUIRED_CAMERA_TERMS`（如 `希区柯克变焦`）和 `REQUIRED_STYLE_TERMS`（如 `电影级颗粒`），在代码层面拦截不合格的 Prompt。

*   **监控与指标 (Monitoring & Metrics)**:
    *   **规则体系**: 定义了 R001-R005 五大规则，覆盖语义引用、结构完整性、运镜/风格词汇校验及动态分镜规划。
    *   **性能指标**: 校验耗时 < 1ms，准确率 100% (由代码强制保证)。
    *   **可观测性**: 集成 `Monitor` 类，通过 `[SEEDANCE_METRIC]` 前缀实时输出验证耗时等关键指标。

*   **优缺点**:
    *   ✅ **优点**: **质量保证**（通过代码强制规范，杜绝“幻觉”）；**动态适配**（完美解决固定格数导致的内容不连贯或冗余）；**语义清晰**（利于人类阅读和调试）。
    *   ❌ **缺点**: 需要开发人员在代码层面集成生成的 Builder/Validator；对现有系统的侵入性较强。

---

## 3. 综合对比分析

### 3.1 功能矩阵对比

| 功能维度 | Micro-Drama-Skills (Base) | Toonflow-app | huobao-drama | fenjing | Seedance Skills | Seedance Opt (New) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **输入处理** | 静态配置文件 | 动态剧本解析 | 结构化 API | 导演规划 | 一句话主题 | **代码生成请求** |
| **提示词生成** | 字符串拼接 | Agent + Tools | 专用模板 | 分层生成 | Agent 编排 | **Builder 模式构造** |
| **角色一致性** | ID 替换 | 资产库注入 | 预加载 Info | 资产锚定 | 三视图生成 | **Regex 语义校验** |
| **分镜细粒度** | Grid | Segment/Shot | 首/中/尾帧 | 时间轴 | 6宫格 (固定) | **时长驱动 (Dynamic)** |
| **交互模式** | 命令行 | Chat/WebSocket | API | 状态机 | 全自动流水线 | **IDE 辅助编码** |
| **核心目标** | 静态分镜 | 交互创作 | 批量服务 | 连贯视频 | 工业化短剧 | **代码级质量管控** |

### 3.2 性能与可扩展性
*   **Toonflow-app**: 适合作为 **SaaS 前端** 或 **创作工具** 的核心引擎。其 Agent 架构允许快速迭代功能（如增加“自动配乐”只需增加一个 Tool）。性能瓶颈在于 LLM 的 Token 输出速度。
*   **huobao-drama**: 适合作为 **后台核心生成引擎**。Go 语言的高并发特性和 GORM 的数据库管理使其能支撑大规模批量生成任务。其“分镜板组合” (`Panel Frames`) 逻辑非常适合生成连贯动作。
*   **fenjing**: 代表了 **"下一代视频工作流"** 的方向。通过引入 `Director` 层，它实际上是在用代码模拟人类导演的思考过程（先定节奏，再定画面）。这种架构对于生成长视频（Long-form Video）至关重要。
*   **Seedance Skills**: 代表了 **"Serverless 工厂模式"**。它的扩展性不依赖于单体服务的性能，而是通过并行启动多个 Agent 实例来实现水平扩展。瓶颈完全取决于外部模型 API (Gemini/Veo) 的配额。非常适合 **标准化内容的批量生产**。

---

## 4. 建议与技术路线图

结合五个项目的优点，建议构建一个 **"混合双引擎 + 工业化协议"** 的分镜提示词生成系统：

### 4.1 推荐架构设计

1.  **交互层 (Interaction Layer) - 参考 Toonflow-app**
    *   采用 **Agent 模式** 处理用户意图。
    *   使用 WebSocket 实现流式反馈。
    *   维护一个 `Context Manager`，负责组装剧本、资产和历史记录。

2.  **生成层 (Generation Layer) - 参考 huobao-drama & fenjing**
    *   将具体的 Prompt 生成逻辑下沉为 **微服务** 或 **独立模块**。
    *   引入 `Director Agent` (来自 fenjing) 进行时序规划。
    *   引入 `FrameType` 概念 (来自 huobao-drama)，区分静止镜头、动作镜头和连贯动作序列。

3.  **协议层 (Protocol Layer) - 参考 Seedance Skills**
    *   **标准化输出**: 无论上层使用何种逻辑，最终都输出符合 `seedance_tasks.json` 规范的任务列表。
    *   **解耦渲染**: 生成端只负责产出 JSON，渲染端 (Renderer) 只负责消费 JSON 并调用 API。这样可以随时更换底层的视频模型（Veo -> Sora -> Kling）。

4.  **资产管理 (Asset Management) - 综合方案**
    *   建立统一的 **资产字典 (Asset Dictionary)**。
    *   参考 `Seedance Skills` 的 `generate-media`，强制生成 **三视图参考图** 并作为 `referenceFiles` 传入后续任务，确保角色一致性。

### 4.2 关键代码复用建议

*   **复用 Toonflow-app 的 Agent Tool 模式**:
    可以直接复用其 `addShots` 的 Zod Schema 定义，这套数据结构非常成熟，涵盖了分镜所需的关键字段（prompts, assetsTags）。
*   **复用 huobao-drama 的 Prompt 模板**:
    其 `prompt_i18n.go` 中的 `GetActionSequenceFramePrompt`（九宫格动作序列）模板非常有价值，解决了 AI 生成连续动作不连贯的痛点。
*   **复用 Seedance Skills 的 动态脚本生成**:
    借鉴 `generate-media` 的思路，对于非标准化的临时任务，允许 Agent 编写临时的 Python 脚本来处理数据，增加系统的灵活性。

### 4.3 下一步行动计划

1.  **提取 Prompt 模板**: 将 `huobao-drama` 中的模板提取为独立的 JSON/YAML 配置文件，使其脱离 Go 代码，便于在 Python/Node.js 中复用。
2.  **构建 Agent 原型**: 基于 `Toonflow-app` 的逻辑，用 Python (LangChain/PydanticAI) 或 Node.js 复刻一个最小化的 Storyboard Agent。
3.  **整合测试**: 使用提取的模板作为 Agent 的 System Prompt 核心部分，测试其在不同剧本下的生成效果。
