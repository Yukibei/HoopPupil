<template>
  <el-dialog
    v-model="dialogVisible"
    class="avatar-upload-dialog"
    width="min(620px, calc(100vw - 20px))"
    append-to-body
    destroy-on-close
    @opened="mountCropper"
    @close="resetState"
  >
    <template #header>
      <div class="avatar-upload-dialog__header">
        <h3>更换头像</h3>
        <p>拖动图片调整位置，使用下方工具缩放或旋转。</p>
      </div>
    </template>

    <div class="avatar-upload-dialog__body">
      <section class="avatar-upload-dialog__workspace">
        <div class="avatar-upload-dialog__toolbar">
          <label class="avatar-control avatar-upload-dialog__file-trigger">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              :disabled="uploading"
              @change="handleFileChange"
            />
            <span>选择图片</span>
          </label>

          <div class="avatar-upload-dialog__toolbar-meta">
            <strong>{{ fileLabel }}</strong>
            <span>{{ helperLabel }}</span>
          </div>
        </div>

        <div class="avatar-upload-dialog__cropper-shell">
          <vue-cropper
            v-if="cropperVisible"
            ref="cropperRef"
            class="avatar-upload-dialog__cropper-root"
            :img="imageState.img"
            :info="true"
            :autoCrop="true"
            :autoCropWidth="248"
            :autoCropHeight="248"
            :fixedBox="true"
            :outputType="imageState.outputType"
            :centerBox="true"
            :canMoveBox="true"
          />
        </div>
        <div class="avatar-upload-dialog__actions" role="group" aria-label="裁剪工具">
          <button type="button" :disabled="uploading" aria-label="放大" title="放大" @click="changeScale(1)">
            <el-icon><Plus /></el-icon>
          </button>
          <button type="button" :disabled="uploading" aria-label="缩小" title="缩小" @click="changeScale(-1)">
            <el-icon><Minus /></el-icon>
          </button>
          <button type="button" :disabled="uploading" aria-label="向左旋转" title="向左旋转" @click="rotateLeft">
            <el-icon><RefreshLeft /></el-icon>
          </button>
          <button type="button" :disabled="uploading" aria-label="向右旋转" title="向右旋转" @click="rotateRight">
            <el-icon><RefreshRight /></el-icon>
          </button>
        </div>
      </section>
    </div>

    <template #footer>
      <div class="avatar-upload-dialog__footer">
        <button
          class="avatar-control"
          :disabled="uploading"
          @click="dialogVisible = false"
        >
          取消
        </button>
        <button
          class="avatar-control avatar-control--primary"
          :disabled="uploading"
          @click="uploadImage"
        >
          {{ uploading ? "上传中..." : "保存头像" }}
        </button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue"
import { ElMessage } from '@/utils/element-message'
import { Minus, Plus, RefreshLeft, RefreshRight } from "@element-plus/icons-vue"
import { VueCropper } from "vue-cropper"
import "vue-cropper/dist/index.css"
import { uploadAvatar } from "@/api/system/user"

const DEFAULT_AVATAR = "/logo.png"
const DEFAULT_FILENAME = "avatar.png"
const DEFAULT_HELPER = "JPG、PNG 或 WebP · 小于 5 MB"

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  currentAvatar: { type: String, default: DEFAULT_AVATAR }
})

const emit = defineEmits(["update:modelValue", "updated"])
const cropperRef = ref(null)
const cropperVisible = ref(false)
const uploading = ref(false)

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value)
})

const imageState = reactive({
  img: props.currentAvatar || DEFAULT_AVATAR,
  outputType: "png",
  filename: DEFAULT_FILENAME
})

const helperLabel = computed(() => DEFAULT_HELPER)
const fileLabel = computed(() =>
  imageState.filename && imageState.filename !== DEFAULT_FILENAME ? imageState.filename : "当前头像"
)

function resetState() {
  imageState.img = props.currentAvatar || DEFAULT_AVATAR
  imageState.outputType = "png"
  imageState.filename = DEFAULT_FILENAME
  cropperVisible.value = false
  uploading.value = false
}

async function mountCropper() {
  cropperVisible.value = false
  await nextTick()
  cropperVisible.value = true
}

function rotateLeft() {
  cropperRef.value?.rotateLeft()
}

function rotateRight() {
  cropperRef.value?.rotateRight()
}

function changeScale(amount) {
  cropperRef.value?.changeScale(amount)
}

function validateFile(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    ElMessage.error("仅支持 JPG、PNG、WEBP 图片。")
    return false
  }
  if (file.size / 1024 / 1024 >= 5) {
    ElMessage.error("头像图片需小于 5 MB。")
    return false
  }
  return true
}

async function replaceImage(url, filename, type) {
  imageState.img = url
  imageState.filename = filename || DEFAULT_FILENAME
  imageState.outputType = type.includes("png") ? "png" : "jpeg"
  await mountCropper()
}

function handleFileChange(event) {
  const [file] = event.target.files || []
  event.target.value = ""
  if (!file || !validateFile(file)) return

  const reader = new FileReader()
  reader.onload = async () => {
    if (typeof reader.result === "string") {
      await replaceImage(reader.result, file.name, file.type || "image/jpeg")
    }
  }
  reader.readAsDataURL(file)
}

function uploadImage() {
  if (!cropperRef.value || uploading.value) return

  uploading.value = true
  cropperRef.value.getCropBlob(async (blob) => {
    if (!blob) {
      uploading.value = false
      ElMessage.error("裁剪图片失败。")
      return
    }

    try {
      const formData = new FormData()
      formData.append("avatarfile", blob, imageState.filename)
      const response = await uploadAvatar(formData)
      emit("updated", { avatar: response.imgUrl })
      ElMessage.success("头像已更新。")
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error(error?.message || "上传失败，请稍后重试。")
    } finally {
      uploading.value = false
    }
  })
}

watch(
  () => props.currentAvatar,
  (value) => {
    if (!dialogVisible.value) {
      imageState.img = value || DEFAULT_AVATAR
    }
  },
  { immediate: true }
)
</script>

<style lang="scss" src="./avatar-upload-dialog.scss"></style>
