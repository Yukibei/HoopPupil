const SCRIPT_SETUP_NAME_RE =
  /<script\s+setup\b([^>]*?)\bname=(['"])([^'"]+)\2([^>]*)>/

function buildScriptSetupTag(beforeNameAttrs, afterNameAttrs) {
  const attrs = `${beforeNameAttrs}${afterNameAttrs}`.trim()
  return attrs ? `<script setup ${attrs}>` : '<script setup>'
}

export default function createSetupExtend() {
  return {
    name: 'ballshow-script-setup-name',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.vue') || !code.includes('<script setup')) {
        return null
      }

      const match = code.match(SCRIPT_SETUP_NAME_RE)
      if (!match || code.includes('defineOptions(')) {
        return null
      }

      const [, beforeNameAttrs, , componentName, afterNameAttrs] = match
      const originalTag = match[0]
      const rewrittenTag = buildScriptSetupTag(beforeNameAttrs, afterNameAttrs)
      const defineOptionsBlock = `${rewrittenTag}\ndefineOptions({ name: ${JSON.stringify(componentName)} })`

      return code.replace(originalTag, defineOptionsBlock)
    },
  }
}
