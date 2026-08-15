let ioRef = null

export function setIo(io) {
  ioRef = io
}

export function emitMillsUpdated(payload = {}) {
  if (ioRef) ioRef.emit("mills:updated", payload)
}
