<script setup lang="ts">
import { ref } from 'vue'
import FileDropzone from '@/components/FileDropzone.vue'
import TerminalPanel from '@/components/TerminalPanel.vue'
import ToolHelp from '@/components/ToolHelp.vue'
import { formatBytes, readFileAsDataUrl } from '@/core/file'
import { readExif, type ExifEntry } from '@/core/exif'
import type { Locale } from '@/types'

const props = defineProps<{ locale: Locale }>()

const file = ref<File | null>(null)
const preview = ref('')
const entries = ref<ExifEntry[]>([])
const error = ref('')

async function onFiles(incoming: File[]) {
  const picked = incoming[0]
  if (!picked) return
  file.value = picked
  error.value = ''
  entries.value = []
  preview.value = await readFileAsDataUrl(picked)

  if (!/jpe?g$/i.test(picked.type) && !/\.jpe?g$/i.test(picked.name)) {
    error.value =
      props.locale === 'zh'
        ? 'EXIF 主要存在于 JPEG。PNG / WebP 通常不含 EXIF，因此未解析。'
        : 'EXIF lives mainly in JPEG. PNG/WebP usually carry no EXIF, so nothing was parsed.'
    return
  }

  entries.value = readExif(new Uint8Array(await picked.arrayBuffer()))
}

const hasGps = () => entries.value.some((entry) => entry.name.startsWith('GPS'))

const help = {
  usage: {
    zh: '选择 JPEG 后会解析相机型号、拍摄参数、时间与 GPS 信息。若存在 GPS 坐标，会额外提示位置隐私风险。',
    en: 'Selecting a JPEG parses camera model, exposure settings, timestamps and GPS. When GPS coordinates exist an extra privacy warning is shown.',
  },
  faq: [
    {
      question: { zh: '能删除 EXIF 吗？', en: 'Can it remove EXIF?' },
      answer: {
        zh: '本工具只读取。可用「图片格式转换」重新编码为 PNG，通常即可去除元数据。',
        en: 'This tool only reads. Re-encoding via the Image Converter to PNG usually strips metadata.',
      },
    },
    {
      question: { zh: '为什么没有任何字段？', en: 'Why are there no fields?' },
      answer: {
        zh: '很多图片在导出或截图时已被移除 EXIF，这是正常现象。',
        en: 'Many images lose EXIF during export or screenshots — that is expected.',
      },
    },
  ],
}
</script>

<template>
  <div>
    <FileDropzone accept="image/jpeg,image/jpg" :hint="locale === 'zh' ? 'JPEG 文件，最大 50 MB' : 'JPEG file, up to 50 MB'" @files="onFiles" @error="error = $event" />

    <p v-if="error" class="tb-hint err">{{ error }}</p>

    <TerminalPanel v-if="file" :title="`${file.name} · ${formatBytes(file.size)}`" class="panel">
      <div class="layout">
        <img :src="preview" alt="preview" class="thumb" />

        <div class="fields">
          <p v-if="!entries.length" class="tb-hint">{{ locale === 'zh' ? '未发现 EXIF 字段' : 'No EXIF fields found' }}</p>
          <dl v-else>
            <div v-for="entry in entries" :key="entry.name" class="fields__row">
              <dt>{{ entry.name }}</dt>
              <dd>{{ entry.value }}</dd>
            </div>
          </dl>

          <p v-if="hasGps()" class="gps">
            {{
              locale === 'zh'
                ? '⚠ 该图片包含 GPS 位置信息，公开发布前建议移除元数据。'
                : '⚠ This image contains GPS coordinates. Strip metadata before publishing it.'
            }}
          </p>
        </div>
      </div>
    </TerminalPanel>

    <ToolHelp :locale="props.locale" :usage="help.usage" :faq="help.faq" />
  </div>
</template>

<style scoped>
.err {
  margin-top: 12px;
}

.panel {
  margin-top: 14px;
}

.layout {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 16px;
}

.thumb {
  width: 100%;
  height: auto;
  border: 1px solid var(--tb-border);
  border-radius: var(--tb-radius);
  background: var(--tb-input);
}

.fields dl {
  margin: 0;
}

.fields__row {
  display: flex;
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--tb-border);
  font-family: var(--tb-font-mono);
  font-size: 12px;
}

.fields__row:last-child {
  border-bottom: 0;
}

.fields dt {
  flex: 0 0 150px;
  color: var(--tb-text-dim);
}

.fields dd {
  margin: 0;
  color: var(--tb-text);
  word-break: break-word;
}

.gps {
  margin: 12px 0 0;
  padding: 9px 11px;
  border: 1px solid rgba(251, 191, 36, 0.45);
  border-radius: var(--tb-radius);
  background: rgba(251, 191, 36, 0.08);
  font-size: 12.5px;
  color: var(--tb-warn);
}

@media (max-width: 720px) {
  .layout {
    grid-template-columns: 1fr;
  }
}
</style>