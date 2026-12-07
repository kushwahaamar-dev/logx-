const textEncoder = new TextEncoder();
const HEX_BYTES = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, '0'));
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export const createReportHash = async (text: string): Promise<string> => {
  const hashBuffer = await crypto.subtle.digest('SHA-256', textEncoder.encode(text));
  const bytes = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += HEX_BYTES[bytes[i]];
  }
  return hex;
};

export const verifyOnSolana = async (_reportHash: string): Promise<string> => {
  await new Promise((resolve) => setTimeout(resolve, 2000));
  let sig = 'FAKE_SIG_';
  for (let i = 0; i < 44; i++) {
    sig += BASE58_ALPHABET[Math.floor(Math.random() * BASE58_ALPHABET.length)];
  }
  return sig;
};
