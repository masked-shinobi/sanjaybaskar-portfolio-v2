const sixDigits = /^\d{6}$/

// The production dataset is public. Only encrypted bytes may ever reach Sanity.
// OAEP is randomized; an observer cannot encrypt guesses and compare ciphertexts.
export async function encryptAdminPasscode(passcode: string, keyJson: string): Promise<string> {
  if (!sixDigits.test(passcode)) throw new Error('Enter exactly six digits.')
  const jwk = JSON.parse(keyJson)
  if (jwk.kty !== 'RSA' || jwk.d || typeof jwk.n !== 'string' || typeof jwk.e !== 'string' || jwk.n.length !== 342) throw new Error('Invalid public key.')
  const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSA-OAEP', hash: 'SHA-256'}, false, ['encrypt'])
  const bytes = new Uint8Array(await crypto.subtle.encrypt({name: 'RSA-OAEP'}, key, new TextEncoder().encode(passcode)))
  return 'rsa-oaep-v1:' + btoa(String.fromCharCode(...bytes))
}

