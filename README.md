# luci-app-run · 软件安装器

`luci-app-run`（界面名称：**软件安装器**）是一个轻量级的 OpenWrt LuCI 应用，把"上传一个文件 → 自动安装/执行"变成拖一下的事，专为不熟悉命令行的路由器用户设计。

<img width="1920" height="500" alt="软件安装器横幅" src="https://github.com/user-attachments/assets/ba7653ef-7414-45d3-973b-31e2c1ab6396" />

🖥️ **在线界面演示（可交互，模拟数据）：<https://wukongdaily.github.io/luci-app-run/>**

## 支持的文件

| 文件 | 行为 |
|---|---|
| `.run` / `.sh` | 赋权后直接执行；`.sh` 执行前可填参数 |
| `.ipk` | 交给 opkg 安装（OpenWrt 24.10 及更早） |
| `.apk` | 交给 apk 安装（OpenWrt 25.x）；自动识别并拦截安卓 APK |
| `.zip` / `.tar.gz` | 安装包合集：解压后逐个安装里面的 `.ipk` / `.apk`，给出汇总 |

## 特性一览

- **拖入即装**：拖拽 / 点击选择文件，上传完自动执行；
- **支持降级安装** 有时候需要安装低版本的软件做验证 此时用此功能就会比较方便
- **从网络下载**：粘贴 `.run` / `.sh` / `.zip` / `.tar.gz` / `.ipk` / `.apk` 下载地址，先下载（带进度条、可取消）再执行；GitHub 链接一键套用 `gh-proxy.com` 加速
- **彩色执行日志**：实时滚动、ANSI 颜色还原、`\r` 进度条覆盖，支持选中 / 一键复制 / 自动跟随
- **明确的成败标记**：跑完在日志结尾给出 `—— 执行完成 ✅ ——` 或 `—— 执行失败 ❌（退出码 N）——`
- **覆盖安装不误报**：apk 因收尾告警返回非 0 时，自动复核已装库（包名 + 版本精确成对命中），确认装好就提示"已经安装，一切正常"，不再吓唬用户
- **小白友好的报错**：所有后端报错逐条翻译成中英双语人话（未选文件、超 256 MB、格式不支持、安卓 APK、/tmp 不足、任务过期……）
- **防呆拦截**：`.exe` 等格式拒绝、执行中禁止重复提交、严格判活避免"任务还在运行"误报

## 安装方法

 Releases 页下载对应格式的包，按下面对应系统安装（装好后，以后所有第三方包都在 **系统 → 软件安装器** 里拖入即可）。

### OpenWrt 25.12.x（apk 签名信任）——全程网页，无需 SSH

1. **添加一次公钥**：从 Releases 页下载 `wukongdaily-luci-app-run.rsa2048.pub`，打开 **系统 → 管理权 → 仓库公钥**，把公钥文件**直接拖进输入框**提交（拖文件会以 `wukongdaily-luci-app-run.pem` 这样可读的名字保存，粘贴文本则会变成 `key_时间戳.pem`，不推荐粘贴方式，推荐拖入方式）
2. **网页直装**：**系统 → 软件包 → 上传安装包**，选择 `luci-app-run-*.apk` 安装（本项目的包均已正式签名，验签直接通过）
3. 之后升级走"软件安装器"页内的**检查更新 → 立即升级**，或重复第 2 步

### OpenWrt 21 ~ 24.10（opkg）

在 **系统 → 软件包** 页面上传 `.ipk` 安装；之后全部走 **系统 → 软件安装器** 拖入。

> **升级后界面没变化？** 多半是浏览器缓存，不是没装上：按 **F12 → Network → 勾选 Disable cache → 刷新页面**，或直接使用无痕窗口。


## 使用 OpenWrt SDK 编译

将本目录复制或软链接到 OpenWrt SDK 的 package feed 中，例如：

```sh
mkdir -p package/luci-app-run
cp -a /path/to/luci-app-run/* package/luci-app-run/
./scripts/feeds update -a
./scripts/feeds install -a
make package/luci-app-run/compile V=s
```

## 程序截图

<img width="3772" height="1674" alt="软件安装器界面截图" src="screencap/screencap.jpg" />

## ❤️赞助作者 ⬇️⬇️

<a href="https://wkdaily.cpolar.cn/01" target="_blank">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
       alt="Buy Me A Coffee"
       style="width:15%; height:auto;">
</a>
