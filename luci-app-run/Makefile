include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-run
# 日期制版本号：构建即发布，用户凭日期即可判断新旧
PKG_VERSION:=$(shell date -u +%Y.%m.%d)
<<<<<<< HEAD
PKG_RELEASE:=50
=======
PKG_RELEASE:=50
>>>>>>> a9c61f7 (r48: fix fresh-fetch branch never parsing the manifest (src URL was used as file path) - the real reason devices kept reporting 'already latest'; all three sources now parse from CACHE uniformly)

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
# 自升级关键竞态:rpcd 是本次 apk/opkg 事务的祖先进程,立刻重启会击毙还在收尾的
# 安装事务(表现为"执行失败")。脱离会话 + 延迟 3 秒,等日志写完、事务提交完再重启。
if command -v setsid >/dev/null 2>&1; then
    (setsid sh -c 'sleep 3; /etc/init.d/rpcd restart >/dev/null 2>&1' >/dev/null 2>&1 &)
else
    (sleep 3; /etc/init.d/rpcd restart >/dev/null 2>&1) >/dev/null 2>&1 &
fi
exit 0
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature