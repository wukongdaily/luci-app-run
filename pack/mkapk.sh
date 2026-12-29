#!/bin/sh
# 手搓 apk 打包（无需 OpenWrt SDK）：docker + apk-tools v3（alpine:edge 自带 mkpkg）
#
# 用法:
#   ./pack/mkapk.sh                # 版本号 = 今日 UTC 日期
#   ./pack/mkapk.sh 2026.12.30     # 指定版本号
#
# 原理:
#   OpenWrt 25.x 的 .apk 是 apk-tools v3 的 ADBd 容器格式。
#   本脚本把 root/ 与 htdocs/ 组装成目标目录树，生成与原 SDK 构建
#   完全一致的元数据（noarch / depends / provides / .list / 维护脚本），
#   再用 apk mkpkg 直接产出可安装、可被 `apk info -L` 正确管理的包。
set -e

cd "$(dirname "$0")/.."
VERSION="${1:-$(date -u +%Y.%m.%d)}"
PKG_REL="${2:-1}"
PKG="luci-app-run"
WORK="$PWD/.apk-build"
STAGE="$WORK/stage"
SCRIPTS="$WORK/scripts"
OUT="$PWD/dist"

IMAGE="${APK_IMAGE:-alpine:edge}"

echo "==> 版本: $VERSION-r$PKG_REL"
echo "==> 清理并组装目录树"
mkdir -p "$STAGE" "$WORK/scripts" "$OUT"
find "$STAGE" -mindepth 1 -delete 2>/dev/null || true
cp -a luci-app-run/root/. "$STAGE/"
cp -a luci-app-run/htdocs/luci-static "$STAGE/www/"

echo "==> 生成 /lib/apk/packages/$PKG.list"
mkdir -p "$STAGE/lib/apk/packages"
( cd "$STAGE" && find etc usr www -type f | sort | sed 's|^|/|' ) \
	> "$STAGE/lib/apk/packages/$PKG.list"

echo "==> 生成维护脚本（与 OpenWrt 默认包装器一致）"
mkdir -p "$SCRIPTS"
cat > "$SCRIPTS/post-install" <<EOF
#!/bin/sh
[ "\${IPKG_NO_SCRIPT}" = "1" ] && exit 0
[ -s \${IPKG_INSTROOT}/lib/functions.sh ] || exit 0
. \${IPKG_INSTROOT}/lib/functions.sh
export root="\${IPKG_INSTROOT}"
export pkgname="$PKG"
add_group_and_user
default_postinst
echo "$VERSION-r$PKG_REL" > /tmp/$PKG.version
/etc/init.d/rpcd restart >/dev/null 2>&1 || true
exit 0
EOF
{ sed -n '1p' "$SCRIPTS/post-install"; echo 'export PKG_UPGRADE=1'; sed -n '2,$p' "$SCRIPTS/post-install"; } > "$SCRIPTS/post-upgrade"
cat > "$SCRIPTS/pre-deinstall" <<EOF
#!/bin/sh
[ -s \${IPKG_INSTROOT}/lib/functions.sh ] || exit 0
. \${IPKG_INSTROOT}/lib/functions.sh
export root="\${IPKG_INSTROOT}"
export pkgname="$PKG"
default_prerm
EOF
# mkpkg 需要脚本可读
chmod 644 "$SCRIPTS"/*

echo "==> 用 $IMAGE 的 apk mkpkg 打包"
docker run --rm -v "$PWD:/build" "$IMAGE" apk mkpkg \
	-o "/build/dist/$PKG-$VERSION-r$PKG_REL.apk" \
	-I "name:$PKG" \
	-I "version:$VERSION-r$PKG_REL" \
	-I arch:noarch \
	-I "origin:$PKG" \
	-I "maintainer:wukongdaily <wukongdaily@gmail.com>" \
	-I "license:Apache-2.0" \
	-I "url:https://github.com/wukongdaily/luci-app-run" \
	-I "description:Upload and execute .run, .sh, .ipk and .apk files from LuCI." \
	-I "depends:libc luci-base rpcd" \
	-I "provides:$PKG-any" \
	-s "post-install:/build/.apk-build/scripts/post-install" \
	-s "pre-deinstall:/build/.apk-build/scripts/pre-deinstall" \
	-s "post-upgrade:/build/.apk-build/scripts/post-upgrade" \
	-F "/build/.apk-build/stage" ./etc ./lib ./usr ./www

echo "==> 完成:"
ls -la "$OUT/$PKG-$VERSION-r$PKG_REL.apk"
echo "==> 安装到路由器（OpenWrt 25.x，需已开启 untrusted 安装）:"
echo "    scp $OUT/$PKG-$VERSION-r$PKG_REL.apk root@192.168.1.1:/tmp/"
echo "    ssh root@192.168.1.1 apk add --allow-untrusted /tmp/$PKG-$VERSION-r$PKG_REL.apk"
