export const AVATAR_IMAGE_MIN_SIZE = 512
export const AVATAR_IMAGE_MAX_SIZE = 4096
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024

export function constrainAvatarImageSize(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('图片尺寸无效，请重新选择图片')
  }

  let targetWidth = width
  let targetHeight = height

  const scaleUp = Math.max(
    AVATAR_IMAGE_MIN_SIZE / targetWidth,
    AVATAR_IMAGE_MIN_SIZE / targetHeight,
    1,
  )
  if (scaleUp > 1) {
    targetWidth = Math.ceil(targetWidth * scaleUp)
    targetHeight = Math.ceil(targetHeight * scaleUp)
  }

  const scaleDown = Math.min(
    AVATAR_IMAGE_MAX_SIZE / targetWidth,
    AVATAR_IMAGE_MAX_SIZE / targetHeight,
    1,
  )
  if (scaleDown < 1) {
    targetWidth = Math.floor(targetWidth * scaleDown)
    targetHeight = Math.floor(targetHeight * scaleDown)
  }

  const valid =
    targetWidth >= AVATAR_IMAGE_MIN_SIZE &&
    targetWidth <= AVATAR_IMAGE_MAX_SIZE &&
    targetHeight >= AVATAR_IMAGE_MIN_SIZE &&
    targetHeight <= AVATAR_IMAGE_MAX_SIZE

  return {
    valid,
    width: targetWidth,
    height: targetHeight,
    changed: targetWidth !== width || targetHeight !== height,
  }
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve({
        image,
        width: image.naturalWidth || image.width,
        height: image.naturalHeight || image.height,
      })
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片解析失败，请更换图片后重试'))
    }

    image.src = objectUrl
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('图片预处理失败，请更换图片后重试'))
        return
      }
      resolve(blob)
    }, type, quality)
  })
}

function resolveOutputType(inputType) {
  if (inputType === 'image/png' || inputType === 'image/webp') {
    return inputType
  }
  return 'image/jpeg'
}

function buildNormalizedFileName(originalName, outputType) {
  const baseName = originalName?.replace(/\.[^.]+$/, '') || 'avatar'
  const extension = outputType === 'image/png'
    ? 'png'
    : outputType === 'image/webp'
      ? 'webp'
      : 'jpg'
  return `${baseName}-normalized.${extension}`
}

export async function normalizeAvatarUploadFile(file) {
  const { image, width, height } = await loadImageFromFile(file)
  const target = constrainAvatarImageSize(width, height)

  if (!target.valid) {
    throw new Error('图片宽高比例过于极端，请上传主体更完整的照片')
  }

  if (!target.changed) {
    return file
  }

  const canvas = document.createElement('canvas')
  canvas.width = target.width
  canvas.height = target.height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('当前浏览器不支持图片预处理，请更换图片后重试')
  }

  context.drawImage(image, 0, 0, target.width, target.height)

  let outputType = resolveOutputType(file.type)
  let blob = await canvasToBlob(canvas, outputType, outputType === 'image/jpeg' ? 0.92 : undefined)
  if (blob.size > MAX_UPLOAD_SIZE && outputType !== 'image/jpeg') {
    outputType = 'image/jpeg'
    blob = await canvasToBlob(canvas, outputType, 0.9)
  }

  if (blob.size > MAX_UPLOAD_SIZE) {
    throw new Error('调整后的图片仍超过 5MB，请更换图片后重试')
  }

  return new File(
    [blob],
    buildNormalizedFileName(file.name, outputType),
    { type: outputType, lastModified: Date.now() },
  )
}
