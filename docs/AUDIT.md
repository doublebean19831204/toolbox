# 第二轮上线质量审计

审计日期：2026-12-18
范围：58 款已实现工具、GitHub Pages 部署、视觉回归、性能预算、CI 集成。

本轮**不新增功能**，只补测试能力。所有业务代码改动均由失败的测试驱动，逐条记录在 §6。

---

## 0. 结论速览

| 维度 | 结论 | 依据 |
| --- | --- | --- |
| 功能正确性 | **PASS** | 58/58 工具断言计算结果，0 缺口 |
| SEO | **PASS** | 146 可索引页全部有 canonical + hreflang，标题无重复 |
| 部署兼容性 | **PARTIAL** | 本地子路径验证通过，**未在真实 Pages 验证** |
| 视觉质量 | **PASS** | 15 张基线 + 布局/对比度不变式全绿 |
| 性能 | **PASS** | 8 项预算基于实测制定，全部满足 |
| 自动化测试 | **PASS** | 212 单元 + 57 E2E + 15 视觉 + 6 校验脚本 |

**PASS 不等于可以立即上线** —— 见 §8 剩余风险。

---

## 1. 审计范围

| 类别 | 内容 |
| --- | --- |
| 核心逻辑 | `src/core/` 13 个模块（text, format, encoding, encodingDetect, crypto, random, calc, csv, pdf, exif, palette, userAgent, file） |
| 工具组件 | `src/tools/` 58 个组件 + `shared/TextTool.vue` |
| 数据 | `src/data/catalog.json`（60 条）、`src/data/tools.ts`（loader 表） |
| 页面/路由 | `src/views/` 11 个、`src/router/`、`src/layouts/`、`src/composables/` |
| 服务层 | `src/services/network.ts`（IP/DNS/HTTP/重定向） |
| 构建配置 | `vite.config.ts`、`vitest.config.ts`、3 个 Playwright config |
| CI | `.github/workflows/ci.yml`、`deploy.yml` |
| 脚本 | validate-tools / validate-workflows / verify-seo / verify-perf / verify-pages / serve-subpath / generate-sitemap |
| 产物 | `dist/`（根路径构建）、`dist-pages/`（子路径构建） |

---

## 2. 58 款工具测试矩阵

测试文件：`tests/unit/tools-correctness.spec.ts`（51 款，断言核心函数输出）、`tests/e2e/tools.spec.ts`（9 款，断言真实浏览器输出）。重叠 2 款（IMG-001、NET-001）两个层面都测。

