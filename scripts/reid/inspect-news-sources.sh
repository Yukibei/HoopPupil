#!/usr/bin/env bash

set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
mkdir -p "$ROOT_DIR/logs"
exec > >(tee -a "$ROOT_DIR/logs/news-sources.log") 2>&1

printf '资讯来源连通性检查 %s\n' "$(date '+%Y-%m-%d %H:%M:%S')"

if [ "${1:-}" = sample ]; then
  for source in \
    'ESPN News API|https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news?limit=50' \
    'CBS Sports RSS|https://www.cbssports.com/rss/headlines/nba/' \
    'Basketball News RSS|https://www.basketballnews.com/feed'; do
    name="${source%%|*}"
    url="${source#*|}"
    payload="$(curl -L -sS --connect-timeout 4 --max-time 12 -A 'Mozilla/5.0 (compatible; BallShow/1.0)' "$url")"
    if [[ "$payload" == *'<item'* ]]; then
      payload="<item${payload#*<item}"
    fi
    printf '\n%s\n%s\n' "$name" "${payload:0:1800}"
  done
  exit 0
fi

if [ "${1:-}" = feed ]; then
  payload="$(curl -fsS --max-time 35 'http://127.0.0.1:18000/news/feed?limit=100')" || exit 1
  printf '%s\n' "$payload" | rg -o '"total":[0-9]+|"sources_status":\{[^}]*\}'
  printf '%s\n' "$payload" | rg -o '"source":"[^"]+"' | sort | uniq -c
  exit 0
fi

if [ "${1:-}" = article ]; then
  if [ -z "${2:-}" ] || [ -z "${3:-}" ]; then
    printf '用法: scripts/reid.sh inspect-news-sources article <来源> <原文地址>\n' >&2
    exit 2
  fi
  payload="$(curl -fsSG --max-time 35 --data-urlencode "source=$2" --data-urlencode "url=$3" \
    'http://127.0.0.1:18000/news/article')" || exit 1
  if [[ "$payload" == *'"content":""'* ]]; then
    printf '正文为空，可显示来源摘要和原文链接\n'
  else
    printf '正文已获取，响应长度 %s 字符\n' "${#payload}"
  fi
  exit 0
fi

sources=(
  'ESPN RSS|https://www.espn.com/espn/rss/nba/news'
  'Yahoo RSS|https://sports.yahoo.com/nba/rss.xml'
  'RealGM RSS|https://basketball.realgm.com/rss/wiretap/0/0.xml'
  'Basketball News RSS|https://www.basketballnews.com/feed'
  'CBS Sports RSS|https://www.cbssports.com/rss/headlines/nba/'
  'ESPN News API|https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news?limit=50'
  'Bing News RSS|https://www.bing.com/news/search?q=NBA&format=rss'
  'Google News RSS|https://news.google.com/rss/search?q=NBA&hl=en-US&gl=US&ceid=US:en'
  'NBA CDN|https://cdn.nba.com/static/json/liveData/scoreboard/todaysScoreboard_00.json'
  'Sina RSS|http://rss.sina.com.cn/sports/basketball/nba.xml'
  'NBA.com RSS|https://www.nba.com/news/rss.xml'
  'Sports Illustrated RSS|https://www.si.com/nba/rss'
  'Sporting News RSS|https://www.sportingnews.com/us/nba/rss'
  'NBC Sports RSS|https://www.nbcsports.com/nba/rss'
  'AP NBA RSS|https://apnews.com/hub/nba/rss'
  'Hoops Rumors RSS|https://www.hoopsrumors.com/feed'
  'SLAM RSS|https://www.slamonline.com/feed/'
  'Hoops Wire RSS|https://hoopswire.com/feed/'
  'Basketball Insiders RSS|https://www.basketballinsiders.com/feed/'
  'The Ringer NBA RSS|https://www.theringer.com/rss/nba'
)

for source in "${sources[@]}"; do
  name="${source%%|*}"
  url="${source#*|}"
  result="$(curl -L -sS -o /dev/null --connect-timeout 4 --max-time 12 -A 'Mozilla/5.0 (compatible; BallShow/1.0)' -w '%{http_code} %{content_type} %{size_download}' "$url" 2>&1)"
  printf '%-22s %s\n' "$name" "$result"
done
