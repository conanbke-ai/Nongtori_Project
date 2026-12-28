// Never include caller-controlled path segments. All other FILES writers
// construct multi-component paths. The permanent ledger rejects key reuse.
export function mediaKey(operation: 'photo' | 'video', session: string, modality: string, extension: string) {
  if (!/^[a-z0-9-]+$/.test(session) || !/^[a-z0-9]{1,8}$/.test(extension) ||
    !(operation === 'photo' ? ['LEAF_RGB','LEAF_THERMAL'] : ['RGB_VIDEO','THERMAL_VIDEO']).includes(modality)) {
    throw Error('Invalid media key');
  }
  return `ntm2-${operation}-${session}-${modality}-${crypto.randomUUID()}.${extension}`;
}