| # | ID | 工具 | 方式 | 关键断言 |
| --- | --- | --- | --- | --- |
| 1 | DEV-001 | JSON 格式化 | unit | 缩进输出、minify、**行列定位**（`{"a":}` → line 1 col 6） |
| 2 | DEV-002 | XML | unit | 嵌套缩进、minify、**标签不匹配/未闭合必抛错** |
| 3 | DEV-003 | YAML | unit | parse/stringify、YAML↔JSON、非法输入抛错 |
| 4 | DEV-004 | SQL | unit | 子句换行、minify、空输入抛错 |
| 5 | DEV-005 | HTML | unit | 块级缩进、行内文本不拆行、注释剥离 |
| 6 | DEV-006 | CSS | unit | 声明换行、minify、**括号不配对抛错**、calc 空格保留 |
| 7 | DEV-007 | JS 压缩 | unit | 去注释/空白、**字符串字面量逐字保留**、`a + +1` 不合并、未闭合字符串抛错 |
| 8 | DEV-008 | Base64 | unit | 中文往返、非法输入识别 |
| 9 | DEV-009 | URL | unit | 编码、重复 key 保序、中文 |
| 10 | DEV-010 | Unicode | unit | `\u4E2D` 往返、HTML 实体、CSS 转义、**非 BMP 字符** |
| 11 | DEV-011 | JWT | unit | 三段拆分、exp 过期判定、非法 token 抛错 |
| 12 | DEV-012 | 正则 | unit | 匹配语义、非法表达式抛错 |
| 13 | TXT-001 | 去重 | unit | 保留首次出现、忽略大小写/空格 |
| 14 | TXT-002 | 排序 | unit | 字母/自然/数值/长度/降序 |
| 15 | TXT-003 | 查找替换 | unit | 元字符转义、正则捕获组、大小写 |
| 16 | TXT-004 | 空行清理 | unit | 去空行/行尾空格/缩进/合并空格 |
| 17 | TXT-005 | 文本统计 | unit | 字符/行/段/中文/UTF-8 字节精确值 |
| 18 | TXT-006 | 文本对比 | unit | 增删改计数、**超 4000 行拒绝** |
| 19 | TXT-007 | 大小写 | unit | 9 种命名风格 |
| 20 | TXT-008 | 标点 | unit | 中英互转、全半角 |
| 21 | TXT-009 | 合并拆分 | unit | 空行过滤、分隔符 |
| 22 | FILE-001 | PDF 合并 | unit | **真实 PDF：3 页 + 2 页 → 5 页** |
| 23 | FILE-002 | PDF 拆分 | unit | **真实 8 页 PDF，页码范围 → 精确 3 页** |
| 24 | FILE-003 | PDF 转图片 | browser | **真实 PDF → PNG data URL 缩略图** |
| 25 | FILE-004 | 图片转 PDF | unit | **真实 PNG 嵌入 → 1 页 PDF** |
| 26 | FILE-005 | CSV/Excel | unit | **CSV 引号逗号、中文；XLSX 写入后读回** |
| 27 | FILE-006 | 文件哈希 | unit | SHA-256("abc") 已知值 |
| 28 | FILE-007 | 文件信息 | unit | 字节格式化、扩展名解析 |
| 29 | FILE-008 | 编码转换 | unit | BOM 检测、UTF-16 往返、非法字节低置信度 |
| 30 | IMG-001 | 图片压缩 | unit + browser | 体积变化上报；真实噪声图压缩 |
| 31 | IMG-002 | 图片裁剪 | browser | **输出 PNG 实际 100×80（读 IHDR）** |
| 32 | IMG-003 | 尺寸调整 | browser | **输出 PNG 实际 150×100** |
| 33 | IMG-004 | 格式转换 | browser | **输出 JPEG 以 FFD8 开头** |
| 34 | IMG-005 | 图片 Base64 | browser | **data URL 前缀 + PNG 签名校验** |
| 35 | IMG-006 | EXIF | unit | **构造真实 APP1 块 → Make/Model 读取**；PNG 返回空不抛错 |
| 36 | IMG-007 | 主色提取 | unit | 4 像素 RGBA → 主色计数与 HEX |
| 37 | NET-001 | IP 查询 | unit + browser | 返回真实 IP 或明确错误 |
| 38 | NET-002 | DNS | browser | **真实 A 记录 IP**，或 provider 错误；二选一，不许伪造 |
| 39 | NET-004 | HTTP 状态 | browser | 区分 200 / CORS 隐藏 / 失败；**不出现 `undefined`** |
| 40 | NET-005 | 重定向 | browser | hop 数量真实，不编造链条 |
| 41 | NET-006 | UA 解析 | unit | Chrome/Windows、iOS/Safari、bot、**headless 不算 bot** |
| 42 | CALC-001 | 科学计算器 | unit | 优先级、幂右结合、阶乘、函数、**除零/未知标识符拒绝**（无 eval） |
| 43 | CALC-002 | 日期 | unit | 日差、工作日、**月末钳制 1-31→2-29**、闰年 |
| 44 | CALC-003 | 时间戳 | unit | 秒/毫秒判定、epoch 0 → ISO |
| 45 | CALC-004 | 单位 | unit | 长度比例、**温度真实公式**、未知单位抛错 |
| 46 | CALC-005 | 进制 | unit | 2/8/10/16 解析、前缀剥离、非法数字、负数 |
| 47 | CALC-006 | 文件大小 | unit | 1000 vs 1024 |
| 48 | GEN-001 | 密码 | unit | 长度、四类字符齐全、**排除易混淆字符**、空字符集抛错 |
| 49 | GEN-002 | UUID | unit | **50 个全部匹配 RFC 4122 v4 正则** |
| 50 | GEN-003 | 随机数 | unit | 闭区间、去重上限保护 |
| 51 | GEN-004 | 随机字符串 | unit | 字符集与长度严格遵守 |
| 52 | GEN-005 | 二维码 | unit | **PNG 签名校验** |
| 53 | GEN-006 | 随机颜色 | unit | HEX/RGB/HSL 转换、非法输入 null |
| 54 | SEC-001 | Hash | unit | **SHA-1/256/384 三组已发布向量** |
| 55 | SEC-002 | HMAC | unit | **RFC 4231 向量** |
| 56 | SEC-003 | AES | unit | 往返、IV 唯一、**错误密钥解密失败而非返回乱码**、密钥长度校验 |
| 57 | SEC-004 | 密码强度 | unit | 弱/强分级、常见密码警告、空输入 |
| 58 | SEC-005 | 文本脱敏 | unit | 手机/邮箱/身份证，非敏感文本不动 |

