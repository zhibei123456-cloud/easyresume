# 简页 Resume Studio

一个面向中文求职场景的全栈在线简历工作台。提供无需登录的本地模式，也提供登录后的云端同步模式；编辑器包含完整字段、实时 A4 预览、自定义排版、头像、JSON 迁移和打印/PDF 导出。

## 产品能力

- 首页：产品介绍、本地模式说明、功能与使用流程。
- 本地工作台：最多 20 份简历，支持搜索、筛选、排序、分页、复制、改名、删除和 JSON 导入。
- 云端工作台：账号隔离、跨设备同步、revision 冲突保护。
- 编辑器：基本信息、个人简介、工作、教育、项目、技能、奖项和自定义板块。
- 排版：字号、行高、页边距、段落间距、字体、主题色和个人信息对齐方式。
- 文件：v2/v3 JSON 导入、v3 JSON 导出、浏览器打印或另存为 PDF。
- 头像：本地模式用 IndexedDB Blob；云端模式用 R2 对象存储。
- 无障碍：键盘操作、焦点状态、实时保存提示与减少动态效果支持。

## 页面

- `/`：首页
- `/local`：本地工作台
- `/local/resumes/:resumeId/edit`：本地编辑器
- `/console`：云端工作台（需要登录）
- `/resumes/:resumeId/edit`：云端编辑器（需要登录）
- `/privacy`、`/terms`：隐私说明与使用条款

## 本地运行

需要 Node.js 22.13 或更高版本。

```bash
npm install
npm run dev
```

生产构建与检查：

```bash
npm run lint
npm run build
npm test
```

## 数据与账号

本地模式的数据只写入浏览器 IndexedDB，并通过 BroadcastChannel 同步同源标签页变更。云端模式使用 D1 保存结构化简历，使用 R2 保存头像；所有云端读写都会使用平台注入的账号标识做所有权校验。

`.openai/hosting.json` 声明了两个部署绑定：

```json
{
  "d1": "DB",
  "r2": "AVATARS"
}
```

数据库表会在首次访问云端工作台时安全初始化，也可以通过 `npm run db:generate` 生成 Drizzle 迁移。

## 主要目录

- `app/components/workspace/`：首页与工作台
- `app/components/editor/`：编辑器、表单和 A4 预览
- `app/lib/resume-model.ts`：v3 领域模型与导入导出
- `app/lib/local-resume-store.ts`：本地持久化
- `app/api/resumes/`：云端简历与头像 API
- `db/`：D1 schema 和数据访问
