#!/bin/sh
# 一次性生成 APK v3 签名密钥对(私钥绝不入库,公钥入库并随 release 发布)
# 用法: sh scripts/gen-signing-key.sh
set -e
cd "$(dirname "$0")/.."
NAME="wukongdaily-luci-app-run"
KEYDIR="keys"
mkdir -p "$KEYDIR"

if [ -f "$KEYDIR/$NAME.rsa2048" ]; then
	echo "密钥已存在: $KEYDIR/$NAME.rsa2048 (不覆盖)"
	exit 0
fi

openssl genrsa -out "$KEYDIR/$NAME.rsa2048" 2048 2>/dev/null
openssl req -new -x509 -key "$KEYDIR/$NAME.rsa2048" -subj "/CN=$NAME/" -days 3650 -out "$KEYDIR/$NAME.crt" 2>/dev/null
openssl x509 -in "$KEYDIR/$NAME.crt" -pubkey -noout > "$KEYDIR/$NAME.rsa2048.pub"
chmod 600 "$KEYDIR/$NAME.rsa2048"

echo "==> 生成完成:"
ls -l "$KEYDIR"
echo
echo "下一步:"
echo "1) 公钥入库并提交: git add keys/$NAME.rsa2048.pub"
echo "2) 私钥与证书填入 GitHub secrets(仓库 Settings→Secrets→Actions):"
echo "     APK_SIGN_KEY  <= 内容 of keys/$NAME.rsa2048"
echo "     APK_SIGN_CERT <= 内容 of keys/$NAME.crt"
echo "3) keys/*.rsa2048 与 *.crt 已加入 .gitignore,严禁提交"
