'use strict';
'require view';
'require rpc';
'require ui';

var I18N = null;

function loadI18N() {
	if (I18N)
		return Promise.resolve();

	return new Promise(function (resolve, reject) {
		var xhr = new XMLHttpRequest();
		xhr.open('GET', '/luci-static/resources/view/run/i18n.json', true);
		xhr.onload = function () {
			if (xhr.status >= 200 && xhr.status < 300) {
				try {
					I18N = JSON.parse(xhr.responseText);
					resolve();
				} catch (e) {
					reject(e);
				}
			} else {
				reject(new Error('Failed to load i18n.json'));
			}
		};
		xhr.onerror = function () {
			reject(new Error('Network error loading i18n.json'));
		};
		xhr.send();
	});
}

function getLang() {
	/* LuCI 服务端已把解析后的界面语言写进 <html lang>,这是最可靠的信号;
	   L.env.lang 常为 auto,不足以判断 */
	try {
		var attr = (document.documentElement.getAttribute('lang') || '').replace(/_/g, '-').toLowerCase();
		if (attr && attr !== 'auto') {
			var base = attr.split('-')[0];
			return (base === 'zh') ? 'zh' : base;
		}

		if (window.L && L.env && L.env.lang && L.env.lang !== 'auto') {
			var le = String(L.env.lang).replace(/_/g, '-').toLowerCase();
			return (le.split('-')[0] === 'zh') ? 'zh' : le.split('-')[0];
		}

		var nav = (navigator.language || '').replace(/_/g, '-').toLowerCase();
		if (nav) {
			var nb = nav.split('-')[0];
			return (nb === 'zh') ? 'zh' : nb;
		}

		return 'zh';
	} catch (e) {
		return 'zh';
	}
}

function _(key) {
	if (!I18N)
		return getDefaultText(key);

	var lang = getLang();
	var str = (I18N[lang] && I18N[lang][key]) || (I18N.zh && I18N.zh[key]) || getDefaultText(key) || key;
	var args = Array.prototype.slice.call(arguments, 1);
	if (args.length > 0) {
		return str.format.apply(str, args);
	}
	return str;
}

function getDefaultText(key) {
	var defaults = {
		'title': '软件安装器',
		'drop_tip': '拖入文件，或点击从电脑选择',
		'drop_sub': '支持 .run / .sh / .ipk / .apk / .zip / .tar.gz，最大 256 MiB · 上传完成后自动执行',
		'drop_uploading': '正在上传…',
		'drop_done': '上传完成，准备自动执行',
		'drop_uploaded_idle': '文件已上传，可重试执行',
		'execute': '立即执行',
		'clean_up': '清理',
		'upload_title': '上传文件',
		'disk_line': '磁盘空间：%s 已使用（%s 已使用，总共 %s，剩余 %s）',
		'upd_found': '🆕 发现新版本 %s（当前 %s）',
		'chk_update': '检查更新',
		'chk_busy': '检查中…',
		'chk_latest': '✅ 当前已是最新版本 %s，无需升级。',
		'chk_fail': '检查更新失败，请确认路由器能访问外网后重试。',
		'err_checksum': 'SHA-256 校验不匹配：下载的文件与官方清单不一致，已停止安装。可能是传输损坏或镜像异常，请稍后重试。',
		'dg_other': '这个安装包比你已安装的版本更旧：\n\n软件包：%s\n已安装：%s\n此包：%s\n\n降级安装会覆盖当前版本，可能导致配置不兼容。确定要继续吗？',
		'dg_self': '你正在把软件安装器自己降级到更旧的版本：\n\n软件包：%s\n已安装：%s\n此包：%s\n\n⚠️ 降级后，新版本里的功能（在线升级修复、检查更新等）将一并消失；若目标版本存在已知缺陷，界面可能出现异常。建议降级完成后通过命令行重新安装最新版。\n\n确定要继续吗？',
		'dg_blocked': '⛔ 目标版本 %s 过旧（r19 之前），软件安装器自身在此版本前存在已知安装缺陷（事务中断、残留状态），不允许通过界面降级安装。请改用 SSH 命令行：apk add --force-downgrade --allow-untrusted 包路径',
		'dg_confirm': '确认降级安装',
		'dg_generic_confirm': '这个安装包比你已安装的版本更旧，降级安装可能不兼容。请确认后再操作。',
		'dg_done': '降级完成，页面即将自动刷新',
		'upd_now': '立即升级',
		'upd_skip': '不再提醒',
		'upd_confirm': '检测到新版本 %s（当前 %s）。\n\n将自动下载并安装升级，期间页面会短暂断开，升级完成后自动刷新，无需手动操作。\n下载失败时会建议切换国内加速。',
		'upd_done': '✅ 升级成功！页面将在 3 秒后自动刷新…',
		'upd_fail': '升级未完成。可查看上方日志定位原因，或稍后重试。',
		'log_title': '执行日志',
		'log_empty': '等待执行…',
		'log_lines': '%s 行',
		'follow_log': '自动跟随',
		'clear_log': '清空',
		'ready': '就绪。拖入文件即可，上传完成后自动执行。',
		'clean_done': '临时文件与日志已清理。',
		'unsupported_fmt': '这个文件的格式（%s）不支持。\n\n只支持以下文件：\n· .run 和 .sh —— 脚本，上传后直接运行\n· .ipk —— 老版本 OpenWrt（24 及更早）的安装包\n· .apk —— 新版本 OpenWrt（25 系列）的安装包\n· .zip / .tar.gz —— 安装包合集压缩包（自动逐个装里面的 .ipk/.apk）',
		'unsupported_short': '不支持的文件格式：%s',
		'no_extension': '无扩展名',
		'err_short_ipk': '这个 .ipk 包不适用于当前系统',
		'err_short_apk': '这个 .apk 包不适用于当前系统',
		'checking_apk': '正在识别安装包类型…',
		'err_android_apk': '这个 .apk 是给安卓手机/平板安装的应用，不是路由器的安装包。\n\n安卓和 OpenWrt 25 都用 .apk 后缀，但内容完全不同。请确认这个文件是从软件作者的路由器版本页面下载的 OpenWrt .apk 包（通常形如 软件名-版本号.apk）。',
		'err_android_short': '这是安卓手机的 .apk，不是路由器安装包',
		'err_unknown_apk': '这个 .apk 文件的开头不是路由器安装包的标准格式，可能下错文件或改过错的文件。\n\nOpenWrt 25 的 .apk 包需要由软件作者针对路由器系统提供，请重新获取后再试。',
		'err_unknown_apk_short': '这个 .apk 文件看起来不是路由器安装包',
		'upload_idle_cancelled': '已取消执行。文件已上传，可点「立即执行」重试。',
		'busy_wait': '当前有任务正在执行，请等待完成后再选择新文件。',
		'prepare_upload': '准备上传：%s (%s)',
		'upload_failed': '上传失败。',
		'uploading': '正在上传 %s：%d%%',
		'upload_err': '上传请求失败。',
		'upload_done': '上传完成：%s (%s)',
		'starting': '正在启动安装器...',
		'started': '安装器已启动，PID %d。',
		'running': '安装器正在运行。',
		'last_file': '上一次安装包：%s',
		'tip_title': '温馨提示',
		'got_it': '我知道了',
		'err_no_opkg': '你的路由器是新版本 OpenWrt（25 系列），只能安装 .apk 格式的安装包，这个 .ipk 文件装不上。请到软件作者那里下载对应系统的 .apk 包再试。',
		'err_no_apk': '你的路由器是 OpenWrt 24 或更早版本，只能安装 .ipk 格式的安装包，这个 .apk 文件装不上。请到软件作者那里下载对应系统的 .ipk 包再试。',
		'script_args': '脚本参数',
		'args_hint': '您可以输入脚本参数（如 -q -h），留空直接回车即可执行',
		'args_note': '参数将以空格分隔传给脚本',
		'cancel': '取消',
		'confirm': '执行',
		'auto_cleaned': '执行完毕，已自动清理临时文件。',
		'download_run': '从网络下载 .run / .sh / .zip / .tar.gz / .ipk / .apk',
		'download_starting': '正在发起下载…',
		'downloading_pct': '正在下载 %s：%s',
		'download_done_run': '下载完成，开始执行…',
		'download_failed_short': '下载失败。',
		'download_cancelled': '下载已取消。',
		'err_busy_short': '有任务正在执行，无法开始下载',
		'err_missing_file': '没有选中文件，请重新拖入。',
		'err_toobig': '文件超过 256 MB，这个工具传不了这么大的文件。\n\n建议先在电脑上拆分，或直接使用「从网络下载」。',
		'err_fmt': '这种文件类型不支持，只支持 .run / .sh / .ipk / .apk / .zip / .tar.gz。',
		'err_tmp': '路由器临时空间（/tmp）不足或不可写。\n\n重启路由器后再试；若仍失败，先清理一些大文件占用的空间。',
		'err_expired': '任务已过期（常见于路由器刚重启过），重新操作一次即可。',
		'err_upload': '上传数据异常，请重新拖入文件再试。',
		'err_empty': '收到的文件是空的，请确认文件本身有内容，重新拖入。',
		'err_mismatch': '上传不完整（网络波动时常见），请重新拖入文件再试。',
		'err_nourl': '下载地址是空的，请先输入地址。',
		'err_noexec': '这个文件没法直接执行。\n\n如果它是脚本，请确认是标准 Linux shell 脚本（不是 Windows 的 .bat / .exe）。',
		'err_busy_clean': '任务正在执行中，暂时不能清理。\n\n等它跑完再点，或刷新页面后重试。',
		'err_internal': '程序内部通信异常，请刷新页面重试。',
		'fail_marker': '—— 执行失败 ❌（退出码 %s）——',
		'cancel_download': '取消下载',
		'err_busy': '上一个任务还在执行中。\n\n请等它跑完，或点右侧「清理」按钮结束当前任务后再试。',
		'download_url': '请输入 .run / .sh / .zip / .tar.gz / .ipk / .apk 文件的下载地址',
		'download_note': '支持 .run / .sh 脚本、.zip / .tar.gz 安装包合集、单个 .ipk / .apk 包',
		'downloading': '正在下载...',
		'only_run': '这个链接结尾不是 .run / .sh / .zip / .tar.gz / .ipk / .apk，请检查下载地址。',
		'copy_log': '复制',
		'copied': '已复制 ✓',
		'gh_slow_hint': '检测到这是 GitHub 下载地址，国内网络直连可能很慢或失败。\n\n建议使用加速前缀下载（自动拼接 https://gh-proxy.com/）。',
		'download_direct': '直接下载',
		'download_accelerated': '⚡ 加速下载',
		'done_marker': '—— 执行完成 ✅ ——',
		'gh_home': 'GitHub 项目主页'
	};
	return defaults[key] || null;
}

