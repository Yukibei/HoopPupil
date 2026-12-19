#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKSPACE_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ENV_FILE="${WORKSPACE_DIR}/ballshow-mobile/scripts/server-release.env.local"
JAR_FILE="${WORKSPACE_DIR}/ballshow-back/BallShow/ballshow-admin/target/ballshow-admin.jar"

log() {
    printf '[publish-admin-jar] %s\n' "$*"
}

fail() {
    printf '[publish-admin-jar] 错误：%s\n' "$*" >&2
    exit 1
}

load_env() {
    if [[ -f "${ENV_FILE}" ]]; then
        # shellcheck disable=SC1090
        source "${ENV_FILE}"
    fi

    : "${SERVER_RELEASE_USER:=root}"
    : "${SERVER_RELEASE_PORT:=22}"
    : "${SERVER_RELEASE_DIR:=/root/server-release}"
    : "${SERVER_RELEASE_API_URL:=http://127.0.0.1:8080}"
    : "${SERVER_RELEASE_REID_GALLERY_IMAGE_DIR:=/www/wwwroot/TransReID-master_clean/data/BallShow/bounding_box_test}"
    [[ -n "${SERVER_RELEASE_HOST:-}" ]] || fail "缺少 SERVER_RELEASE_HOST"
}

append_identity_args() {
    local -n args_ref="$1"
    [[ -n "${SSH_KEY_FILE:-}" ]] || return 0
    [[ -f "${SSH_KEY_FILE}" ]] || fail "SSH_KEY_FILE 不存在：${SSH_KEY_FILE}"
    args_ref+=(-i "${SSH_KEY_FILE}")
}

quote() {
    printf '%q' "$1"
}

publish_admin_jar() {
    local tag="${1:-$(date '+%Y%m%d-%H%M%S')}"
    local remote_target="${SERVER_RELEASE_USER}@${SERVER_RELEASE_HOST}"
    local remote_dir="${SERVER_RELEASE_DIR%/}/backend-only-${tag}"
    local remote_jar="${remote_dir}/ballshow-admin.jar"
    local remote_dir_q
    local remote_jar_q
    local api_url_q
    local reid_gallery_dir_q
    local -a ssh_args=(-p "${SERVER_RELEASE_PORT}" -o BatchMode=yes -o StrictHostKeyChecking=accept-new)
    local -a scp_args=(-P "${SERVER_RELEASE_PORT}" -o BatchMode=yes -o StrictHostKeyChecking=accept-new)

    [[ -f "${JAR_FILE}" ]] || fail "缺少后端 jar，请先运行：bash scripts/backend.sh mvn -pl ballshow-admin -am -DskipTests package"

    append_identity_args ssh_args
    append_identity_args scp_args

    remote_dir_q="$(quote "${remote_dir}")"
    remote_jar_q="$(quote "${remote_jar}")"
    api_url_q="$(quote "${SERVER_RELEASE_API_URL}")"
    reid_gallery_dir_q="$(quote "${SERVER_RELEASE_REID_GALLERY_IMAGE_DIR}")"

    log "创建远端目录：${remote_target}:${remote_dir}"
    ssh "${ssh_args[@]}" "${remote_target}" "mkdir -p ${remote_dir_q}"

    log "上传后端 jar"
    scp "${scp_args[@]}" "${JAR_FILE}" "${remote_target}:${remote_jar}"

    log "安装 jar，开启体验超管权限，并重启 ballshow"
    ssh "${ssh_args[@]}" "${remote_target}" "set -euo pipefail
if [ ! -d ${reid_gallery_dir_q} ]; then
    echo '[publish-admin-jar] ReID 图库目录不存在：${SERVER_RELEASE_REID_GALLERY_IMAGE_DIR}' >&2
    exit 1
fi
install -m 0644 ${remote_jar_q} /opt/ballshow/ballshow-admin.jar
mkdir -p /etc/systemd/system/ballshow.service.d
printf '%s\n' \
    '[Service]' \
    'Environment=BALLSHOW_SECURITY_EXPERIENCE_SUPER_ADMIN=true' \
    'Environment=REID_GALLERY_IMAGE_DIR=${SERVER_RELEASE_REID_GALLERY_IMAGE_DIR}' \
    > /etc/systemd/system/ballshow.service.d/experience-super-admin.conf
systemctl daemon-reload
systemctl restart ballshow
systemctl status ballshow --no-pager -l
ready=false
for attempt in \$(seq 1 30); do
    if curl -fsS ${api_url_q} >/dev/null 2>&1; then
        ready=true
        break
    fi
    sleep 2
done
if [ \"\${ready}\" != true ]; then
    journalctl -u ballshow -n 120 --no-pager
    exit 1
fi
api_url=${api_url_q}
api_url=\"\${api_url%/}\"
gallery_url=\"\${api_url}/reid-gallery/0002_c1s1_000007_00.jpg\"
gallery_content_type=\"\$(curl -fsS -o /dev/null -w '%{content_type}' \"\${gallery_url}\" 2>/dev/null || true)\"
case \"\${gallery_content_type}\" in
    image/*) ;;
    *)
        echo \"[publish-admin-jar] ReID 图库验活失败：\${gallery_url} content-type=\${gallery_content_type}\" >&2
        exit 1
        ;;
esac"

    log "发布完成：${remote_dir}"
}

load_env
publish_admin_jar "${1:-}"
