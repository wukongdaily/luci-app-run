#!/bin/sh
# =============================================================================
# mkapk.sh —— 通用「无 SDK 手搓 OpenWrt 25 .apk」打包脚本
#
# 原理:
#   OpenWrt 25.x 的 .apk 是 apk-tools v3 的 ADBd 容器格式。本脚本用
#   `apk mkpkg` 直接从包源码目录组装出与 SDK 构建等价的包(实测安装、
#   升级、`apk info -L`、依赖解析全部一致),全程无需下载 OpenWrt SDK。
#
# 自动从 Makefile 读取:
#   PKG_NAME / PKG_VERSION(支持 $(shell date ...) 自动求值) / PKG_RELEASE /
#   LUCI_DESCRIPTION / LUCI_DEPENDS / PKG_MAINTAINER /
#   postinst / preinst / prerm / postrm 维护脚本
#
# 用法: ./pack/mkapk.sh [-d 包目录] [-n 包名] [-V 版本] [-r 修订] [-D "依赖..."] [-o 输出目录] [-i 镜像]
#   - 本机已有 apk >= 3.x(mkpkg 可用) → 原生打包(GitHub Actions 容器场景)
#   - 否则用 docker + alpine:edge 打包(macOS 开发机场景)
#
# 已固化的三个坑:
#   1. macOS 的 com.apple.provenance 等扩展属性会被打进 APK v3 元数据,
#      Linux 设备装不上并报 "failed to preserve ...: xattrs"。
#      解法:先 tar --no-mac-metadata,再在原生文件系统解包后 mkpkg。
#   2. mkpkg -I depends 多条必须【空格】分隔;逗号会被当成单个包名,
#      重复传 -I 只保留最后一条。
#   3. +libXXX 形式的 ABI 依赖 SDK 会改写为带日期后缀的包名
#      (如 libubox20260213),手搓无法跨固件版本保证解析,默认剔除
#      (顶层依赖会传递引入);可用 -D 显式覆盖。
# =============================================================================
set -e

PKGDIR="" NAME="" VERSION="" REL="" DEPS="" OUTDIR="" IMAGE="${APK_IMAGE:-alpine:edge}"
while getopts "d:n:V:r:D:o:i:h" opt; do
	case "$opt" in
		d) PKGDIR="$OPTARG" ;;
		n) NAME="$OPTARG" ;;
		V) VERSION="$OPTARG" ;;
		r) REL="$OPTARG" ;;
		D) DEPS="$OPTARG" ;;
		o) OUTDIR="$OPTARG" ;;
		i) IMAGE="$OPTARG" ;;
		h) sed -n '3,26p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
	esac
done

# ---------- 定位包目录 ----------
if [ -z "$PKGDIR" ]; then
	for d in luci-app-*; do
		if [ -f "$d/Makefile" ]; then PKGDIR="$d"; break; fi
	done
fi
[ -n "$PKGDIR" ] && [ -f "$PKGDIR/Makefile" ] || { echo "ERROR: 找不到包目录或 Makefile(-d 指定)"; exit 1; }
REPO_ROOT="$(cd "$(dirname "$PKGDIR")" && pwd)"
MK="$REPO_ROOT/$(basename "$PKGDIR")/Makefile"
cd "$(dirname "$PKGDIR")"

mvar() { grep "^$1[ ]*:=" "$MK" | head -1 | cut -d= -f2- | sed 's/^[ ]*//'; }

[ -n "$NAME" ] || NAME="$(mvar PKG_NAME)"
[ -n "$NAME" ] || { echo "ERROR: 无法推导 PKG_NAME(-n 指定)"; exit 1; }

# PKG_VERSION 可能是 $(shell date -u +%Y.%m.%d) 这类 make 表达式
pv="$(mvar PKG_VERSION)"
case "$pv" in
	*'$(shell date'*)
		if [ -z "$VERSION" ]; then
		fmt="$(echo "$pv" | sed -n 's/.*date \{1,\}\(-u \{1,\}\)\{0,1\}+\([^)]*\).*/\2/p')"
		case "$pv" in *'date -u'*) VERSION="$(date -u "+${fmt:-%Y.%m.%d}")" ;;
		                 *)       VERSION="$(date "+${fmt:-%Y.%m.%d}")" ;;
		esac
		fi
		;;
	*'('*')'*) [ -n "$VERSION" ] || VERSION="$(date -u +%Y.%m.%d)" ;;
	*)         [ -n "$VERSION" ] || VERSION="$pv" ;;
