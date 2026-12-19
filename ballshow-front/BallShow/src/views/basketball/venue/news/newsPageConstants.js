export const TAB_TITLE_MAP = {
  live: '媒体资讯',
  local: '本地发布',
  all: '全部资讯',
}

export const MESSAGE_TEXT = {
  deleteSuccess: '删除成功',
  deleteConfirm: (title) => `确认删除资讯"${title || ''}"吗？`,
}

export function createNewsQueryParams() {
  return {
    pageNum: 1,
    pageSize: 10,
    newsType: '',
    teamId: undefined,
    title: '',
  }
}