**planned（不得伪装）**：NET-003 Whois、NET-007 SSL —— 无实现，`verify-pages` 断言其页面只有 `.planned` 面板且**无 `<textarea>`**。

### 未覆盖项（明确声明）

| 项目 | 原因 |
| --- | --- |
| 58 个工具的**中英文 UI 文案**逐条校验 | 仅抽样（卡片、隐私声明、帮助、按钮），未穷举 |
| 工具**错误提示文案**的措辞质量 | 断言"有错误提示"，未断言文案可读性 |
| PDF 加密文件、损坏文件 | 仅测正常 PDF 与 EXIF 缺失路径 |
| 超大文件（>50 MB） | 受上传上限保护，未测超限行为 |

---

## 3. GitHub Pages 验证

### 静态审计（`scripts/verify-pages.mjs`）

构建到隔离目录 `dist-pages/`，`VITE_BASE=/toolbox/`，`VITE_SITE_URL=https://example.github.io/toolbox/`（**故意带子路径**，验证不重复拼接）。

| 检查 | 结果 |
| --- | --- |
| 预渲染页面数 | ✔ 154 |
| 无根绝对 `/assets/` 泄漏 | ✔ |
| 子路径资源引用 | ✔ 146 个，全部存在于磁盘 |
| 语言/分类/工具页齐全 | ✔ 142/142 |
| planned 工具无假 UI | ✔ NET-003, NET-007 |
| canonical 子路径只出现一次 | ✔ |
| hreflang 子路径只出现一次 | ✔ |
| 404.html 存在 / noindex / 不重定向 / 含子路径链接 | ✔ 全部 |
| sitemap URL 正确 | ✔ 142 条 |
| robots.txt sitemap 正确 | ✔ |
| entry script 子路径前缀 | ✔ `/toolbox/assets/app-*.js` |
| bundle 内联 base | ✔ |

### 运行时审计（`tests/e2e/pages-subpath.spec.ts`，7/7 通过）

专用服务器 `scripts/serve-subpath.mjs` 模拟 Pages 行为（base 外 404、目录→index.html、未知路径返回 404.html 且状态 404）。

| 场景 | 结果 |
| --- | --- |
| 首页加载子路径 JS/CSS 并 hydration | ✔ 无 404 资源 |
| 工具页深链 + 硬刷新 | ✔ 保持 `/toolbox/zh/tools/json-formatter/` |
| 分类页与工具页直接访问 | ✔ |
| 客户端导航保留子路径 | ✔ `/toolbox/zh/tools/developer/` |
| 未知路由返回 **真实 404** + 可用链接 | ✔ status 404，title 含 404，4 个链接 |
| 搜索面板在子路径下可用 | ✔ |
| favicon / sitemap / robots 可达 | ✔ 200 |

---

## 4. 视觉测试

配置：`playwright.visual.config.ts`，固定 Chromium revision、固定视口（1280×720 / Pixel 5）、locale `zh-CN`、timezone `Asia/Shanghai`、禁用动画与 caret、`maxDiffPixelRatio: 0.02`。

| 基线 | 视口 | 内容 |
| --- | --- | --- |
| `desktop-home-zh` / `desktop-home-en` | 1280×720 | 首页中/英 |
| `desktop-tools-zh` | 1280×720 | 全部工具 |
| `desktop-category-developer-zh` | 1280×720 | 分类页 |
| `desktop-tool-json-dark` / `desktop-tool-json-light` | 1280×720 | 工具页深/浅色（含输出） |
| `desktop-search-zh` | 1280×720 | 搜索面板 |
| `desktop-tool-planned-zh` | 1280×720 | planned 工具页 |
| `desktop-404-zh` | 1280×720 | 404 |
| `mobile-home-zh` / `mobile-tools-zh` | 393×851 | 首页/全部工具 |
| `mobile-tool-base64-zh` | 393×851 | 工具页 |
| `mobile-tool-json-dark` / `mobile-tool-json-light` | 393×851 | 工具页深/浅色 |
| `mobile-nav-menu` | 393×851 | 移动端菜单 |

