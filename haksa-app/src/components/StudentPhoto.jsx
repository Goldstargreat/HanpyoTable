import { useState } from 'react'

/** 사진을 찾아볼 파일 경로 목록. 앞에 있는 것부터 차례로 시도한다. */
function getPhotoPaths(studentNo, name) {
  const paths = []
  if (studentNo) {
    paths.push(`/photos/${studentNo}.png`)
    paths.push(`/photos/${studentNo}.jpg`)
  }
  if (name) {
    const fileName = encodeURIComponent(name)
    paths.push(`/photos/${fileName}.png`)
    paths.push(`/photos/${fileName}.jpg`)
  }
  return paths
}

/**
 * 학생 사진.
 * public/photos 폴더에서 아래 순서로 찾고, 하나도 없으면 이름 첫 글자를 보여 준다.
 *   1) 학번.png  2) 학번.jpg  3) 이름.png  4) 이름.jpg
 */
export default function StudentPhoto({ studentNo, name, size = 32 }) {
  const paths = getPhotoPaths(studentNo, name)
  const [pathIndex, setPathIndex] = useState(0) // 지금 시도 중인 경로 번호
  const style = { width: size, height: size, fontSize: size * 0.45 }

  // 모든 경로에서 사진을 못 찾았으면 이름 첫 글자로 대신한다.
  if (pathIndex >= paths.length) {
    return <span className="student-photo fallback" style={style}>{name ? name[0] : '?'}</span>
  }

  return (
    <img
      className="student-photo"
      style={style}
      src={paths[pathIndex]}
      alt={`${name ?? ''} 사진`}
      onError={() => setPathIndex(pathIndex + 1)}
    />
  )
}
