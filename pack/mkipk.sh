#!/bin/sh
# =============================================================================
# mkipk.sh —— 通用「无 SDK 手搓 OpenWrt ≤24 .ipk」打包脚本
#
# 容器格式(以 SDK 产物 luci-app-run_1.0.0_all-r9.ipk 逆向对齐):
#   .ipk = tar.gz,内含 debian-binary("2.0") + control.tar.gz + data.tar.gz
#   control: Package/Version/Depends(逗号分隔)/Source/Section:luci/
#            Architecture:all/Installed-Size/Description(前导空格)
#   脚本: postinst 为固定 wrapper(调 default_postinst),
#         Makefile 的 postinst 原文放 postinst-pkg;prerm 同理
#   注: 21.02~23.05 的旧 opkg 用 ar 容器,如遇兼容需求再加 -a ar 模式
#
# 用法: ./pack/mkipk.sh [-d 包目录] [-V 版本] [-r 修订] [-D "libc,luci-base"] [-o 输出目录]
# 纯 shell + tar,macOS / Linux / CI 均可直接跑,无需 docker。
# =============================================================================
set -e

PKGDIR="" VERSION="" REL="" DEPS="" OUTDIR=""
while getopts "d:n:V:r:D:o:h" opt; do
	case "$opt" in
		d) PKGDIR="$OPTARG" ;;
		n) : ;;
		V) VERSION="$OPTARG" ;;
		r) REL="$OPTARG" ;;
		D) DEPS="$OPTARG" ;;
		o) OUTDIR="$OPTARG" ;;
		h) sed -n '3,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
	esac
done

if [ -z "$PKGDIR" ]; then
	for d in luci-app-*; do
		if [ -f "$d/Makefile" ]; then PKGDIR="$d"; break; fi
	done
fi
[ -n "$PKGDIR" ] && [ -f "$PKGDIR/Makefile" ] || { echo "ERROR: 找不到包目录或 Makefile(-d 指定)"; exit 1; }
REPO_ROOT="$(cd "$(dirname "$PKGDIR")" && pwd)"
PKG_BASE="$(basename "$PKGDIR")"
MK="$REPO_ROOT/$PKG_BASE/Makefile"
cd "$REPO_ROOT"

mvar() { grep "^$1[ ]*:=" "$MK" | head -1 | cut -d= -f2- | sed 's/^[ ]*//'; }

NAME="$(mvar PKG_NAME)"
[ -n "$NAME" ] || { echo "ERROR: 无法推导 PKG_NAME"; exit 1; }

pv="$(mvar PKG_VERSION)"
case "$pv" in
	*'$(shell date'*)
		if [ -z "$VERSION" ]; then
			fmt="$(echo "$pv" | sed -n 's/.*date \{1,\}\(-u \{1,\}\)\{0,1\}+\([^)]*\).*/\2/p')"
			case "$pv" in
				*'date -u'*) VERSION="$(date -u "+${fmt:-%Y.%m.%d}")" ;;
				*)          VERSION="$(date "+${fmt:-%Y.%m.%d}")" ;;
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

# 依赖:逗号分隔(SDK 风格);libc 打头;剔除 libXXX 由顶层依赖传递引入
if [ -z "$DEPS" ]; then
	DEPS="libc, $(mvar LUCI_DEPENDS | tr ' ' '\n' | sed 's/^+//' | grep -v '^$' | grep -v '^lib' | sort -u | paste -sd, - | sed 's/,/, /g')"
	DEPS="$(echo "$DEPS" | sed 's/, ,/,/; s/, $//')"
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/mkipk-$NAME.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT INT TERM
DATA="$WORK/data"
CTRL="$WORK/control"
mkdir -p "$DATA" "$CTRL"
[ -n "$OUTDIR" ] || OUTDIR="$REPO_ROOT/dist"
mkdir -p "$OUTDIR"

# ---------- data 树 ----------
if [ -d "$PKG_BASE/root" ]; then cp -a "$PKG_BASE/root/." "$DATA/"; fi
if [ -d "$PKG_BASE/htdocs" ]; then
	mkdir -p "$DATA/www"
	cp -a "$PKG_BASE/htdocs/." "$DATA/www/"
fi
# 清理垃圾文件与 mac 扩展属性
find "$DATA" -type f \( -name "*.o" -o -name ".DS_Store" \) -delete 2>/dev/null || true
if command -v xattr >/dev/null 2>&1; then xattr -cr "$DATA" 2>/dev/null || true; fi
chmod 755 "$DATA/usr/libexec/rpcd/"* "$DATA/www/cgi-bin/"* 2>/dev/null || true

