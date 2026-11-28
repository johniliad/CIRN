const encoder = new TextEncoder();

function hexToBytes(hex: string): number[] {
  const clean = hex.replace(/-/g, '');
  const out: number[] = [];
  for (let index = 0; index < clean.length; index += 2) out.push(Number.parseInt(clean.slice(index, index + 2), 16));
  return out;
}

function sha1(bytes: number[]): number[] {
  const bitLength = bytes.length * 8;
  const padded = [...bytes, 0x80];
  while (padded.length % 64 !== 56) padded.push(0);
  for (let shift = 56; shift >= 0; shift -= 8) padded.push((bitLength / 2 ** shift) & 0xff);
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  const rotate = (value: number, bits: number) => ((value << bits) | (value >>> (32 - bits))) >>> 0;
  for (let block = 0; block < padded.length; block += 64) {
    const words = new Array<number>(80).fill(0);
    for (let index = 0; index < 80; index += 1) {
      if (index < 16) {
        const offset = block + index * 4;
        words[index] = (((padded[offset] ?? 0) << 24) | ((padded[offset + 1] ?? 0) << 16) | ((padded[offset + 2] ?? 0) << 8) | (padded[offset + 3] ?? 0)) >>> 0;
      } else {
        words[index] = rotate((words[index - 3] ?? 0) ^ (words[index - 8] ?? 0) ^ (words[index - 14] ?? 0) ^ (words[index - 16] ?? 0), 1);
      }
    }
    let [a, b, c, d, e] = h as [number, number, number, number, number];
    for (let index = 0; index < 80; index += 1) {
      const f = index < 20 ? (b & c) | (~b & d) : index < 40 ? b ^ c ^ d : index < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
      const k = index < 20 ? 0x5a827999 : index < 40 ? 0x6ed9eba1 : index < 60 ? 0x8f1bbcdc : 0xca62c1d6;
      const next = (rotate(a, 5) + f + e + (words[index] ?? 0) + k) >>> 0;
      e = d; d = c; c = rotate(b, 30); b = a; a = next;
    }
    h[0] = ((h[0] ?? 0) + a) >>> 0; h[1] = ((h[1] ?? 0) + b) >>> 0; h[2] = ((h[2] ?? 0) + c) >>> 0; h[3] = ((h[3] ?? 0) + d) >>> 0; h[4] = ((h[4] ?? 0) + e) >>> 0;
  }
  return h.flatMap((word) => [(word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff]);
}

export function sha1Hex(bytes: readonly number[]): string {
  return sha1([...bytes]).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function deterministicUuidV4(name: string, namespace = '6f9619ff-8b86-d011-b42d-00c04fc964ff'): string {
  const bytes = sha1([...hexToBytes(namespace), ...encoder.encode(name)]).slice(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