### 代码断言（比截图更早发现问题）

每个页面都断言：**无横向溢出**、**无元素超视口**、**无文字裁切**、**无控件重叠**、**WCAG AA 对比度**。

发现的问题：浅色主题 `.hero__eyebrow` 对比度 **3.51:1 < 4.5:1**（见 §6 缺陷 5）。

### 基线更新机制

```bash
npm run test:visual          # 比较，失败不覆盖
npm run test:visual:update   # 显式更新基线（人工审阅后）
```

CI 只运行 `test:visual`，**永不**自动写基线。

---

## 5. 性能报告

全部为 gzip 后体积，实测于当前构建。

| 指标 | 实测 | 预算 | 余量 | 依据 |
| --- | --- | --- | --- | --- |
| 首页首屏 JS | **19.2 kB** | 30 kB | 36% | 拆分后基线 |
| 首页首屏 CSS | **7.4 kB** | 15 kB | 51% | 4 个样式表 |
| 工具页额外 JS | **0 kB** | 60 kB | — | 工具块懒加载，HTML 不引用 |
| 最大单依赖块 | **285.5 kB** (pdf-lib) | 320 kB | 11% | 仅 PDF 工具加载 |
| 共享 vendor | **82.5 kB** | 110 kB | 25% | 框架+i18n+router |
| 首页加载 yaml/qrcode | **0 个** | 0 | — | 硬性禁止 |
| 预渲染 HTML | **8.7 kB** | 20 kB | 57% | 单工具页 |
| 全部 JS | **825.2 kB** | 900 kB | 8% | 含 535 kB PDF/Excel |

**关键改进**：拆分前首页首屏为 **499.3 kB raw / 162.7 kB gzip**（yaml + qrcode + 全部 Lucide 图标被打进共享 vendor）。拆分后 **103 kB raw / 26.6 kB gzip**，减少 **79%**。

### 人工测试项（无法自动化，已标注）

1. 大文件处理实时内存（DevTools Memory 面板）
2. 移动端真机首屏与 INP（Lighthouse 现场）
3. PDF 渲染 20 页主线程最长阻塞（Performance 面板）

### 大文件实测数据（Playwright 驱动，桌面 Chromium）

| 场景 | 耗时 | 输出 |
| --- | --- | --- |
| JSON 0.9 MB 格式化 | 1.78 s | 2.08 MB |
| JSON 非法 200 KB | **75 ms** | 错误消息含行列 |
| 去重 200k 行 | 2.50 s | 539 KB |
| 排序 200k 行 | 4.19 s | 2.16 MB |

均未出现页面无响应。

---

## 6. 新发现的缺陷

| # | 文件 | 问题 | 影响 | 状态 |
| --- | --- | --- | --- | --- |
| 1 | `.github/workflows/ci.yml` | **YAML 缩进破损**（上一轮 edit 留下 `            - name:`） | **CI 完全不执行** | ✅ 已修复 |
| 2 | `.github/workflows/deploy.yml` | 同上 | **部署完全不执行** | ✅ 已修复 |
| 3 | `scripts/validate-workflows.mjs` | 校验器只做结构检查，**漏报了上面两个真实错误** | 假绿，掩盖缺陷 | ✅ 改为严格解析 |
| 4 | `src/composables/useSeoHead.ts` + `generate-sitemap.mjs` | `VITE_SITE_URL` 已含子路径时**重复拼接** → `/toolbox/toolbox/` | canonical/sitemap/robots 指向 404 | ✅ 已修复 |
| 5 | `src/styles/tokens.css` | 浅色主题 accent `#0f9d58` 对比度 **3.30:1** | 违反 WCAG AA | ✅ 改为 `#0b7a44`（5.08:1） |
| 6 | `src/router/index.ts` | 未传 `routerOptions.base` | **子路径部署下 `/toolbox/zh/` 重定向到 `/en/`**，丢失语言 | ✅ 已修复 |
| 7 | `scripts/generate-sitemap.mjs` | 404.html 用 JS 重定向到首页 | 把 404 变成 200，**掩盖失效外链** | ✅ 改为静态 404 页 |
| 8 | `vite.config.ts` | yaml/qrcode/全部 Lucide 打进共享 vendor | 首页首屏 499 kB raw / 163 kB gzip | ✅ 拆独立 chunk（-79%） |
| 9 | `vite.config.ts` | 无法指定输出目录 | Pages 审计覆盖 `dist/`，**污染后续 E2E**（实测 40 项失败） | ✅ 新增 `SSG_OUT_DIR` |
| 10 | `playwright.visual.config.ts` | 快照路径不含 projectName | desktop/mobile 基线**互相覆盖** | ✅ 加入 `{projectName}` |

