export function normalizeAssistantChatContent(content) {
  return String(content || '').trim()
}

export function normalizeFollowUpPrompts(prompts) {
  return Array.isArray(prompts) ? [...new Set(prompts.map(prompt => String(prompt || '').trim()).filter(Boolean))] : []
}
