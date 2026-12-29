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
	try {
		var m = document.cookie.match(/luci_lang=([a-zA-Z-]+)/);
		if (m) return m[1].substring(0, 2).toLowerCase();

		if (window.L && L.env && L.env.lang)
			return L.env.lang.substring(0, 2).toLowerCase();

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
		'title': 'Run安装器',
		'desc': '把文件拖进下面的框里（或点击选择），上传完成后会自动开始执行。',
		'drop_tip': '拖入文件，或点击从电脑选择',
		'drop_sub': '支持 .run / .sh / .ipk / .apk，最大 256 MiB · 上传完成后自动执行',
		'drop_uploading': '正在上传…',
		'drop_done': '上传完成，准备自动执行',
		'drop_uploaded_idle': '文件已上传，可重试执行',
		'execute': '立即执行',
		'clean_up': '清理',
		'upload_title': '上传文件',
		'log_title': '执行日志',
		'log_empty': '等待执行…',
		'log_lines': '%s 行',
		'follow_log': '自动跟随',
		'clear_log': '清空',
		'ready': '就绪。拖入文件即可，上传完成后自动执行。',
		'clean_done': '临时文件与日志已清理。',
		'unsupported_fmt': '这个文件的格式（%s）不支持。\n\n只支持以下 4 种文件：\n· .run 和 .sh —— 脚本，上传后直接运行\n· .ipk —— 老版本 OpenWrt（24 及更早）的安装包\n· .apk —— 新版本 OpenWrt（25 系列）的安装包',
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
		'download_run': '下载并执行 .run',
		'download_url': '请输入 .run 文件的下载地址',
		'download_note': '仅支持 .run 文件的下载地址，例如 https://example.com/firmware.run',
		'downloading': '正在下载...',
		'only_run': '这个链接看起来不是 .run 文件，请输入以 .run 结尾的下载地址。',
		'done_marker': '—— 执行完成 ✅ ——',
		'gh_home': 'GitHub 项目主页'
	};
	return defaults[key] || null;
}

var PROJECT_URL = 'https://github.com/wukongdaily/luci-app-run';