var PROJECT_URL = 'https://github.com/wukongdaily/luci-app-run';

var CSS = [
	'.run-page{width:100%}',
	'.run-page h2{display:block}',
	'.run-ver{font-size:12px;color:var(--muted-color,#8a93a6);border:1px solid var(--border-color-high,#dfe3ec);border-radius:99px;padding:2px 10px;margin-left:12px;vertical-align:middle;font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:400}',
	'.run-chk{font-size:12px;line-height:1.4;height:auto;min-height:0;padding:2px 12px;margin:0 0 0 10px;vertical-align:middle;appearance:none;-webkit-appearance:none;box-shadow:none;font-weight:400;border:1px solid var(--border-color-high,#dfe3ec);background:transparent;color:var(--muted-color,#8a93a6);border-radius:99px;cursor:pointer;font-family:inherit;transition:border-color .15s,color .15s}',
	'.run-chk:hover{border-color:#2563eb;color:#2563eb}',
	'.run-chk[disabled]{pointer-events:none;opacity:.6}',
	'.run-gh{width:24px;height:24px;display:inline-block;vertical-align:middle;margin-left:10px;background-color:#8a93a6;transition:background-color .15s,opacity .15s;opacity:.75}',
	'.run-gh:hover{opacity:1;background-color:#2563eb}',
	'.run-desc{color:var(--muted-color,#8a93a6);margin:0 0 16px}',
	'.run-card{background:var(--container-bg-color,#fff);border:1px solid var(--border-color-low,#e5e9f0);border-radius:10px;padding:16px 18px;margin-bottom:14px;box-shadow:none}',
	'.run-card-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--muted-color,#8a93a6);margin:0 0 12px}',
	'.run-card-title::before{content:"";width:4px;height:14px;border-radius:2px;background:#2563eb}',
	'.run-upd{display:none;align-items:center;gap:12px;flex-wrap:wrap;background:rgba(37,99,235,.07);border:1px solid rgba(37,99,235,.35);border-radius:10px;padding:10px 14px;font-size:13px;margin-bottom:12px;line-height:1.6}',
	'.run-upd.show{display:flex}',
	'.run-upd b{font-weight:600;font-family:ui-monospace,Menlo,Consolas,monospace}',
	'.run-upd .run-upd-note{color:var(--muted-color,#8a93a6);font-size:12.5px}',
	'.run-upd a{color:var(--accent-color,#09b4ff);text-decoration:none;word-break:break-all}',
	'.run-upd a:hover{text-decoration:underline}',
	'.run-upd .run-btn-mini{border-radius:7px;padding:5px 14px;font-size:12.5px;cursor:pointer;border:1px solid #2563eb;background:#2563eb;color:#fff;font-weight:600}',
	'.run-upd .run-btn-ghost{border:none;background:transparent;color:var(--muted-color,#8a93a6);font-size:12.5px;cursor:pointer}',
	'.run-upd .run-btn-ghost:hover{color:var(--text-color,#333)}',
	'.run-disk{margin:2px 0 12px}',
	'.run-disk-lab{font-size:12.5px;color:var(--muted-color,#8a93a6);margin-bottom:6px}',
	'.run-disk-lab b{color:var(--text-color,#333);font-weight:600}',
	'.run-bar{height:8px;border-radius:4px;background:var(--border-color-high,#dfe3ec);overflow:hidden}',
	'.run-bar i{display:block;height:100%;border-radius:4px;background:#3fb27f;transition:width .3s,background .3s}',
	'.run-bar i.y{background:#e0a63c}',
	'.run-bar i.r{background:#d47c7c}',
	'.run-dropzone{border:2px dashed var(--border-color-high,#dfe3ec);border-radius:10px;padding:32px 18px;text-align:center;color:var(--muted-color,#8a93a6);cursor:pointer;transition:border-color .15s,background .15s}',
	'.run-dropzone:hover,.run-dropzone.drag{border-color:#2563eb;background:rgba(37,99,235,.05)}',
	'.run-dropzone.has-file{border-style:solid;border-color:#16a34a;background:rgba(22,163,74,.05)}',
	'.run-dz-icon{font-size:30px;line-height:1;display:block;margin-bottom:10px;opacity:.55}',
	'.run-dz-main{font-size:15px;color:var(--text-color,#333);margin-bottom:5px;font-weight:500}',
	'.run-dz-sub{font-size:12.5px}',
	'.run-file-chip{display:inline-flex;align-items:center;gap:8px;background:rgba(22,163,74,.12);color:#16a34a;border-radius:99px;padding:4px 14px;font-size:13px;margin-top:8px}',
	'.run-file-chip .ext{font-size:11px;opacity:.8}',
	'.run-progress{height:6px;border-radius:3px;background:var(--border-color-low,#e5e9f0);margin-top:14px;overflow:hidden;display:none}',
	'.run-progress-fill{height:100%;width:0;background:#2563eb;border-radius:3px;transition:width .15s linear}',
	'.run-progress-meta{display:none;margin-top:6px;font-size:12px;color:var(--muted-color,#8a93a6);justify-content:space-between}',
	'.run-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;align-items:center}',
	'.run-btn{border-radius:7px;padding:8px 16px;font-size:13.5px;cursor:pointer;border:1px solid var(--border-color-high,#dfe3ec);background:transparent;color:var(--text-color,#333);transition:border-color .12s,color .12s,background .12s;text-transform:none;font-weight:400;box-shadow:none!important;text-shadow:none!important;line-height:1.2;opacity:1!important;white-space:pre-line}',
	'.run-btn:hover{border-color:#2563eb;color:#2563eb;background:rgba(37,99,235,.05)}',
	'.run-btn.run-btn-primary{background:#2563eb;border-color:#2563eb;color:#fff}',
	'.run-btn.run-btn-primary:hover{background:#1d4fd8;color:#fff}',
	'.run-btn.run-btn-danger{color:#dc2626;border-color:rgba(220,38,38,.35);margin-left:auto}',
	'.run-btn.run-btn-danger:hover{background:rgba(220,38,38,.06);border-color:#dc2626;color:#dc2626}',
	'.run-btn.run-dl{width:100%;justify-content:center;padding:13px 16px;font-size:14px;font-weight:600;border:2px dashed #2563eb;color:#2563eb;background:rgba(37,99,235,.04);border-radius:10px;gap:8px}',
	'.run-btn.run-dl:hover{background:rgba(37,99,235,.10);border-style:solid;border-color:#2563eb;color:#2563eb}',
	'.run-btn:disabled{opacity:.45;cursor:not-allowed}',
	'.run-status{margin-top:12px;font-size:12.5px;color:var(--muted-color,#8a93a6);display:flex;align-items:center;gap:8px;min-height:18px}',
	'.run-dot{width:8px;height:8px;border-radius:50%;background:var(--muted-color,#8a93a6);flex:none}',
	'.run-dot.running{background:#2563eb;animation:runpulse 1.2s ease infinite}',
	'.run-dot.done{background:#16a34a}',
	'.run-dot.error{background:#dc2626}',
	'@keyframes runpulse{50%{opacity:.35}}',
	'.run-log-tools{margin-left:auto;display:flex;gap:14px;align-items:center;font-weight:400}',
	'.run-log-tools label{display:inline-flex;gap:5px;align-items:center;cursor:pointer;font-size:12.5px}',
	'.run-log-count{font-size:12px}',
	'.run-log-clear{border:1px solid var(--border-color-high,#dfe3ec);background:transparent;border-radius:6px;padding:3px 12px;font-size:12px;cursor:pointer;color:var(--muted-color,#8a93a6);text-transform:none}',
	'.run-log-clear:hover{color:#2563eb;border-color:#2563eb}',
	'.run-log{background:#16181d;color:#d5dae2;border-radius:8px;padding:14px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.55;height:360px;min-height:200px;overflow-y:auto;overflow-wrap:break-word;white-space:pre-wrap;user-select:text;-webkit-user-select:text;cursor:text}',
	'.run-log div{min-height:1.45em}',
	'.run-log .tl-err{color:#ff7b72}',
	'.run-log .tl-warn{color:#e3b341}',
	'.run-log .tl-ok{color:#6bd18a}',
	'.run-log .tl-dim{color:#7f8794}',
	'.run-log .log-empty{color:#7f8794}',
	'.run-log::selection,.run-log *::selection{background:#2563eb;color:#fff}',
	'.run-spin{width:11px;height:11px;border-radius:50%;border:2px solid rgba(138,147,166,.35);border-top-color:#2563eb;display:inline-block;vertical-align:-1px;margin-right:6px;animation:run-spin .7s linear infinite}',
	'@keyframes run-spin{to{transform:rotate(360deg)}}'
].join('\n');

