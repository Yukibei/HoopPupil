export function buildPipelineCommunityShareDraft({ playerName, clipCount, durationLabel, videoUrl }) {
  const duration = durationLabel ? `，成片时长 ${durationLabel}` : ''
  return {
    content: `${playerName}的进球集锦\n共选入 ${clipCount} 段${duration}。\n\n#个人集锦`,
    postType: 'video',
    postCategory: 'realtime',
    attachments: [{ url: videoUrl, thumbnailUrl: '', fileName: `${playerName}-高光集锦.mp4`, fileType: 'video' }]
  }
}
