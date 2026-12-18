import { useState } from 'react'

/**
 * 학생 사진.
 * public/photos 폴더에서 아래 순서로 찾고, 하나도 없으면 이름 첫 글자를 보여준다.
 *   1) 학번.png  2) 학번.jpg  3) 이름.png  4) 이름.jpg
 */
export default function StudentPhoto({ studentNo, name, size = 32 }) {
  const candidates = []
  if (studentNo) {
    candidates.push(`/photos/${studentNo}.png`)
    candidates.push(`/photos/${studentNo}.jpg`)
  }
  if (name) {
    candidates.push(`/photos/${encodeURIComponent(name)}.png`)
    candidates.push(`/photos/${encodeURIComponent(name)}.jpg`)
  }

  const [index, setIndex] = useState(0)
  const style = { width: size, height: size, fontSize: size * 0.45 }

  if (index >= candidates.length) {
    return <span className="student-photo fallback" style={style}>{name ? name[0] : '?'}</span>
  }

  return (
    <img
      className="student-photo"
      style={style}
      src={candidates[index]}
      alt={`${name ?? ''} 사진`}
      onError={() => setIndex(index + 1)}
    />
  )
}
