async function digest(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    value => value.toString(16).padStart(2, '0')).join('');
}

// Fixed-size chunks avoid making another full 90 MB copy in the Worker.
export async function mediaFingerprint(fields: string[], files: File[], legacy = false) {
  const descriptors = [];
  for (const file of files) {
    const chunks = [];
    const size = 1024 * 1024;
    for (let i = 0; i < file.size; i += size) {
      chunks.push(await digest(await file.slice(i, i + size).arrayBuffer()));
    }
    descriptors.push(legacy ? [file.name, file.type, file.size, chunks] : [file.size, chunks]);
  }
  const hash = await digest(new TextEncoder().encode(JSON.stringify([legacy ? 1 : 2, fields, descriptors])).buffer);
  return legacy ? hash : 'v2:' + hash;
}
