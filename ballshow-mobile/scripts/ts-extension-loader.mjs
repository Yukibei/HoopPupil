import { access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const sourceExtensions = ['.ts']

const canRemapSpecifier = (specifier) =>
  specifier.endsWith('.js') && (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('file:'))

const canResolveExtensionlessSource = (specifier) =>
  !specifier.match(/\.[cm]?[jt]sx?$/) &&
  (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('file:'))

const toCandidateUrls = (specifier, parentURL) => {
  const jsUrl = new URL(specifier, parentURL || `file://${process.cwd().replaceAll('\\', '/')}/`)
  return sourceExtensions.map((extension) => new URL(jsUrl.href.replace(/\.js$/, extension)))
}

const toExtensionlessCandidateUrls = (specifier, parentURL) => {
  const sourceUrl = new URL(specifier, parentURL || `file://${process.cwd().replaceAll('\\', '/')}/`)
  return sourceExtensions.flatMap((extension) => [
    new URL(`${sourceUrl.href}${extension}`),
    new URL(`${sourceUrl.href.replace(/\/?$/, '/') }index${extension}`)
  ])
}

export async function resolve(specifier, context, nextResolve) {
  if (canRemapSpecifier(specifier)) {
    for (const candidateUrl of toCandidateUrls(specifier, context.parentURL)) {
      try {
        await access(fileURLToPath(candidateUrl))
        return {
          shortCircuit: true,
          url: candidateUrl.href
        }
      } catch {
        // Keep Node's native resolver behavior when the TS source is absent.
      }
    }
  }

  if (canResolveExtensionlessSource(specifier)) {
    for (const candidateUrl of toExtensionlessCandidateUrls(specifier, context.parentURL)) {
      try {
        await access(fileURLToPath(candidateUrl))
        return {
          shortCircuit: true,
          url: candidateUrl.href
        }
      } catch {
        // Keep Node's native resolver behavior when the extensionless source is absent.
      }
    }
  }

  return nextResolve(specifier, context)
}