> 缺陷 1–3 是本轮审计自身的产物（上一轮遗留 + 校验器不足）；4–10 为产品缺陷，其中 6、8 属上线即暴露的严重问题。

---

## 7. CI 结果

`ci.yml` 步骤（全部为真实执行，本地已验证）：

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| 工具注册表 | `npm run validate` | ✔ 60 工具 / 8 分类 |
| 工作流语法 | `npm run validate:workflows` | ✔ 2 文件严格解析 |
| 类型检查 | `npm run typecheck` | ✔ 0 错误 |
| 单元+工具正确性 | `npm test` | ✔ **212 passed** |
| 生产构建 | `npm run build` | ✔ 152 页 + SEO 门禁 |
| 性能预算 | `npm run verify:perf` | ✔ **8/8 预算** |
| Pages 静态审计 | `npm run verify:pages` | ✔ 154 页 / 146 资源 |
| E2E 根路径 | `npm run test:e2e` | ✔ **50 passed** |
| E2E 子路径运行时 | `npm run test:pages` | ✔ **7 passed** |
| 视觉回归 | `npm run test:visual` | ✔ **15 passed / 15 skipped** |

失败即 CI 失败，并打印具体条目（如 `✖ home first-load JS: 35 kB > 30 kB (over by 5)`）。

---

## 8. 剩余风险

**无法自动化**

1. 网络工具（IP/DNS/HTTP/重定向）依赖第三方可用性。测试断言"真实结果 **或** 明确错误"，因此 provider 故障时测试仍会通过——这是设计选择，但也意味着**无法用测试证明 provider 长期可用**。
2. 视觉基线绑定**单一 Chromium revision 与单一 OS 字体栈**。换平台（macOS/Linux CI）可能出现字体渲染差异导致的假失败。
3. 大文件内存占用、主线程阻塞、移动端 INP 仅人工可测。
4. **未在真实 GitHub Pages 上验证**。子路径行为由本地 `serve-subpath.mjs` 模拟；Pages 的 CDN、缓存头、`Content-Type` 行为未经真实验证。

**覆盖率边界**

5. 58 款工具的**计算**已覆盖，但 UI 交互（点击、下载、错误提示文案）只在 9 款工具上做了浏览器验证。
6. 中英文文案未逐条校验，仅抽样。
7. PDF 加密/损坏文件、超限文件未测。

**已知限制**

8. PDF/Excel 在主线程解析，未拆 Worker。
9. 无 PWA，无离线能力。

---

## 9. 最终结论

| 维度 | 判定 | 说明 |
| --- | --- | --- |
| 功能正确性 | **PASS** | 58/58 计算结果已验证；2 款 planned 未伪装 |
| SEO | **PASS** | 146 可索引页 canonical/hreflang 完整；sitemap 142 条 |
| 部署兼容性 | **PARTIAL** | 本地子路径静态+运行时全通过，**未在真实 Pages 验证** |
| 视觉质量 | **PASS** | 15 基线 + 布局/对比度不变式；修复 1 处对比度缺陷 |
| 性能 | **PASS** | 8 项预算基于实测，首页首屏降 79% |
| 自动化测试 | **PASS** | 212 单元 + 57 E2E + 15 视觉 + 6 校验脚本 |

### 是否可进入部署阶段

**可以进入受控部署验证，但不能据此宣布"已可上线"。**

理由：
- 10 个缺陷已修复，其中 3 个（YAML 破损、路由 base、vendor 膨胀）属于"上线即失败"级别，本轮价值主要体现在这里。
- 但 §8 第 4 条仍未闭环：**真实 GitHub Pages 从未验证**。建议下一步在仓库启用 Pages（或 PR preview），用 `docs/DEPLOYMENT.md` 的 curl 清单实测一次，再决定正式发布。
- 网络工具的真实可用性无法被测试证明，上线后需要监控。