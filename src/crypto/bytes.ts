export function randomBytes(length: number): Uint8Array {
  if (!Number.isInteger(length) || length <= 0 || length > 1_048_576) throw new Error('Random byte length must be a positive bounded integer.');
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function hex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function fromHex(value: string): Uint8Array {
  if (!/^(?:[0-9a-fA-F]{2})*$/u.test(value)) throw new Error('Invalid hexadecimal byte encoding.');
  const out = new Uint8Array(value.length / 2);
  for (let index = 0; index < value.length; index += 2) out[index / 2] = Number.parseInt(value.slice(index, index + 2), 16);
  return out;
}

export function utf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

export function utf8Decode(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}
