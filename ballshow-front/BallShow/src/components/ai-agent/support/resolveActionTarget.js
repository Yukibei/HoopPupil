export function resolveActionTarget(action) {
  return action?.payload?.targetKey || action?.payload?.elementKey || ''
}

export function resolveActionLookupKey(action) {
  return (
    action?.payload?.targetKey ||
    action?.payload?.elementKey ||
    action?.payload?.fieldKey ||
    action?.payload?.buttonKey ||
    ''
  )
}
