/**
 * 시연 영상 음성 내레이션.
 * Windows 기본 한국어 음성(Microsoft Heami)으로 자막 문장을 읽어 wav 로 만들고,
 * 녹화가 끝나면 자막이 나온 시각에 맞춰 하나의 음성 트랙으로 합친다.
 *
 * - 같은 문장은 한 번만 만들고 캐시 폴더에 저장한다. (NARRATION_DIR, 기본: OS 임시 폴더)
 * - 모든 wav 는 22050Hz · 16bit · 모노로 만든다. 그래서 바이트를 그대로 이어 붙일 수 있다.
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFileSync } = require('child_process')

const CACHE_DIR = process.env.NARRATION_DIR || path.join(os.tmpdir(), 'hanpyo-narration')
const VOICE = process.env.NARRATION_VOICE || 'Microsoft Heami Desktop'
const RATE = 1 // 말하기 속도 (-10 ~ 10, 0 이 기본)
const SAMPLE_RATE = 22050
const BYTES_PER_SECOND = SAMPLE_RATE * 2 // 16bit 모노
const WAV_HEADER_BYTES = 44

/** 화면 자막을 소리 내어 읽기 좋은 문장으로 바꾼다. */
function toSpoken(text) {
  return text
    .replace(/[\u2460-\u2473]\s*/g, '') // ①~⑳ 번호는 읽지 않는다
    .replace(/\s*—\s*/g, ', ')
    .replace(/A\+/g, '에이 플러스').replace(/B\+/g, '비 플러스').replace(/C\+/g, '씨 플러스')
    .replace(/A0/g, '에이 제로').replace(/B0/g, '비 제로').replace(/C0/g, '씨 제로')
    .replace(/(\d{2}):00/g, (_, hour) => Number(hour) + '시')
    .replace(/\s*\+\s*/g, ' 더하기 ')
}

/** 문장 하나를 wav 로 만든다. 이미 있으면 다시 만들지 않는다. 반환: { file, seconds } */
function synthesize(text) {
  fs.mkdirSync(CACHE_DIR, { recursive: true })
  const spoken = toSpoken(text)
  const hash = crypto.createHash('sha1').update(VOICE + '\n' + RATE + '\n' + spoken).digest('hex').slice(0, 16)
  const wavFile = path.join(CACHE_DIR, hash + '.wav')

  if (!fs.existsSync(wavFile)) {
    // 따옴표 문제를 피하려고 문장은 파일로 넘긴다.
    const textFile = path.join(CACHE_DIR, hash + '.txt')
    fs.writeFileSync(textFile, spoken, 'utf8')
    const script = [
      'Add-Type -AssemblyName System.Speech',
      '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
      `$synth.SelectVoice('${VOICE}')`,
      `$synth.Rate = ${RATE}`,
      '$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(' + SAMPLE_RATE + ', [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)',
      `$synth.SetOutputToWaveFile('${wavFile}', $format)`,
      `$synth.Speak([System.IO.File]::ReadAllText('${textFile}', [System.Text.Encoding]::UTF8))`,
      '$synth.Dispose()',
    ].join('; ')
    execFileSync('powershell', ['-NoProfile', '-Command', script])
  }

  const seconds = (fs.statSync(wavFile).size - WAV_HEADER_BYTES) / BYTES_PER_SECOND
  return { file: wavFile, seconds }
}

/** 표준 44바이트 wav 헤더 */
function wavHeader(dataBytes) {
  const header = Buffer.alloc(WAV_HEADER_BYTES)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + dataBytes, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16) // fmt 청크 크기
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // 모노
  header.writeUInt32LE(SAMPLE_RATE, 24)
  header.writeUInt32LE(BYTES_PER_SECOND, 28)
  header.writeUInt16LE(2, 32) // 한 샘플 바이트 수
  header.writeUInt16LE(16, 34) // 16bit
  header.write('data', 36)
  header.writeUInt32LE(dataBytes, 40)
  return header
}

/**
 * clips: [{ file, startSeconds }] → 하나의 wav 파일.
 * 각 음성을 시작 시각 위치에 복사하고, 나머지는 무음(0)으로 둔다.
 */
function mixToWav(clips, outFile) {
  let endBytes = 0
  const placed = clips.map((clip) => {
    const samples = fs.readFileSync(clip.file).subarray(WAV_HEADER_BYTES)
    const offset = Math.round(clip.startSeconds * SAMPLE_RATE) * 2
    endBytes = Math.max(endBytes, offset + samples.length)
    return { samples, offset }
  })
  const data = Buffer.alloc(endBytes)
  for (const { samples, offset } of placed) samples.copy(data, offset)
  fs.writeFileSync(outFile, Buffer.concat([wavHeader(data.length), data]))
}

/** 영상 + 음성 → mp4 (H.264 + AAC) */
function muxToMp4(ffmpeg, videoFile, audioFile, outFile) {
  execFileSync(ffmpeg, [
    '-y', '-loglevel', 'error',
    '-i', videoFile, '-i', audioFile,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow',
    '-c:a', 'aac', '-b:a', '96k',
    '-movflags', '+faststart',
    outFile,
  ])
}

module.exports = { synthesize, mixToWav, muxToMp4, toSpoken }
