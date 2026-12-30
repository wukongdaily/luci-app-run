include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-run
# 日期制版本号：构建即发布，用户凭日期即可判断新旧
PKG_VERSION:=$(shell date -u +%Y.%m.%d)
PKG_RELEASE:=19

LUCI_TITLE:=LuCI support for running installers and packages
LUCI_DESCRIPTION:=Upload and execute .run, .sh, .ipk and .apk files from LuCI.
LUCI_DEPENDS:=+luci-base +rpcd +libubox
LUCI_PKGARCH:=all

PKG_MAINTAINER:=wukongdaily <wukongdaily@gmail.com>

define Build/Prepare
	find $(CURDIR) -type f -name "*.o" -delete
	$(call Build/Prepare/Default)
endef

define Package/luci-app-run/postinst
#!/bin/sh
echo "$(PKG_VERSION)-r$(PKG_RELEASE)" > /tmp/luci-app-run.version
# 自升级场景:rpcd 重启会杀掉正在执行 apk add 的自己,必须脱离进程组延后执行
if command -v setsid >/dev/null 2>&1; then
    (setsid /etc/init.d/rpcd restart >/dev/null 2>&1 &) 
else
    /etc/init.d/rpcd restart >/dev/null 2>&1 || true
fi
exit 0
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature