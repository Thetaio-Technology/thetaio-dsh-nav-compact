<p align="center">
  <img src="assets/hero.webp" alt="thetaio-dsh-nav-compact · DSH Navigation" width="100%">
</p>

# thetaio-dsh-nav-compact

DeepSeek Harness（DSH）侧栏插件。把暂时用不到的工作区从「进行中」收起来，想继续时再恢复。

## 核心能力

- **按工作区隐藏**。右键选择「隐藏」，该工作区及其会话行会从「进行中」列表收起。
- **随时恢复**。在「暂时隐藏」里右键选择「恢复到进行中」，原有的工作区和会话照常使用。
- **刷新后保留**。隐藏记录保存在当前浏览器，刷新页面后依然有效。
- **支持两种布局**。适用于 DSH 默认侧栏和 Claude Style 侧栏。

## 操作演示

| 收起工作区 | 恢复工作区 |
| --- | --- |
| 「进行中」→ 右键工作区 →「隐藏」 | 「暂时隐藏」→ 右键工作区 →「恢复到进行中」 |

## 快速开始

1. 从 [GitHub Releases](https://github.com/Thetaio-Technology/thetaio-dsh-nav-compact/releases/latest) 下载 `.tgz` 安装包。
2. 在 DSH 中打开「插件 → 添加插件」，选择安装包并启用。
3. 展开左侧栏，在「进行中」和「已归档」旁打开「暂时隐藏」。

也可以从源码安装。克隆后，在 DSH 的「添加插件」中选择克隆得到的目录。源码可直接加载，无需安装依赖或构建。

```bash
git clone https://github.com/Thetaio-Technology/thetaio-dsh-nav-compact.git
```

## 状态说明

隐藏仅影响侧栏中的「进行中」列表。工作区文件、会话历史和归档状态保持原样，搜索结果仍可能显示这些会话。插件无需单独配置。

## 开发验证

在仓库根目录用 Node.js 运行测试。测试覆盖隐藏与恢复、本地状态保存、树形分组，以及存储失败时的行为。

```bash
node --test
```

遇到显示或操作问题，欢迎 [提交 Issue](https://github.com/Thetaio-Technology/thetaio-dsh-nav-compact/issues)。

## 许可证

本仓库目前未声明开源许可证。