esac
[ -n "$VERSION" ] || VERSION="$(date -u +%Y.%m.%d)"
[ -n "$REL" ] || { REL="$(mvar PKG_RELEASE)"; REL="${REL:-0}"; }

DESC="$(mvar LUCI_DESCRIPTION)"; DESC="${DESC:-$NAME}"
MAINT="$(mvar PKG_MAINTAINER)"; MAINT="${MAINT:-local}"
URLV="$(mvar PKG_URL)"; URLV="${URLV:-https://github.com/wukongdaily/luci-app-run}"

if [ -z "$DEPS" ]; then
	# LUCI_DEPENDS 去 +、去 lib*、去重,补 libc
	DEPS="libc $(mvar LUCI_DEPENDS | tr ' ' '\n' | sed 's/^+//' | grep -v '^$' | grep -v '^lib' | sort -u | tr '\n' ' ')"
fi

# ---------- 暂存树(建在临时目录,天然无 mac xattr 传播问题) ----------
WORK="$(mktemp -d "${TMPDIR:-/tmp}/mkapk-$NAME.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT INT TERM
STAGE="$WORK/stage"
SCRIPTS="$WORK/scripts"
mkdir -p "$STAGE" "$SCRIPTS"
[ -n "$OUTDIR" ] || OUTDIR="$REPO_ROOT/dist"
mkdir -p "$OUTDIR"

if [ -d "$(basename "$PKGDIR")/root" ]; then cp -a "$(basename "$PKGDIR")/root/." "$STAGE/"; fi
if [ -d "$(basename "$PKGDIR")/htdocs" ]; then
	mkdir -p "$STAGE/www"
	cp -a "$(basename "$PKGDIR")/htdocs/." "$STAGE/www/"
fi
chmod 755 "$STAGE/usr/libexec/rpcd/"* "$STAGE/www/cgi-bin/"* 2>/dev/null || true

# .list —— apk info -L / apk del 依赖它,逐行绝对路径
mkdir -p "$STAGE/lib/apk/packages"
( cd "$STAGE" && find etc usr www -type f 2>/dev/null | sort | sed 's|^|/|' ) \
	> "$STAGE/lib/apk/packages/$NAME.list"

# ---------- 维护脚本:提取 Makefile define 块并展开变量 ----------
extract_def() {
	awk -v t="$1" '$0 ~ "^define Package/[^/]*/"t {f=1;next} f && $0=="endef" {exit} f {print}' "$MK"
}
expand_vars() {
	sed "s|\$(PKG_VERSION)|$VERSION|g; s|\$(PKG_RELEASE)|$REL|g; s|\$(PKG_NAME)|$NAME|g"
}
# 写脚本文件;内容无 shebang 时自动补(否则 apk execve 报 Exec format error)
emit_script() {
	[ -n "$2" ] || return 0
	case "$2" in
		'#!'*) printf '%s\n' "$2" > "$1" ;;
		*) printf '#!/bin/sh\n%s\n' "$2" > "$1" ;;
	esac
}
inst="$(extract_def postinst | expand_vars)"
if [ -n "$inst" ]; then
	emit_script "$SCRIPTS/post-install" "$inst"
	# post-upgrade: shebang 必须保持第一行,PKG_UPGRADE 插在它之后
	awk 'NR==1{print; print "export PKG_UPGRADE=1"; next} {print}' "$SCRIPTS/post-install" > "$SCRIPTS/post-upgrade"
