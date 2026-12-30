import { requireNativeModule } from 'expo';

type Argon2Native = { verify: (hash: string, password: string) => Promise<boolean> };

/** Confere uma senha com um hash Argon2id no formato PHC ($argon2id$v=19$m=…). Roda fora da thread do JS. */
export function verifyArgon2id(hash: string, password: string): Promise<boolean> {
  return requireNativeModule<Argon2Native>('Argon2').verify(hash, password);
}
