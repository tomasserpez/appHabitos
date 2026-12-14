/**
 * Entrega un archivo al usuario: abre la hoja de compartir de iOS si el
 * navegador lo permite y, si no, lo descarga.
 * @param {string} nombre Nombre del archivo.
 * @param {BlobPart} contenido
 * @param {string} tipo Tipo MIME.
 * @returns {Promise<'compartido'|'cancelado'|'descargado'>}
 */
export async function entregarArchivo(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo })
  const archivo = new File([blob], nombre, { type: tipo })
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: nombre })
      return 'compartido'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelado'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'descargado'
}