var CSS = [
	'.run-page{width:100%}',
	'.run-head{display:flex;align-items:center;gap:10px;margin:0 0 4px}',
	'.run-head h2{margin:0;font-size:20px}',
	'.run-ver{font-size:12px;color:var(--muted-color,#8a93a6);border:1px solid var(--border-color-high,#dfe3ec);border-radius:99px;padding:2px 10px;background:var(--container-bg-color,#fff);font-family:ui-monospace,Menlo,Consolas,monospace}',
	'.run-gh{width:26px;height:26px;display:inline-flex;border-radius:6px;background-color:#8a93a6;transition:background-color .15s,opacity .15s;opacity:.75}',
	'.run-gh:hover{opacity:1;background-color:#2563eb}',
	'.run-desc{color:var(--muted-color,#8a93a6);margin:0 0 16px}',
	'.run-card{background:var(--container-bg-color,#fff);border:1px solid var(--border-color-low,#e5e9f0);border-radius:10px;padding:16px 18px;margin-bottom:14px;box-shadow:none}',
	'.run-card-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--muted-color,#8a93a6);margin:0 0 12px}',
	'.run-card-title::before{content:"";width:4px;height:14px;border-radius:2px;background:#2563eb}',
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
	'.run-log{background:#16181d;color:#d5dae2;border-radius:8px;padding:14px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.55;height:360px;min-height:200px;overflow-y:auto;overflow-wrap:break-word;white-space:pre-wrap}',
	'.run-log .log-empty{color:#7f8794}'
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

var runInstaller = rpc.declare({
	object: 'luci-app-run',
	method: 'run',
	params: ['id', 'args']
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
		return '%.1f MiB'.format(size / 1024 / 1024);

	if (size >= 1024)
		return '%.1f KiB'.format(size / 1024);

	return '%d B'.format(size);
}

function fileExt(name) {
	var m = name.match(/\.(run|sh|ipk|apk)$/i);
	return m ? m[0].toLowerCase() : null;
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
	logPending: '',
	logNode: null,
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

		var fileInput = E('input', { type: 'file', accept: '.run,.sh,.ipk,.apk', style: 'display:none' });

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
					ui.addNotification(null, E('p', [err.message || err]), 'danger');
				});
			}
		}, _('clean_up'));

		var downloadButton = E('button', {
			class: 'run-btn',
			click: function (ev) {
				ev.preventDefault();
				if (self.active) {
					showTipModal(_('busy_wait'));
					return;
				}
				self.showInputModal(_('download_run'), _('download_url'), _('download_note'), function (value) {
					var url = value.trim();
					var filename = url.split('/').pop().split('?')[0];
					if (!filename.match(/\.run($|\?)/i)) {
						showTipModal(_('only_run'));
						return;
					}
					self.clearLogView(log);
					self.startDownload(url);
				});
			}
		}, _('download_run'));

		self.els = {
			dropzone: dropzone,
			dzMain: dzMain,
			dzFile: dzFile,
			progress: progress,
			progressFill: progressFill,
			progressMeta: progressMeta,
			stDot: stDot,
			stText: stText,
			retryButton: retryButton,
			log: log,
			logCount: logCount,
			follow: follow
		};

		if (this.active)
			this.startTimer();

		this.applyStatus(status);

		return E('div', { class: 'cbi-map run-page' }, [
			E('div', { class: 'run-head' }, [
				E('h2', [_('title')]),
				E('span', { class: 'run-ver' }, self.appVersion ? ('v' + self.appVersion.replace(/-r0$/, '')) : ''),
				E('a', {
					class: 'run-gh',
					href: PROJECT_URL,
					target: '_blank',
					rel: 'noreferrer noopener',
					title: _('gh_home')
				})
			]),
			E('div', { class: 'run-desc' }, _('desc')),

			E('div', { class: 'run-card' }, [
				E('div', { class: 'run-card-title' }, _('upload_title')),
				dropzone,
				progress,
				progressMeta,
				E('div', { class: 'run-btns' }, [
					downloadButton,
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
				ui.addNotification(null, E('p', [err.message]), 'danger');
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
					els.dropzone.classList.add('has-file');
					els.dzFile.innerHTML = '';
					els.dzFile.appendChild(E('span', { class: 'run-file-chip' }, [
						file.name,
						E('span', { class: 'ext' }, formatBytes(file.size) + ' · ' + ext)
					]));
					els.progress.style.display = 'none';
					els.progressMeta.style.display = 'none';
					els.stDot.className = 'run-dot done';
					els.stText.textContent = _('upload_done', file.name, formatBytes(file.size));

					/* auto-run; .sh gets one (enter-through) args prompt */
					self.clearLogView(els.log);
					if (ext === '.sh') {
						self.showInputModal(_('script_args'), _('args_hint'), _('args_note'),
							function (v) { self.startRun(v.trim()); },
							function () { self.showRetry(); });
					} else {
						self.startRun('');
					}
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

		this.active = true;
		this.autoCleanType = null;
		els.retryButton.style.display = 'none';
		els.dzMain.textContent = _('drop_uploading');
		els.stText.textContent = _('starting');
		els.stDot.className = 'run-dot';

		return runInstaller(this.currentUploadId, args || '').then(function (res) {
			if (res && res.error) {
				if (res.error === 'ERR_NO_OPKG') {
					self.active = false;
					showTipModal(_('err_no_opkg'));
					return;
				} else if (res.error === 'ERR_NO_APK') {
					self.active = false;
					showTipModal(_('err_no_apk'));
					return;
				} else if (res.error === 'ERR_ANDROID_APK') {
					self.active = false;
					showTipModal(_('err_android_apk'));
					return;
				}
				throw new Error(res.error);
			}

			self.logOffset = 0;
			self.prevRunning = true;
			els.dzMain.textContent = _('running');
			els.stDot.className = 'run-dot running';
			if (self.currentFileType === '.sh' || self.currentFileType === '.run')
				self.autoCleanType = self.currentFileType;
			els.stText.textContent = _('started', res.pid);
			self.startTimer();
		}).catch(function (err) {
			self.active = false;
			self.showRetry();
			els.stDot.className = 'run-dot error';
			ui.addNotification(null, E('p', [err.message || err]), 'danger');
		});
	},

	startDownload: function (url) {
		var self = this;
		var els = this.els;

		this.active = true;
		this.prevRunning = false;
		this.autoCleanType = null;
		els.stText.textContent = _('downloading');
		els.stDot.className = 'run-dot';

		return downloadRun(url).then(function (res) {
			if (res && res.error)
				throw new Error(res.error);

			self.logOffset = 0;
			self.prevRunning = true;
			els.stDot.className = 'run-dot running';
			els.stText.textContent = _('started', res.pid);
			self.startTimer();
		}).catch(function (err) {
			self.active = false;
			els.stDot.className = 'run-dot error';
			ui.addNotification(null, E('p', [err.message || err]), 'danger');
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

	/* -------- log rendering engine --------
	 * 1) \r terminal semantics: carriage return overwrites current line
	 *    (curl/wget progress bars no longer produce garbage output)
	 * 2) incremental text-node append, no full DOM rebuild per poll
	 * 3) auto-scroll only when user is already pinned to the bottom
	 */
	clearLogView: function (log) {
		log.textContent = '';
		log.appendChild(E('span', { class: 'log-empty' }, _('log_empty')));
		this.logPending = '';
		this.logNode = null;
		this.logLines = 0;
	},

	isLogAtBottom: function (log) {
		return log.scrollHeight - log.scrollTop - log.clientHeight < 40;
	},

	appendLogData: function (log, logCount, follow, raw) {
		var out = '';
		var buf = this.logPending;

		for (var i = 0; i < raw.length; i++) {
			var c = raw.charAt(i);
			if (c === '\n') {
				out += buf + '\n';
				buf = '';
			} else if (c === '\r') {
				buf = '';
			} else {
				buf += c;
			}
		}
		this.logPending = buf;

		if (!out)
			return;

		if (log.firstChild && log.firstChild.classList &&
				log.firstChild.classList.contains('log-empty'))
			log.textContent = '';

		var stick = this.isLogAtBottom(log);

		if (!this.logNode) {
			this.logNode = document.createTextNode(out);
			log.appendChild(this.logNode);
		} else {
			this.logNode.textContent += out;
		}

		while (this.logNode) {
			var full = this.logNode.textContent;
			var idx = full.indexOf('\n');
			if (idx === -1)
				break;

			this.logNode.textContent = full.substring(0, idx + 1);
			this.logLines++;

			var rest = full.substring(idx + 1);
			if (rest.length === 0) {
				this.logNode = null;
			} else {
				this.logNode = document.createTextNode(rest);
				log.appendChild(this.logNode);
			}
		}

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

			if (res.data)
				self.appendLogData(els.log, els.logCount, els.follow, res.data);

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
				self.appendLogData(els.log, els.logCount, els.follow,
					'\n' + _('done_marker') + '\n');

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
