// https://cdnjs.cloudflare.com/ajax/libs/forge/1.3.1/forge.min.js

class AESCipher {
  constructor(key, iv) {
    this.key = key;
    this.iv = iv;
  }

  encrypt(plaintext) {
    const cipher = forge.cipher.createCipher("AES-CBC", this.key);
    cipher.start({ iv: this.iv });
    cipher.update(forge.util.createBuffer(plaintext, "utf8"));
    cipher.finish();
    return cipher.output.getBytes(); // raw binary string
  }

  decrypt(ciphertext) {
    const decipher = forge.cipher.createDecipher("AES-CBC", this.key);
    decipher.start({ iv: this.iv });
    decipher.update(forge.util.createBuffer(ciphertext));
    const ok = decipher.finish();
    if (!ok) {
      throw new Error("Decryption failed (bad key, IV, or tampered data)");
    }
    return decipher.output.toString("utf8");
  }
}

// === Helpers ===
const constantTimeEqual = (a, b) => {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
};

const saltSize = 16;
const ivSize = 16;

// === Secure wrapper ===
const encryptText = (plaintext, password) => {
  // 1. Generate random salt and derive 64-byte key
  const salt = forge.random.getBytesSync(saltSize);
  const fullKey = forge.pkcs5.pbkdf2(password, salt, 100_000, 64);

  // Split into AES and HMAC keys
  const aesKey = fullKey.slice(0, 32);
  const macKey = fullKey.slice(32, 64);

  // 2. Generate random IV
  const iv = forge.random.getBytesSync(ivSize);

  // 3. Encrypt
  const aes = new AESCipher(aesKey, iv);
  const ciphertext = aes.encrypt(plaintext);

  // 4. Compute HMAC over [salt || iv || ciphertext]
  const hmac = forge.hmac.create();
  hmac.start("sha256", macKey);
  hmac.update(salt + iv + ciphertext);
  const mac = hmac.digest().getBytes();

  // 5. Return [salt || iv || ciphertext || mac] as Base64
  const output = salt + iv + ciphertext + mac;
  return forge.util.encode64(output);
};

const decryptText = (b64data, password) => {
  const raw = forge.util.decode64(b64data);

  // Extract parts
  const salt = raw.slice(0, saltSize);
  const iv = raw.slice(saltSize, saltSize + ivSize);
  const mac = raw.slice(-32); // HMAC-SHA256 = 32 bytes
  const ciphertext = raw.slice(saltSize + ivSize, -32);

  // Derive keys again
  const fullKey = forge.pkcs5.pbkdf2(password, salt, 100_000, 64);
  const aesKey = fullKey.slice(0, 32);
  const macKey = fullKey.slice(32, 64);

  // Verify HMAC
  const hmac = forge.hmac.create();
  hmac.start("sha256", macKey);
  hmac.update(salt + iv + ciphertext);
  const expectedMac = hmac.digest().getBytes();

  if (!constantTimeEqual(mac, expectedMac)) {
    throw new Error("HMAC verification failed: data tampered or wrong password");
  }

  // Decrypt
  const aes = new AESCipher(aesKey, iv);
  return aes.decrypt(ciphertext);
};