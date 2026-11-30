# 镜像目标管理

真实克隆验证成功后，任务中心新增「检查 / 准备目标」。自动创建仅在已完成验证、资源未暂停、用户确认完整目标名称时进行；固定 OpenSource-Vault，私有独立空仓库，来源描述精确匹配，关闭 Actions 并再次读取确认。既有目标身份不符时拒绝修改，不删除任何仓库；404 表示不存在或不可访问，创建失败后必须核查。目标准备不等于推送成功。

## 可选自动建仓权限

GITHUB_MIRROR_ADMIN_TOKEN 是独立的 Worker Runtime Secret。Fine-grained PAT：Resource owner OpenSource-Vault；Repository Administration Read and write，Metadata Read；如需创建未知的新目标，可能必须选择 All repositories，这会给该令牌较广泛的仓库管理权限，建议短有效期、使用后移除，或后续改用 GitHub App 安装令牌。无需扩大现有读取/Actions Token。若不接受此权限，保持未配置，手动创建目标即可。不要将令牌放入构建变量或聊天。

## 正式推送仍需独立授权

vault-sync Actions 的 VAULT_MIRROR_TOKEN 仅授权目标镜像，Contents write、Administration read（核查 Actions），包含工作流文件的推送可能需要 Workflows write。工作流再次核验私有、非 Fork、描述、Actions disabled，非强制原子推送。自动准备不会自动配置推送令牌或触发正式备份。无定时任务。实际建仓、推送和恢复仍未验收。