# ---------- control ----------
extract_def() {
	awk -v t="$1" '$0 ~ "^define Package/[^/]*/"t {f=1;next} f && $0=="endef" {exit} f {print}' "$MK"
}
expand_vars() {
	sed "s|\$(PKG_VERSION)|$VERSION|g; s|\$(PKG_RELEASE)|$REL|g; s|\$(PKG_NAME)|$NAME|g"
}
INSTSIZE="$(du -sk "$DATA" | cut -f1)"
{
	echo "Package: $NAME"
	echo "Version: $VERSION-r$REL"
	echo "Depends: $DEPS"
	echo "Source: package/$NAME"
	echo "SourceName: $NAME"
	echo "Section: luci"
	echo "Maintainer: $MAINT"
	echo "Architecture: all"
	echo "Installed-Size: $INSTSIZE"
	echo "Description: $DESC"
} > "$CTRL/control"

# ---------- 维护脚本(SDK 双文件结构) ----------
inst="$(extract_def postinst | expand_vars)"
if [ -n "$inst" ]; then
	case "$inst" in '#!'*) : ;; *) inst="#!/bin/sh
$inst" ;; esac
	printf '%s\n' "$inst" > "$CTRL/postinst-pkg"
	cat > "$CTRL/postinst" <<'EOF'
#!/bin/sh
[ "${IPKG_NO_SCRIPT}" = "1" ] && exit 0
[ -s ${IPKG_INSTROOT}/lib/functions.sh ] || exit 0
. ${IPKG_INSTROOT}/lib/functions.sh
default_postinst $0 $@
EOF
fi
prerm="$(extract_def prerm | expand_vars)"
if [ -n "$prerm" ]; then
	printf '%s\n' "$prerm" > "$CTRL/prerm-pkg"
	cat > "$CTRL/prerm" <<'EOF'
#!/bin/sh
[ -s ${IPKG_INSTROOT}/lib/functions.sh ] || exit 0
. ${IPKG_INSTROOT}/lib/functions.sh
default_prerm $0 $@
EOF
fi
chmod 755 "$CTRL"/postinst* "$CTRL"/prerm* 2>/dev/null || true

# ---------- 组装 tar.gz 容器 ----------
printf '2.0\n' > "$WORK/debian-binary"
( cd "$CTRL" && COPYFILE_DISABLE=1 tar --no-mac-metadata -czf "$WORK/control.tar.gz" . ) 2>/dev/null \
	|| ( cd "$CTRL" && COPYFILE_DISABLE=1 tar -czf "$WORK/control.tar.gz" . )
( cd "$DATA" && COPYFILE_DISABLE=1 tar --no-mac-metadata -czf "$WORK/data.tar.gz" . ) 2>/dev/null \
	|| ( cd "$DATA" && COPYFILE_DISABLE=1 tar -czf "$WORK/data.tar.gz" . )

IPK="$OUTDIR/${NAME}_${VERSION}_all-r${REL}.ipk"
# 容器 = tar.gz(OpenWrt 官方 ipk 实测格式),成员 ./debian-binary ./data.tar.gz
# ./control.tar.gz,顺序与官方一致。关键:必须 ustar 格式——macOS bsdtar 默认
# 写 PAX 扩展头(typeflag 'x'=0x78),opkg 的 tar 解析器直接报
# "Unknown typeflag: 0x78";COPYFILE_DISABLE 防 AppleDouble 混入。
mktar() { # $1=输出 $2=目录 其余=条目
	local out="$1" dir="$2"; shift 2
	( cd "$dir" && COPYFILE_DISABLE=1 tar --format=ustar -cf "$out" "$@" ) 2>/dev/null \
		|| ( cd "$dir" && COPYFILE_DISABLE=1 tar -cf "$out" "$@" )
}
gzip_member() { # $1=gz输出 $2=目录 其余=条目
	local out="$1" dir="$2"; shift 2
	mktar "$out.tar" "$dir" "$@"
	gzip -c -9 "$out.tar" > "$out"
	rm -f "$out.tar"
}
gzip_member "$WORK/control.tar.gz" "$CTRL" .
gzip_member "$WORK/data.tar.gz" "$DATA" .
( cd "$WORK" && COPYFILE_DISABLE=1 tar --format=ustar -cf "$IPK.tmp" ./debian-binary ./data.tar.gz ./control.tar.gz ) 2>/dev/null \
	|| ( cd "$WORK" && COPYFILE_DISABLE=1 tar -cf "$IPK.tmp" ./debian-binary ./data.tar.gz ./control.tar.gz )
gzip -c -9 "$IPK.tmp" > "$IPK"
rm -f "$IPK.tmp"

echo "==> 完成:"
ls -la "$IPK"
