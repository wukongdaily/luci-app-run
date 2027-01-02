include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-run
# 日期制版本号：构建即发布，用户凭日期即可判断新旧
PKG_VERSION:=$(shell date -u +%Y.%m.%d)
PKG_RELEASE:=69

LUCI_TITLE:=LuCI support for running installers and packages
LUCI_DESCRIPTION:=Drag-and-drop installer for LuCI: runs .run/.sh scripts, installs .ipk/.apk packages and .zip/.tar.gz bundles, with web download, format pre-check, online self-update and colorful live logs.
LUCI_DEPENDS:=+luci-base +rpcd +libubox +unzip
LUCI_PKGARCH:=all

PKG_MAINTAINER:=wukongdaily <wukongdaily@gmail.com>

define Build/Prepare
	find $(CURDIR) -type f -name "*.o" -delete
	$(call Build/Prepare/Default)
endef

define Package/luci-app-run/postinst
#!/bin/sh
echo "$(PKG_VERSION)-r$(PKG_RELEASE)" > /tmp/luci-app-run.version
# 自动信任本项目签名:把随包公钥放进 apk 信任目录(仅 apk 系统;卸载时不删除,
# 避免破坏已装包之后的升级验证)。opkg 系统此段自动跳过。
# 注意:镜像构建期脚本在宿主 shell 中执行(非 chroot),路径必须带 IPKG_INSTROOT 前缀;
# 设备上运行时该变量为空,同一份代码两边都正确。
if command -v apk >/dev/null 2>&1 && [ -f "${IPKG_INSTROOT}/usr/share/luci-app-run/keys/wukongdaily-luci-app-run.rsa2048.pub" ]; then
    mkdir -p "${IPKG_INSTROOT}/etc/apk/keys"
    cp -f "${IPKG_INSTROOT}/usr/share/luci-app-run/keys/wukongdaily-luci-app-run.rsa2048.pub" "${IPKG_INSTROOT}/etc/apk/keys/" 2>/dev/null || true
fi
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