fi
emit_script "$SCRIPTS/pre-install"     "$(extract_def preinst | expand_vars)"
emit_script "$SCRIPTS/pre-deinstall"   "$(extract_def prerm   | expand_vars)"
emit_script "$SCRIPTS/post-deinstall"  "$(extract_def postrm  | expand_vars)"
chmod 644 "$SCRIPTS"/* 2>/dev/null || true

# 防御性自检:所有维护脚本首行必须是 shebang
for scf in "$SCRIPTS"/*; do
	[ -f "$scf" ] || continue
	head -n 1 "$scf" | grep -q '^#!' || { echo "ERROR: $scf 缺少 shebang"; exit 1; }
done

# ---------- tar 剥离扩展属性后,选择原生或 docker 打包 ----------
if command -v xattr >/dev/null 2>&1; then
	xattr -cr "$STAGE" 2>/dev/null || true
fi
TARF="$WORK/stage.tar"
( cd "$STAGE" && tar --no-mac-metadata -cf "$TARF" etc lib usr www ) 2>/dev/null \
	|| ( cd "$STAGE" && tar -cf "$TARF" etc lib usr www )

# 脚本 -s 参数(宿主路径)
sargs=""
for sc in post-install post-upgrade pre-install pre-deinstall post-deinstall; do
	[ -f "$SCRIPTS/$sc" ] && sargs="$sargs -s $sc:$SCRIPTS/$sc"
done

echo "==> 包名: $NAME   版本: $VERSION-r$REL"
echo "==> 依赖: $DEPS"

if command -v apk >/dev/null 2>&1 && apk mkpkg --help >/dev/null 2>&1; then
	echo "==> 模式: 原生 apk-tools"
	mkdir -p "$WORK/native"
	tar -xf "$TARF" -C "$WORK/native"
	sigarg=""
	if [ -f "$(dirname "$0")/../keys/wukongdaily-luci-app-run.rsa2048" ]; then
		sigarg="--sign-key $(dirname "$0")/../keys/wukongdaily-luci-app-run.rsa2048"
		echo "==> 签名: wukongdaily-luci-app-run.rsa2048"
	fi
	# shellcheck disable=SC2086
	apk mkpkg -o "$OUTDIR/$NAME-$VERSION-r$REL.apk" $sigarg \
		-I "name:$NAME" -I "version:$VERSION-r$REL" -I arch:noarch \
		-I "origin:$NAME" -I "maintainer:$MAINT" -I license:Apache-2.0 \
		-I "url:$URLV" -I "description:$DESC" -I "depends:$DEPS" \
		-I "provides:$NAME-any" $sargs \
		-F "$WORK/native" ./etc ./lib ./usr ./www
elif command -v docker >/dev/null 2>&1; then
	echo "==> 模式: docker($IMAGE)"
	# 容器内路径改写
	csargs=""
	for sc in post-install post-upgrade pre-install pre-deinstall post-deinstall; do
		if [ -f "$SCRIPTS/$sc" ]; then csargs="$csargs -s $sc:/work/scripts/$sc"; fi
	done
	# shellcheck disable=SC2086
	KEYSDIR="$(cd "$(dirname "$0")/../keys" 2>/dev/null && pwd)"
	docker run --rm -v "$WORK:/work" -v "$OUTDIR:/out" \
		$( [ -n "$KEYSDIR" ] && echo "-v $KEYSDIR:/keys:ro" ) \
		"$IMAGE" sh -c "
		set -e
		mkdir -p /native/stage
		tar -xf /work/$(basename "$TARF") -C /native/stage
		sigarg=''
		if [ -f /keys/wukongdaily-luci-app-run.rsa2048 ]; then
			sigarg='--sign-key /keys/wukongdaily-luci-app-run.rsa2048'
			echo '==> 签名: wukongdaily-luci-app-run.rsa2048'
		else
			echo '==> 未找到签名密钥,产出未签名包'
		fi
		apk mkpkg -o /out/$NAME-$VERSION-r$REL.apk \$sigarg \
			-I 'name:$NAME' \
			-I 'version:$VERSION-r$REL' \
			-I arch:noarch \
			-I 'origin:$NAME' \
			-I 'maintainer:$MAINT' \
			-I license:Apache-2.0 \
			-I 'url:$URLV' \
			-I 'description:$DESC' \
			-I 'depends:$DEPS' \
			-I 'provides:$NAME-any' $csargs \
			-F /native/stage ./etc ./lib ./usr ./www
	"
else
	echo "ERROR: 需要 apk-tools >= 3.x(含 mkpkg)或 docker"
	exit 1
fi

echo "==> 完成:"
ls -la "$OUTDIR/$NAME-$VERSION-r$REL.apk"