/* GitHub octicon mark-github, inline data URI */
var GH_ICON_URI = 'url("data:image/svg+xml;charset=utf-8,' +
	encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#8a93a6"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.615-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.44 0 1.77-.015 3.195-.015 3.625 0 .36.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>') + '")';

var uploadStart = rpc.declare({
	object: 'luci-app-run',
	method: 'upload_start',
	params: ['filename', 'size']
});

var uploadFinish = rpc.declare({
	object: 'luci-app-run',
	method: 'upload_finish',
	params: ['id']
});

var precheckRun = rpc.declare({
	object: 'luci-app-run',
	method: 'precheck',
	params: ['id']
});

var runInstaller = rpc.declare({
	object: 'luci-app-run',
	method: 'run',
	params: ['id', 'args', 'sha256', 'downgrade_ok']
});

var getStatus = rpc.declare({
	object: 'luci-app-run',
	method: 'status'
});

var getVersion = rpc.declare({
	object: 'luci-app-run',
	method: 'version'
});

var getCapabilities = rpc.declare({
	object: 'luci-app-run',
	method: 'capabilities'
});

var readLog = rpc.declare({
	object: 'luci-app-run',
	method: 'read_log',
	params: ['offset']
});

var downloadStart = rpc.declare({
	object: 'luci-app-run',
	method: 'download_start',
	params: ['url']
});

var downloadStatus = rpc.declare({
	object: 'luci-app-run',
	method: 'download_status',
	params: ['id']
});

var downloadCancel = rpc.declare({
	object: 'luci-app-run',
	method: 'download_cancel',
	params: ['id']
});

var checkUpdate = rpc.declare({
	object: 'luci-app-run',
	method: 'check_update',
	params: ['force']
});

var cleanup = rpc.declare({
	object: 'luci-app-run',
	method: 'cleanup'
});

var downloadRun = rpc.declare({
	object: 'luci-app-run',
	method: 'download_run',
	params: ['url']
});

function formatBytes(size) {
	if (size >= 1024 * 1024)
		return '%.1f MB'.format(size / 1024 / 1024);

	if (size >= 1024)
		return '%.0f KB'.format(size / 1024);

	return '%d B'.format(size);
}

function fileExt(name) {
	var m = name.match(/\.(tar\.gz|tgz|run|sh|ipk|apk|zip)$/i);
	return m ? m[0].toLowerCase() : null;
}

/* ================= ANSI colored log engine ================= */

var ANSI16 = ['#6b7280', '#ff7b72', '#6bd18a', '#e3b341', '#7aa2f7', '#c792ea',
	'#56b6c2', '#b8c0cc', '#9aa2b1', '#ffa19a', '#8be0a4', '#f0c674',
	'#97bdf8', '#d9a8f0', '#7fd4de', '#e6e6e6'];

function xterm256(n) {
	if (n < 16)
		return ANSI16[n];
	if (n >= 232) {
		var g = 8 + (n - 232) * 10;
		return 'rgb(%d,%d,%d)'.format(g, g, g);
	}
	var i = n - 16;
	var r = Math.floor(i / 36), gc = Math.floor((i % 36) / 6), b = i % 6;
	function lv(v) { return v === 0 ? 0 : 55 + v * 40; }
	return 'rgb(%d,%d,%d)'.format(lv(r), lv(gc), lv(b));
}

function applySgr(style, codes) {
	var i = 0;
	if (!codes.length)
		codes = [0];

	while (i < codes.length) {
		var c = codes[i];
		if (c === 0) {
			style.fg = null; style.bg = null; style.bold = false;
			style.ul = false; style.rev = false;
		} else if (c === 1) {
			style.bold = true;
		} else if (c === 4) {
			style.ul = true;
		} else if (c === 7) {
			style.rev = true;
		} else if (c === 22) {
			style.bold = false;
		} else if (c === 24) {
			style.ul = false;
		} else if (c === 27) {
			style.rev = false;
		} else if (c === 39) {
			style.fg = null;
		} else if (c === 49) {
			style.bg = null;
		} else if (c >= 30 && c <= 37) {
			style.fg = ANSI16[c - 30];
		} else if (c >= 90 && c <= 97) {
			style.fg = ANSI16[c - 90 + 8];
		} else if (c >= 40 && c <= 47) {
			style.bg = ANSI16[c - 40];
		} else if (c >= 100 && c <= 107) {
			style.bg = ANSI16[c - 100 + 8];
		} else if (c === 38 || c === 48) {
			if (codes[i + 1] === 5 && i + 2 < codes.length) {
				var col8 = xterm256(codes[i + 2]);
				if (c === 38) style.fg = col8; else style.bg = col8;
				i += 2;
			} else if (codes[i + 1] === 2 && i + 4 < codes.length) {
				var colT = 'rgb(%d,%d,%d)'.format(codes[i + 2], codes[i + 3], codes[i + 4]);
				if (c === 38) style.fg = colT; else style.bg = colT;
				i += 4;
			}
		}
		i++;
	}
}

/* Parse one physical line honoring ANSI; returns {parts, style, hadAnsi} */
function parseAnsiLine(line, startStyle) {
	var style = { fg: startStyle.fg, bg: startStyle.bg, bold: startStyle.bold,
		ul: startStyle.ul, rev: startStyle.rev };
	var parts = [];
	var cur = '';
	var hadAnsi = false;

	function pushCur() {
		if (cur) {
			parts.push({ t: cur, s: { fg: style.fg, bg: style.bg, bold: style.bold,
				ul: style.ul, rev: style.rev } });
			cur = '';
		}
	}

	for (var i = 0; i < line.length; i++) {
		var c = line.charAt(i);

		if (c === '\x1b' && line.charAt(i + 1) === '[') {
			var m = line.substring(i).match(/^\x1b\[([0-9;?]*)([A-Za-z])/);
			if (m) {
				hadAnsi = true;
				pushCur();
				var cmd = m[2];
				if (cmd === 'm') {
					var codes = m[1] === '' ? [0] : m[1].replace(/[^0-9;]/g, '').split(';').filter(function (x) { return x !== ''; }).map(Number);
					applySgr(style, codes);
				} else if (cmd === 'K') {
					var p = m[1] === '' ? 0 : parseInt(m[1], 10);
					/* erase line (0=right,1=left,2=all): simplest faithful-enough
					 * behaviour for linear replay is to drop the current content */
					if (p !== 1) { parts = []; cur = ''; }
				}
				i += m[0].length - 1;
				continue;
			}
		}

		if (c === '\x1b' && (line.charAt(i + 1) === ']' || line.charAt(i + 1) === 'P')) {
			/* OSC / DCS sequences: skip until BEL or ST */
			var j = i + 2;
			while (j < line.length) {
				if (line.charAt(j) === '\x07') { i = j; break; }
				if (line.charAt(j) === '\x1b' && line.charAt(j + 1) === '\\') { i = j + 1; break; }
				j++;
			}
			if (j >= line.length) i = line.length;
			continue;
		}

		cur += c;
	}

	pushCur();
	return { parts: parts, style: style, hadAnsi: hadAnsi };
}

/* keyword heuristics for plain (colorless) installer output */
var RE_ERR = /(error|fatal|fail(ed|ure)?s?\b|cannot|no such|not found|denied|unable to|conflict|corrupt|invalid|broken|错误|失败|无法|不存在|冲突|拒绝)/i;
var RE_WARN = /(warning|warn\b|deprecated|跳过|警告|注意)/i;
var RE_OK = /(\bok\b|okay|success\w*|\bdone\b|completed|finished|installed|configured|verified|\[ok\]|完成|成功|✅)/i;
/* apk 收尾的 "N error; X MiB in Y packages" 摘要行与后端复核纠正标记:
 * 标记出现后把先前那条摘要降级为黄色,真失败(无标记)保持红色 */
var RE_ERRCOUNT_SUMMARY = /^\s*\d+\s+errors?\s*;.*\bMiB in\b/i;
var RE_CORRECTION = /已经安装|already installed|installed DB|纠正为成功/;

function classifyPlainLine(line) {
	if (RE_ERR.test(line))
		return 'tl-err';
	if (RE_WARN.test(line))
		return 'tl-warn';
	if (line.indexOf('luci-app-run:') !== -1)
		return 'tl-dim';
	if (RE_OK.test(line))
		return 'tl-ok';
	return '';
}

var ERROR_I18N = {
	'Missing filename': 'err_missing_file',
	'File is larger than 256 MiB': 'err_toobig',
	'Only .run, .sh, .ipk, .apk, .zip and .tar.gz files are accepted': 'err_fmt',
	'Only .run, .sh, .zip, .tar.gz, .ipk and .apk files are supported for download': 'only_run',
	'Unable to create upload directory': 'err_tmp',
	'Unable to create upload file': 'err_tmp',
	'Unable to create run directory': 'err_tmp',
	'Unable to create download directory': 'err_tmp',
	'Unable to chmod uploaded file': 'err_tmp',
	'Invalid upload id': 'err_expired',
	'Unknown upload id': 'err_expired',
	'Invalid id': 'err_expired',
	'Unknown download id': 'err_expired',
	'Missing chunk data': 'err_upload',
	'Unable to decode upload chunk': 'err_upload',
	'Uploaded file is empty': 'err_empty',
	'Upload size mismatch': 'err_mismatch',
	'Missing URL': 'err_nourl',
	'Another installer is already running': 'err_busy',
	'Uploaded file is not executable. Please check file permissions.': 'err_noexec',
	'Cannot clean up while installer is running': 'err_busy_clean',
	'Unknown method': 'err_internal'
};

function friendlyError(msg) {
	if (!msg)
		return _('err_internal');
	if (ERROR_I18N[msg])
		return _(ERROR_I18N[msg]);
	return _('操作失败：%s', msg).replace('%s', msg);
}

function showTipModal(message) {
	ui.showModal(_('tip_title'), [
		E('p', { style: 'margin:4px 0 18px;line-height:1.75;white-space:pre-line' }, [message]),
		E('div', { class: 'right' }, [
			E('button', {
				class: 'cbi-button cbi-button-apply',
				click: function (ev) {
					ev.stopPropagation();
					ui.hideModal();
				}
			}, _('got_it'))
		])
	]);
}

return view.extend({
	handleSave: null,
	handleReset: null,
	handleSaveApply: null,

	logOffset: 0,
	currentUploadId: null,
	currentFileType: null,
	currentFileName: null,
	appVersion: '',
	capabilities: { opkg: 1, apk: 1 },
	active: false,
	logTimer: null,

	/* log rendering state */
	logLineBuf: '',
	logStyle: { fg: null, bg: null, bold: false, ul: false, rev: false },
	logTailEl: null,
	logLines: 0,

	/* ui element refs (set in render) */
	els: null,

	load: function () {
		var self = this;

		return loadI18N().catch(function () {}).then(function () {
			return Promise.all([
				getVersion().catch(function () { return null; }),
				getCapabilities().catch(function () { return null; }),
				getStatus().catch(function () { return {}; })
			]);
		}).then(function (res) {
			var ver = res[0], cap = res[1], status = res[2] || {};

			if (ver && ver.version && ver.version !== 'unknown') {
				self.appVersion = ver.version;
				var stored = localStorage.getItem('luci-app-run-version');
				localStorage.setItem('luci-app-run-version', self.appVersion);
				if (stored && stored !== self.appVersion) {
					window.location.reload();
					return status;
				}
			}

			if (cap) {
				self.capabilities = {
					opkg: cap.opkg || 0,
					apk: cap.apk || 0
				};
			}

			if (status.running)
				self.active = true;

			return status;
		});
	},

	render: function (status) {
		var self = this;

		if (!document.getElementById('luci-app-run-style')) {
			document.head.appendChild(E('style', { id: 'luci-app-run-style', type: 'text/css' }, [CSS]));
			var ghRule = document.createElement('style');
			ghRule.id = 'luci-app-run-gh-style';
			ghRule.textContent = '.run-gh{-webkit-mask:no-repeat center/18px;mask:no-repeat center/18px;' +
				'-webkit-mask-image:' + GH_ICON_URI + ';mask-image:' + GH_ICON_URI + '}';
			document.head.appendChild(ghRule);
		}

		var fileInput = E('input', { type: 'file', accept: '.run,.sh,.ipk,.apk,.zip,.tgz,.gz,.tar.gz', style: 'display:none' });

		var dzMain = E('div', { class: 'run-dz-main' }, _('drop_tip'));
		var dzFile = E('div', { class: 'run-dz-file' });

		var progress = E('div', { class: 'run-progress' }, [
			E('div', { class: 'run-progress-fill' })
		]);
		var progressFill = progress.firstChild;
		var progressMeta = E('div', { class: 'run-progress-meta' }, [
			E('span', {}), E('span', {})
		]);

		var stDot = E('span', { class: 'run-dot' });
		var stText = E('span', {}, _('ready'));

		var log = E('div', { class: 'run-log' }, [
			E('span', { class: 'log-empty' }, _('log_empty'))
		]);
		var logCount = E('span', { class: 'run-log-count' });
		var follow = E('input', { type: 'checkbox', checked: true });

		var retryButton = E('button', {
			class: 'run-btn run-btn-primary',
			style: 'display:none',
			click: function (ev) {
				ev.preventDefault();
				if (self.currentFileType === '.sh')
					self.showInputModal(_('script_args'), _('args_hint'), _('args_note'),
						function (v) { self.startRun(v.trim()); });
				else
					self.startRun('');
			}
		}, _('execute'));

		var updBanner = E('div', { class: 'run-upd' });

		var diskLab = E('div', { class: 'run-disk-lab' }, '');
		var diskFill = E('i', {}, '');
		var diskWrap = E('div', { class: 'run-disk', style: 'display:none' }, [
			diskLab,
			E('div', { class: 'run-bar' }, [diskFill])
		]);

		var dropzone = E('div', {
			class: 'run-dropzone',
			click: function () {
				if (self.active) {
					showTipModal(_('busy_wait'));
					return;
				}
				fileInput.value = '';
				fileInput.click();
			},
			dragover: function (ev) { ev.preventDefault(); dropzone.classList.add('drag'); },
			dragleave: function () { dropzone.classList.remove('drag'); },
			drop: function (ev) {
				ev.preventDefault();
				dropzone.classList.remove('drag');
				if (ev.dataTransfer.files && ev.dataTransfer.files.length)
					self.handleFile(ev.dataTransfer.files[0]);
			}
		}, [
			E('span', { class: 'run-dz-icon' }, '↲'),
			dzMain,
			E('div', { class: 'run-dz-sub' }, _('drop_sub')),
			dzFile,
			retryButton
		]);

		fileInput.addEventListener('change', function () {
			var f = fileInput.files && fileInput.files[0];
			fileInput.value = '';
			if (f)
				self.handleFile(f);
		});

		var cleanButton = E('button', {
			class: 'run-btn run-btn-danger',
			click: function (ev) {
				ev.preventDefault();

				cleanup().then(function (res) {
					if (res && res.error)
						throw new Error(res.error);

					self.resetUploadState();
					self.active = false;
					self.stopTimer();
					self.prevRunning = false;
					self.autoCleanType = null;

					dropzone.classList.remove('has-file');
					dzFile.textContent = '';
					dzMain.textContent = _('drop_tip');
					retryButton.style.display = 'none';
					progress.style.display = 'none';
					progressFill.style.width = '0%';

					self.clearLogView(log);
					logCount.textContent = '';
					stDot.className = 'run-dot done';
					stText.textContent = _('clean_done');
				}).catch(function (err) {
					stDot.className = 'run-dot error';
					ui.addNotification(null, E('p', [friendlyError(err.message || String(err))]), 'danger');
				});
			}
		}, _('clean_up'));

		var cancelDl = E('button', {
			class: 'run-btn',
			style: 'display:none',
			click: function (ev) {
				ev.preventDefault();
				self.cancelDownload();
			}
		}, _('cancel_download'));

		var downloadButton = E('button', {
			class: 'run-btn run-dl',
			click: function (ev) {
				ev.preventDefault();
				if (self.active) {
					showTipModal(_('busy_wait'));
					return;
				}
				self.showInputModal(_('download_run'), _('download_url'), _('download_note'), function (value) {
					var url = value.trim();
					var filename = url.split('/').pop().split('?')[0];
					if (!filename.match(/\.(tar\.gz|tgz|run|sh|zip|ipk|apk)($|\?)/i)) {
						showTipModal(_('only_run'));
						return;
					}
					/* GitHub links are often slow in mainland China: offer a proxy prefix */
					if (/^(https?:\/\/)?(raw\.githubusercontent\.com|github\.com)\//i.test(url)) {
						self.offerGithubAccelerated(url);
						return;
					}
					self.clearLogView(log);
					self.startDownload(url);
				});
			}
		}, '⬇  ' + _('download_run'));

		self.els = {
			dropzone: dropzone,
			dzMain: dzMain,
			diskWrap: diskWrap,
			diskLab: diskLab,
			diskFill: diskFill,
			updBanner: updBanner,
			dzFile: dzFile,
			progress: progress,
			progressFill: progressFill,
			progressMeta: progressMeta,
			stDot: stDot,
			stText: stText,
			retryButton: retryButton,
			cancelDl: cancelDl,
			log: log,
			logCount: logCount,
			follow: follow
		};

		if (status && status.disk_total_kb)
			self.updateDisk(status.disk_total_kb, status.disk_avail_kb);

		checkUpdate(0).then(function (r) {
			if (!r || r.error || !r.has_update)
				return;
			var skipKey = 'luci-app-run-skip';
			if (localStorage.getItem(skipKey) === r.latest)
				return;
			self.showUpgradeBanner(r);
		}).catch(function () { });

		if (this.active)
			this.startTimer();

		this.applyStatus(status);

		var verEl = E('span', { class: 'run-ver' }, self.appVersion ? ('v' + self.appVersion.replace(/-r0$/, '')) : '');
		if (!self.appVersion)
			verEl.style.display = 'none';

		var chkBtn = E('button', { class: 'run-chk' }, _('chk_update'));
		chkBtn.addEventListener('click', function (ev) {
			ev.preventDefault();
			chkBtn.setAttribute('disabled', '');
			chkBtn.innerHTML = '';
			chkBtn.appendChild(E('span', { class: 'run-spin' }));
			chkBtn.appendChild(document.createTextNode(_('chk_busy')));
			checkUpdate(1).then(function (r) {
				chkBtn.removeAttribute('disabled');
				chkBtn.textContent = _('chk_update');
				if (!r || r.error) {
					showTipModal(_('chk_fail'));
					return;
				}
				if (r.has_update) {
					/* 主动检查视为用户意愿,无视"不再提醒"记录 */
					self.showUpgradeBanner(r);
				} else {
					if (self.els && self.els.updBanner)
						self.els.updBanner.classList.remove('show');
					showTipModal(_('chk_latest', r.current || self.appVersion || ''));
				}
			}).catch(function () {
				chkBtn.removeAttribute('disabled');
				chkBtn.textContent = _('chk_update');
				showTipModal(_('chk_fail'));
			});
		});

		return E('div', { class: 'cbi-map run-page' }, [
			E('h2', {}, [
				_('title'),
				verEl,
				chkBtn,
				E('a', {
					class: 'run-gh',
					href: PROJECT_URL,
					target: '_blank',
					rel: 'noreferrer noopener',
					title: _('gh_home')
				})
			]),
			E('div', { class: 'run-card' }, [
				E('div', { class: 'run-card-title' }, _('upload_title')),
				updBanner,
				diskWrap,
				dropzone,
				progress,
				progressMeta,
				E('div', { class: 'run-btns' }, [
					downloadButton,
					cancelDl,
					cleanButton
				]),
				E('div', { class: 'run-status' }, [stDot, stText]),
				fileInput
			]),

			E('div', { class: 'run-card' }, [
				E('div', { class: 'run-card-title' }, [
					_('log_title'),
					E('div', { class: 'run-log-tools' }, [
						logCount,
						E('label', {}, [follow, _('follow_log')]),
						E('button', {
							class: 'run-log-clear',
							click: function (ev) {
								ev.preventDefault();
								self.copyLog(log, ev.target);
							}
						}, _('copy_log')),
						E('button', {
							class: 'run-log-clear',
							click: function (ev) {
								ev.preventDefault();
								self.clearLogView(log);
								logCount.textContent = '';
							}
						}, _('clear_log'))
					])
				]),
				log
			])
		]);
	},

	applyStatus: function (status) {
		if (!status || !this.els) return;

		if (status.running) {
			this.els.stDot.className = 'run-dot running';
			this.els.stText.textContent = _('running');
		} else if (status.file) {
			this.els.stText.textContent = _('last_file', status.file);
		}
	},

	resetUploadState: function () {
		this.currentUploadId = null;
		this.currentFileType = null;
		this.currentFileName = null;
		this.logOffset = 0;
	},

	askDowngrade: function (pc, args) {
		var self = this;
		var els = this.els;
		var body = pc.self ? _('dg_self', pc.pkg, pc.installed, pc.incoming) : _('dg_other', pc.pkg, pc.installed, pc.incoming);
		ui.showModal(_('tip_title'), [
			E('p', { style: 'margin:4px 0 10px;line-height:1.75;white-space:pre-line' }, [body]),
			E('div', { class: 'right' }, [
				E('button', { class: 'cbi-button', click: function (e) { e.stopPropagation(); ui.hideModal(); } }, _('cancel')),
				E('button', {
					class: 'cbi-button cbi-button-negative',
					click: function (e) {
						e.stopPropagation();
						ui.hideModal();
						self.downgradeOk = '1';
						self.downgrading = true;
						self.active = true;
						els.dzMain.textContent = _('drop_uploading');
						els.stText.textContent = _('starting');
						els.stDot.className = 'run-dot';
						runInstaller(self.currentUploadId, args || '', self.upgradeSha || '', '1').then(function (res) {
							self.downgradeOk = '';
							if (res && res.error) throw new Error(res.error);
							self.logOffset = 0;
							self.prevRunning = true;
							els.dzMain.textContent = _('running');
							els.stDot.className = 'run-dot running';
							if (self.currentFileType === '.sh' || self.currentFileType === '.run' || self.currentFileType === '.zip' || self.currentFileType === '.tar.gz' || self.currentFileType === '.tgz')
								self.autoCleanType = self.currentFileType;
							els.stText.textContent = _('started', res.pid);
							self.startTimer();
						}).catch(function (err) {
							self.downgradeOk = '';
							self.active = false;
							self.showRetry();
							els.stDot.className = 'run-dot error';
							ui.addNotification(null, E('p', [friendlyError(err.message || String(err))]), 'danger');
						});
					}
				}, _('dg_confirm'))
			])
		]);
	},

	showUpgradeBanner: function (r) {
		var self = this;
		var els = this.els;
		if (!els || !els.updBanner)
			return;
		var b = els.updBanner;
		b.innerHTML = '';
		var t = _('upd_found').split(/%s/);
		b.appendChild(document.createTextNode(t[0] || ''));
		b.appendChild(E('b', {}, r.latest));
		b.appendChild(document.createTextNode((t[1] || '') + ' '));
		b.appendChild(E('b', {}, r.current || ''));
		if (r.note) {
			b.appendChild(document.createTextNode('· '));
			/* note 里的 http(s) 地址自动变成可点链接,直达 Release */
			var _np = String(r.note).split(/(https?:\/\/[^\s]+)/g);
			for (var _ni = 0; _ni < _np.length; _ni++) {
				if (/^https?:\/\//.test(_np[_ni]))
					b.appendChild(E('a', { href: _np[_ni], target: '_blank', rel: 'noopener' }, _np[_ni]));
				else if (_np[_ni])
					b.appendChild(document.createTextNode(_np[_ni]));
			}
		}
		b.appendChild(E('span', { style: 'flex:1' }));
		b.appendChild(E('button', {
			class: 'run-btn-mini',
			click: function (ev) {
				ev.preventDefault();
				ui.showModal(_('tip_title'), [
					E('p', { style: 'margin:4px 0 18px;line-height:1.75;white-space:pre-line' },
						_('upd_confirm', r.latest, r.current || '')),
					E('div', { class: 'right' }, [
						E('button', { class: 'cbi-button', click: function (e) { e.stopPropagation(); ui.hideModal(); } }, _('cancel')),
						E('button', {
							class: 'cbi-button cbi-button-apply',
							click: function (e) {
								e.stopPropagation();
								ui.hideModal();
								var url = self.capabilities && self.capabilities.apk ? r.url_apk : r.url_ipk;
								if (!url) {
									showTipModal(_('upd_fail'));
									return;
								}
								self.upgrading = true;
								self.upgradeSha = (self.capabilities && self.capabilities.apk) ? (r.sha256_apk || '') : (r.sha256_ipk || '');
								self.startDownload(url);
							}
						}, _('upd_now'))
					])
				]);
			}
		}, _('upd_now')));
		b.appendChild(E('button', {
			class: 'run-btn-ghost',
			click: function (ev) {
				ev.preventDefault();
				localStorage.setItem('luci-app-run-skip', r.latest);
				b.classList.remove('show');
			}
		}, _('upd_skip')));
		b.classList.add('show');
	},

	fmtKB: function (kb) {
		if (kb >= 1048576)
			return (kb / 1048576).toFixed(2) + ' GB';
		if (kb >= 1024)
			return Math.round(kb / 1024) + ' MB';
		return kb + ' KB';
	},

	updateDisk: function (totalKb, availKb) {
		var els = this.els;
		if (!els || !totalKb || totalKb <= 0 || availKb < 0)
			return;
		var usedKb = totalKb - availKb;
		var pct = Math.round(usedKb / totalKb * 100);
		/* 小闪存友好:剩余 <40MB 柔和红, <=100MB 黄, 其余绿 */
		var cls = availKb < 40960 ? 'r' : (availKb <= 102400 ? 'y' : '');
		els.diskWrap.style.display = '';
		els.diskLab.innerHTML = '';
		var parts = _('disk_line').split(/%s/);
		els.diskLab.appendChild(document.createTextNode(parts[0]));
		els.diskLab.appendChild(E('b', {}, pct + '%'));
		els.diskLab.appendChild(document.createTextNode(parts[1]));
		els.diskLab.appendChild(E('b', {}, this.fmtKB(usedKb)));
		els.diskLab.appendChild(document.createTextNode(parts[2]));
		els.diskLab.appendChild(E('b', {}, this.fmtKB(totalKb)));
		els.diskLab.appendChild(document.createTextNode(parts[3]));
		els.diskLab.appendChild(E('b', {}, this.fmtKB(availKb)));
		els.diskLab.appendChild(document.createTextNode(parts[4] || ''));
		els.diskFill.style.width = Math.max(2, Math.min(100, pct)) + '%';
		els.diskFill.className = cls;
	},

	/* fast log streaming: L.Poll ticks at 5s granularity, so drive our own timer */
	startTimer: function () {
		var self = this;
		if (this.logTimer)
			return;
		this.refreshLog();
		this.logTimer = setInterval(function () { self.refreshLog(); }, 300);
	},

	stopTimer: function () {
		if (this.logTimer) {
			clearInterval(this.logTimer);
			this.logTimer = null;
		}
	},

	/* -------- file entry point: validate -> upload -> auto run -------- */
	handleFile: function (file) {
		var self = this;
		var els = this.els;

		if (this.active) {
			showTipModal(_('busy_wait'));
			return;
		}

		var ext = fileExt(file.name);

		/* 1) supported format guard (before wasting any upload bytes) */
		if (!ext) {
			var dot = file.name.lastIndexOf('.');
			var shownExt = dot > -1 ? file.name.substring(dot).toLowerCase() : _('no_extension');
			els.stDot.className = 'run-dot error';
			els.stText.textContent = _('unsupported_short', file.name);
			showTipModal(_('unsupported_fmt', shownExt));
			return;
		}

		/* 2) package format vs system guard */
		if (ext === '.ipk' && !this.capabilities.opkg) {
			els.stDot.className = 'run-dot error';
			els.stText.textContent = _('err_short_ipk');
			showTipModal(_('err_no_opkg'));
			return;
		}
		if (ext === '.apk' && !this.capabilities.apk) {
			els.stDot.className = 'run-dot error';
			els.stText.textContent = _('err_short_apk');
			showTipModal(_('err_no_apk'));
			return;
		}

		/* 3) .apk extension is shared with Android apps: probe the file header
		 *    before spending upload bandwidth on a phone package */
		if (ext === '.apk') {
			els.stText.textContent = _('checking_apk');
			return this.probeApkHeader(file).then(function (kind) {
				if (kind === 'android') {
					els.stDot.className = 'run-dot error';
					els.stText.textContent = _('err_android_short');
					showTipModal(_('err_android_apk'));
					return;
				}
				if (kind === 'unknown') {
					els.stDot.className = 'run-dot error';
					els.stText.textContent = _('err_unknown_apk_short');
					showTipModal(_('err_unknown_apk'));
					return;
				}
				return self.beginUpload(file, ext);
			});
		}

		return this.beginUpload(file, ext);
	},

	/* OpenWrt apk: "ADBd" (adb v3 container) or gzip stream (legacy v2).
	 * Android apk: ZIP ("PK\x03\x04"). Read first 8 bytes locally. */
	probeApkHeader: function (file) {
		return new Promise(function (resolve) {
			var fr = new FileReader();
			fr.onload = function () {
				var b = new Uint8Array(fr.result);
				if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4B && b[2] >= 3 && b[2] <= 8)
					resolve('android');
				else if (b.length >= 4 && b[0] === 0x41 && b[1] === 0x44 && b[2] === 0x42 && b[3] === 0x64)
					resolve('adb');
				else if (b.length >= 2 && b[0] === 0x1F && b[1] === 0x8B)
					resolve('legacy');
				else
					resolve('unknown');
			};
			fr.onerror = function () { resolve('unknown'); };
			try {
				fr.readAsArrayBuffer(file.slice(0, 8));
			} catch (e) {
				resolve('unknown');
			}
		});
	},

	beginUpload: function (file, ext) {
		var self = this;
		var els = this.els;

		this.resetUploadState();
		this.currentFileType = ext;
		this.currentFileName = file.name;
		els.retryButton.style.display = 'none';
		els.dropzone.classList.remove('has-file');
		els.dzFile.textContent = '';
		els.dzMain.textContent = _('drop_uploading');
		els.progress.style.display = 'block';
		els.progressFill.style.width = '0%';
		els.progressMeta.style.display = 'flex';
		els.progressMeta.children[0].textContent = file.name;
		els.progressMeta.children[1].textContent = '0%';
		els.stDot.className = 'run-dot';
		els.stText.textContent = _('prepare_upload', file.name, formatBytes(file.size));

		return uploadStart(file.name, file.size).then(function (res) {
			if (res && res.error)
				throw new Error(res.error);

			self.currentUploadId = res.id;
			return self.uploadViaCGI(res, file);
		}).catch(function (err) {
			els.progress.style.display = 'none';
			els.progressMeta.style.display = 'none';
			els.dzMain.textContent = _('drop_tip');
			els.stDot.className = 'run-dot error';
			els.stText.textContent = _('upload_failed');
			if (err && err.message)
				ui.addNotification(null, E('p', [friendlyError(err.message)]), 'danger');
		});
	},

	uploadViaCGI: function (session, file) {
		var self = this;
		var els = this.els;
		var ext = this.currentFileType;
		var url = '/cgi-bin/luci-app-run-upload?id=' +
			encodeURIComponent(session.id) + '&token=' + encodeURIComponent(session.token);

		return new Promise(function (resolve, reject) {
			var xhr = new XMLHttpRequest();
			xhr.open('POST', url, true);
			xhr.setRequestHeader('Content-Type', 'application/octet-stream');

			xhr.upload.onprogress = function (ev) {
				if (!ev.lengthComputable) return;
				var pct = Math.floor(ev.loaded * 100 / ev.total);
				els.progressFill.style.width = pct + '%';
				els.progressMeta.children[1].textContent = pct + '%';
				els.stText.textContent = _('uploading', file.name, pct);
			};

			xhr.onerror = function () {
				reject(new Error(_('upload_err')));
			};

			xhr.onload = function () {
				els.progressFill.style.width = '100%';
				els.progressMeta.children[1].textContent = '100%';

				var done = function () {
					els.progressFill.style.transition = 'width .7s cubic-bezier(.33,0,.2,1)';
					els.progressFill.style.width = '100%';
					els.progressMeta.children[1].textContent = '100%';
					els.dropzone.classList.add('has-file');
					els.dzFile.innerHTML = '';
					els.dzFile.appendChild(E('span', { class: 'run-file-chip' }, [
						file.name,
						E('span', { class: 'ext' }, formatBytes(file.size) + ' · ' + ext)
					]));
					els.stDot.className = 'run-dot done';
					els.stText.textContent = _('upload_done', file.name, formatBytes(file.size));

					/* auto-run after the bar's closing animation lands */
					setTimeout(function () {
						els.progressFill.style.transition = '';
						els.progress.style.display = 'none';
						els.progressMeta.style.display = 'none';
						els.dzMain.textContent = _('drop_uploading');
						self.clearLogView(els.log);
					if (ext === '.sh') {
						self.showInputModal(_('script_args'), _('args_hint'), _('args_note'),
							function (v) { self.startRun(v.trim()); },
							function () { self.showRetry(); });
					} else {
						self.startRun('');
					}
					}, 850);
					resolve();
				};

				uploadFinish(session.id).then(done).catch(done);
			};

			xhr.send(file);
		});
	},

	showRetry: function () {
		var els = this.els;
		els.dzMain.textContent = _('drop_uploaded_idle');
		els.retryButton.style.display = '';
		els.stDot.className = 'run-dot';
		els.stText.textContent = _('upload_idle_cancelled');
	},

	/* -------- run / download -------- */
	startRun: function (args) {
		var self = this;
		var els = this.els;

		if (!this.currentUploadId)
			return;

		/* dedupe: a task is already running (e.g. leaked timers racing to
		   auto-run after download) - silently ignore the duplicate */
		if (this.active)
			return;

		this.active = true;
		this.autoCleanType = null;
		this.downgrading = false;
		els.retryButton.style.display = 'none';
		els.dzMain.textContent = _('drop_uploading');
		els.stText.textContent = _('prechecking');
		els.stDot.className = 'run-dot';

		/* 安装前预检:run/zip 内容与系统包管理器不匹配时,在安装开始前就弹窗拦截 */
		return precheckRun(this.currentUploadId).then(function (pc) {
			if (pc && !pc.error && pc.compatible === 0) {
				self.active = false;
				els.dzMain.textContent = _('drop_tip');
				els.stText.textContent = _('ready');
				els.stDot.className = 'run-dot';
				showTipModal(_('precheck_' + (pc.reason || 'no_packages')));
				return;
			}
			/* 预检通过或预检本身异常(放行不误杀) */
			els.stText.textContent = _('starting');
			/* 载荷含 luci-app-run 自身(含降级/升级) -> 完成后走 3.2s 自动刷新 */
			if (pc && !pc.error && pc.self)
				self.upgrading = true;
			if (pc && !pc.error && pc.downgrade) {
				self.active = false;
				els.dzMain.textContent = _('drop_tip');
				els.stDot.className = 'run-dot';
				els.stText.textContent = _('ready');
				if (pc.blocked) { showTipModal(_('dg_blocked', pc.incoming || '')); return; }
				self.askDowngrade(pc, args || '');
				return;
			}
			return runInstaller(self.currentUploadId, args || '', self.upgradeSha || '', self.downgradeOk || '');
		}).then(function (res) {
			/* 预检拦截/降级询问分支会提前 return,这里必须判空防止读 undefined.pid */
			if (!res)
				return;
			if (res && res.error) {
				if (res.error === 'ERR_NO_OPKG') {
					self.active = false;
					showTipModal(_('err_no_opkg'));
					return;
				} else if (res.error === 'ERR_NO_APK') {
					self.active = false;
					showTipModal(_('err_no_apk'));
					return;
				} else if (res.error === 'ERR_DOWNGRADE_CONFIRM') {
					self.active = false;
					els.dzMain.textContent = _('drop_tip');
					els.stText.textContent = _('ready');
					els.stDot.className = 'run-dot';
					precheckRun(self.currentUploadId).then(function (pc2) {
						if (pc2 && pc2.blocked) showTipModal(_('dg_blocked', pc2.incoming || ''));
						else if (pc2 && pc2.downgrade) self.askDowngrade(pc2, args || '');
						else showTipModal(_('dg_generic_confirm'));
					}).catch(function () { showTipModal(_('dg_generic_confirm')); });
					return;
				} else if (res.error === 'ERR_CHECKSUM') {
					self.active = false;
					self.upgrading = false;
					self.upgradeSha = null;
					self.downgrading = false;
					showTipModal(_('err_checksum'));
					return;
				} else if (res.error === 'ERR_ANDROID_APK') {
					self.active = false;
					showTipModal(_('err_android_apk'));
					return;
				}
				/* 后端兜底拦截 → 统一用"温馨提示"弹窗展示(与前端预检同款文案) */
				var _gate = {
					'This installer is for OpenWrt 25.x': 'precheck_apk_on_opkg',
					'This installer is for OpenWrt 24.x': 'precheck_ipk_on_apk',
					'No .ipk or .apk packages were found': 'precheck_no_packages'
				};
				for (var _g in _gate) {
					if (res.error.indexOf(_g) === 0) {
						self.active = false;
						els.dzMain.textContent = _('drop_tip');
						els.stText.textContent = _('ready');
						els.stDot.className = 'run-dot';
						showTipModal(_(_gate[_g]));
						return;
					}
				}
				throw new Error(res.error);
			}

			self.logOffset = 0;
			self.prevRunning = true;
			els.dzMain.textContent = _('running');
			els.stDot.className = 'run-dot running';
			if (self.currentFileType === '.sh' || self.currentFileType === '.run' || self.currentFileType === '.zip' || self.currentFileType === '.tar.gz' || self.currentFileType === '.tgz')
				self.autoCleanType = self.currentFileType;
			els.stText.textContent = _('started', res.pid);
			self.startTimer();
		}).catch(function (err) {
			self.active = false;
			self.showRetry();
			els.stDot.className = 'run-dot error';
			if (err && err.message === 'Another installer is already running') {
				showTipModal(_('err_busy'));
				return;
			}
			ui.addNotification(null, E('p', [friendlyError(err.message || String(err))]), 'danger');
		});
	},

	startDownload: function (url) {
		var self = this;
		var els = this.els;

		els.stDot.className = 'run-dot running';
		els.stText.textContent = _('download_starting');
		els.progress.style.display = 'block';
		els.progressFill.style.width = '0%';
		els.progressFill.style.opacity = '1';
		els.progressMeta.style.display = 'flex';
		els.progressMeta.children[0].textContent = '';
		els.progressMeta.children[1].textContent = '0%';
		els.cancelDl.style.display = '';
		this.dlId = null;
		if (this.dlTimer) {
			clearInterval(this.dlTimer);
			this.dlTimer = null;
		}

		return downloadStart(url).then(function (res) {
			if (res && res.error)
				throw new Error(res.error);

			var id = res.id;
			var base = res.total || 0;
			self.dlId = id;
			els.progressMeta.children[0].textContent = res.filename || '';

			var handle = setInterval(function () {
				/* leaked timers from earlier downloads must retire themselves:
				   only the current download id owns auto-run */
				if (self.dlId !== id) {
					clearInterval(handle);
					if (self.dlTimer === handle)
						self.dlTimer = null;
					return;
				}
				downloadStatus(id).then(function (s) {
					if (!s || s.error) {
						clearInterval(handle);
						if (self.dlTimer === handle)
							self.dlTimer = null;
						return;
					}

					var size = s.size || 0;
					var tot = s.total || base || 0;
					var shown;

					if (tot > 0) {
						var pct = Math.min(99, Math.floor(size * 100 / tot));
						els.progressFill.style.width = pct + '%';
						shown = pct + '%';
						els.progressMeta.children[1].textContent = shown + ' · ' + formatBytes(size);
					} else {
						els.progressFill.style.width = '100%';
						els.progressFill.style.opacity = '.45';
						shown = formatBytes(size);
						els.progressMeta.children[1].textContent = shown;
					}
					els.stText.textContent = _('downloading_pct', res.filename || '', shown);

					if (s.state === 'done') {
						clearInterval(self.dlTimer);
						self.dlTimer = null;
						els.cancelDl.style.display = 'none';
						/* 拉满动画:无论还剩多少,统一用一段补间收尾,给足仪式感 */
						els.progressFill.style.transition = 'width .7s cubic-bezier(.33,0,.2,1)';
						els.progressFill.style.width = '100%';
						els.progressFill.style.opacity = '1';
						els.progressMeta.children[1].textContent = '100%';
						els.stText.textContent = _('download_done_run');

						setTimeout(function () {
							els.progressFill.style.transition = '';
							els.progress.style.display = 'none';
							els.progressMeta.style.display = 'none';
							self.currentUploadId = id;
							self.currentFileName = res.filename;
							self.currentFileType = fileExt(res.filename || 'x.run') || '.run';
							self.clearLogView(els.log);
							self.startRun('');
						}, 850);
					} else if (s.state === 'failed') {
						clearInterval(self.dlTimer);
						self.dlTimer = null;
						els.cancelDl.style.display = 'none';
						els.progress.style.display = 'none';
						els.progressMeta.style.display = 'none';
						els.stDot.className = 'run-dot error';
						els.stText.textContent = _('download_failed_short');
					}
				}).catch(function () { });
			}, 500);
			self.dlTimer = handle;
		}).catch(function (err) {
			if (self.dlTimer) {
				clearInterval(self.dlTimer);
				self.dlTimer = null;
			}
			els.cancelDl.style.display = 'none';
			els.progress.style.display = 'none';
			els.progressFill.style.opacity = '1';
			els.stDot.className = 'run-dot error';
			if (err && err.message === 'Another installer is already running') {
				els.stText.textContent = _('err_busy_short');
				showTipModal(_('err_busy'));
				return;
			}
			els.stText.textContent = _('download_failed_short');
			if (err && err.message)
				ui.addNotification(null, E('p', [friendlyError(err.message)]), 'danger');
		});
	},

	cancelDownload: function () {
		var self = this;
		var els = this.els;

		if (this.dlTimer) {
			clearInterval(this.dlTimer);
			this.dlTimer = null;
		}

		return downloadCancel(this.dlId || 'none').then(function () {
			els.cancelDl.style.display = 'none';
			els.progress.style.display = 'none';
			els.progressMeta.style.display = 'none';
			els.progressFill.style.width = '0%';
			els.progressFill.style.opacity = '1';
			els.stDot.className = 'run-dot';
			els.stText.textContent = _('download_cancelled');
		}).catch(function () {
			els.cancelDl.style.display = 'none';
			els.progress.style.display = 'none';
			els.progressMeta.style.display = 'none';
		});
	},

	/* -------- modal input (args / download url) -------- */
	showInputModal: function (title, placeholder, note, callback, onCancel) {
		var input = E('input', {
			type: 'text',
			placeholder: placeholder,
			style: 'width:100%;box-sizing:border-box',
			keydown: function (ev) {
				if (ev.key === 'Enter' || ev.keyCode === 13) {
					ev.preventDefault();
					okButton.click();
				}
			}
		});

		var okButton = E('button', {
			class: 'cbi-button cbi-button-apply',
			click: function (ev) {
				ev.stopPropagation();
				ui.hideModal();
				callback(input.value || '');
			}
		}, _('confirm'));

		var children = [input];
		if (note)
			children.push(E('div', { class: 'run-dz-sub', style: 'margin-top:8px' }, [note]));
		children.push(E('div', { class: 'right' }, [
			E('button', {
				class: 'cbi-button',
				click: function (ev) {
					ev.stopPropagation();
					ui.hideModal();
					if (onCancel)
						onCancel();
				}
			}, _('cancel')),
			okButton
		]));

		var modal = ui.showModal(title, children);

		if (modal) {
			var field = modal.querySelector('input[type=text]');
			if (field)
				setTimeout(function () { field.focus(); }, 50);
		}
	},

	/* -------- copy log (clipboard with http fallback) -------- */
	copyLog: function (log, btn) {
		var text = log.innerText;
		var flash = function () {
			btn.textContent = _('copied');
			setTimeout(function () { btn.textContent = _('copy_log'); }, 1500);
		};
		var legacy = function () {
			var ta = E('textarea', { style: 'position:fixed;top:-9999px;opacity:0' });
			ta.value = text;
			document.body.appendChild(ta);
			ta.select();
			try {
				document.execCommand('copy');
				flash();
			} catch (e) { }
			document.body.removeChild(ta);
		};
		if (navigator.clipboard && window.isSecureContext)
			navigator.clipboard.writeText(text).then(flash, legacy);
		else
			legacy();
	},

	/* -------- GitHub download: offer accelerated prefix -------- */
	offerGithubAccelerated: function (url) {
		var self = this;
		var els = this.els;

		ui.showModal(_('tip_title'), [
			E('p', { style: 'margin:4px 0 18px;line-height:1.75;white-space:pre-line' }, [_('gh_slow_hint')]),
			E('div', { class: 'right' }, [
				E('button', {
					class: 'cbi-button',
					click: function (ev) {
						ev.stopPropagation();
						ui.hideModal();
						self.clearLogView(els.log);
						self.startDownload(url);
					}
				}, _('download_direct')),
				E('button', {
					class: 'cbi-button cbi-button-apply',
					click: function (ev) {
						ev.stopPropagation();
						ui.hideModal();
						self.clearLogView(els.log);
						self.startDownload('https://gh-proxy.com/' + url);
					}
				}, _('download_accelerated'))
			])
		]);
	},

	/* -------- log rendering engine --------
	 * 1) \r terminal semantics: carriage return overwrites current line
	 *    (curl/wget progress bars no longer produce garbage output)
	 * 2) incremental text-node append, no full DOM rebuild per poll
	 * 3) auto-scroll only when user is already pinned to the bottom
	 */
	clearLogView: function (log) {
		log.textContent = '';
		log.appendChild(E('span', { class: 'log-empty' }, _('log_empty')));
		this.logLineBuf = '';
		this.logStyle = { fg: null, bg: null, bold: false, ul: false, rev: false };
		this.logTailEl = null;
		this.logLines = 0;
		this.lastExit = null;
	},

	isLogAtBottom: function (log) {
		return log.scrollHeight - log.scrollTop - log.clientHeight < 40;
	},

	/* build one rendered <div> for a physical line; ANSI styles inline,
	 * plain lines fall back to keyword coloring. Returns {div, style} so the
	 * SGR state can persist across lines like a real terminal. */
	buildLineEl: function (line) {
		var res = parseAnsiLine(line, this.logStyle);
		var div = E('div', {});

		if (!res.hadAnsi) {
			var cls = classifyPlainLine(line);
			if (cls)
				div.className = cls;
		}

		for (var i = 0; i < res.parts.length; i++) {
			var p = res.parts[i];
			if (p.s.fg || p.s.bg || p.s.bold || p.s.ul || p.s.rev) {
				var fg = p.s.fg, bg = p.s.bg;
				if (p.s.rev) {
					var swap = fg;
					fg = (bg !== null && bg !== undefined) ? bg : '#16181d';
					bg = (swap !== null && swap !== undefined) ? swap : '#d5dae2';
				}
				var st = '';
				if (fg)
					st += 'color:' + fg + ';';
				if (bg)
					st += 'background:' + bg + ';border-radius:2px;';
				if (p.s.bold)
					st += 'font-weight:600;';
				if (p.s.ul)
					st += 'text-decoration:underline;';
				div.appendChild(E('span', { style: st }, [p.t]));
			} else {
				div.appendChild(document.createTextNode(p.t));
			}
		}

		if (RE_ERRCOUNT_SUMMARY.test(line)) {
			this.lastErrSummaryEl = div;
		} else if (RE_CORRECTION.test(line) && this.lastErrSummaryEl) {
			this.lastErrSummaryEl.className = 'tl-warn';
			this.lastErrSummaryEl.appendChild(E('span', { class: 'tl-dim' }, _('corrected_note')));
			this.lastErrSummaryEl = null;
		}

		return { div: div, style: res.style };
	},

	appendLogData: function (log, logCount, follow, raw) {
		var stick = this.isLogAtBottom(log);
		var buf = this.logLineBuf;
		var i = 0;
		var em = raw.match(/exited with status (\d+)/);
		if (em)
			this.lastExit = em[1];

		if (log.firstChild && log.firstChild.classList &&
				log.firstChild.classList.contains('log-empty'))
			log.textContent = '';

		while (i < raw.length) {
			var nl = raw.indexOf('\n', i);
			var seg;

			if (nl === -1) {
				buf += raw.substring(i);
				break;
			}

			seg = raw.substring(i, nl);
			i = nl + 1;

			/* terminal \r semantics: the last write on this line wins */
			if (seg.indexOf('\r') !== -1)
				seg = seg.substring(seg.lastIndexOf('\r') + 1);

			buf += seg;

			var made = this.buildLineEl(buf);
			log.appendChild(made.div);
			this.logStyle = made.style;
			this.logLines++;
			buf = '';
		}
		this.logLineBuf = buf;

		/* live tail: re-render only the (short) unfinished last line */
		if (!this.logTailEl)
			this.logTailEl = E('div', {});

		var t = buf;
		if (t.indexOf('\r') !== -1)
			t = t.substring(t.lastIndexOf('\r') + 1);

		this.logTailEl.innerHTML = '';
		this.logTailEl.className = '';
		if (t.length) {
			var view = this.buildLineEl(t);
			this.logTailEl.className = view.div.className;
			while (view.div.firstChild)
				this.logTailEl.appendChild(view.div.firstChild);
		}
		log.appendChild(this.logTailEl);

		logCount.textContent = _('log_lines', this.logLines);

		if (follow.checked && stick)
			log.scrollTop = log.scrollHeight;
	},

	refreshLog: function () {
		var self = this;
		var els = this.els;

		/* idle: no RPC round trip until an installer has been started */
		if (!this.active || !els)
			return;

		return readLog(this.logOffset).then(function (res) {
			if (!res || res.error) return;

			if (res.disk_total_kb)
				self.updateDisk(res.disk_total_kb, res.disk_avail_kb);

			if (res.data)
				self.appendLogData(els.log, els.logCount, els.follow, res.data);
			else if (res.offset === self.logOffset && !res.running && self.prevRunning) {
				/* no new data; fall through to finish handling below */
			}

			self.logOffset = res.offset || self.logOffset;

			if (res.running) {
				els.stDot.className = 'run-dot running';
				els.stText.textContent = _('running');
				self.prevRunning = true;
			} else if (self.prevRunning) {
				/* installer just finished */
				self.prevRunning = false;
				self.active = false;
				self.stopTimer();
				var _ok = !self.lastExit || self.lastExit === '0';
				/* 最终成功时,把过程中被标红的行降级为黄色警告,避免"看着失败其实成功" */
				if (_ok) {
					var _errs = els.log.querySelectorAll('.tl-err');
					for (var _ei = 0; _ei < _errs.length; _ei++)
						_errs[_ei].className = 'tl-warn';
				}
				var marker = _ok ? _('done_marker') : _('fail_marker', self.lastExit);
				self.appendLogData(els.log, els.logCount, els.follow, '\n' + marker + '\n');
				self.lastExit = null;

				if (self.upgrading) {
					var _wasdg = self.downgrading;
					self.upgrading = false;
					self.upgradeSha = null;
					self.downgrading = false;
					if (_ok) {
						/* 版本真实变化才提示+自动刷新;同版本重装安静完成,不打扰用户 */
						getVersion().then(function (v) {
							var _nv = (v && v.version && v.version !== 'unknown') ? v.version : '';
							if (_nv && self.appVersion && _nv !== self.appVersion) {
								showTipModal(_wasdg ? _('dg_done') : _('upd_done'));
								setTimeout(function () { window.location.reload(); }, 3200);
							}
						}).catch(function () {});
					} else {
						showTipModal(_('upd_fail'));
					}
				}

				if (self.autoCleanType) {
					self.autoCleanType = null;
					var oldUploadId = self.currentUploadId;
					els.dzMain.textContent = _('drop_tip');
					els.retryButton.style.display = 'none';
					cleanup().then(function () {
						if (self.currentUploadId === oldUploadId)
							self.resetUploadState();
						els.dzFile.textContent = '';
						els.dropzone.classList.remove('has-file');
						els.stDot.className = 'run-dot done';
						els.stText.textContent = _('auto_cleaned');
					}).catch(function () {
						els.stDot.className = 'run-dot done';
						els.stText.textContent = _('clean_done');
					});
				} else {
					els.dzMain.textContent = _('drop_tip');
					els.stDot.className = 'run-dot done';
					/* ipk/apk finished: keep chip, offer new pick */
				}
			}
		}).catch(function () { });
	}
});
