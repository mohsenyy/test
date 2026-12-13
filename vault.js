// صندوق رمزنگاری‌شده‌ی ورود: توکن GitHub با «نام کاربری + رمز» رمز می‌شود (PBKDF2-SHA256 ← AES-256-GCM).
(function (g) {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u => { let s = ''; new Uint8Array(u).forEach(c => s += String.fromCharCode(c)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const norm = s => String(s).normalize('NFKC');
  async function key(user, pass, salt, iter) {
    const km = await crypto.subtle.importKey('raw', enc.encode(norm(user).trim().toLowerCase() + '\u0000' + norm(pass)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const COMMON = ['password', 'qwerty', '123456', '12345678', 'admin', 'letmein', 'iloveyou', 'welcome', 'pouyasamane', 'pouyasys'];
  g.Vault = {
    async create(user, pass, payload, iter) {
      iter = iter || 600000;
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const k = await key(user, pass, salt, iter);
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(payload)));
      return { v: 1, kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
    },
    async open(user, pass, vault) {
      try {
        const k = await key(user, pass, unb64(vault.salt), vault.iter);
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(vault.iv) }, k, unb64(vault.ct));
        return JSON.parse(dec.decode(pt));
      } catch (e) { throw new Error('bad-credentials'); }
    },
    // برآورد ساده‌ی قدرت رمز (بر حسب بیت)
    strength(p) {
      p = norm(p || '');
      let set = 0;
      if (/[a-z]/.test(p)) set += 26; if (/[A-Z]/.test(p)) set += 26; if (/\d/.test(p)) set += 10;
      if (/[^\w\s\u0600-\u06FF]|_/.test(p)) set += 33; if (/[\u0600-\u06FF]/.test(p)) set += 32; if (/\s/.test(p)) set += 1;
      const uniq = new Set(p).size, eff = uniq + Math.max(0, p.length - uniq) * 0.3;
      let bits = set ? Math.round(eff * Math.log2(set)) : 0;
      if (COMMON.some(c => p.toLowerCase().includes(c))) bits = Math.min(bits, 20);
      const ok = p.length >= 12 && bits >= 64;
      return { bits, ok, label: bits < 40 ? 'ضعیف' : bits < 64 ? 'متوسط' : 'قوی' };
    }
  };

  // ---------- نسخه‌ی ۲: رمز + Windows Hello / کلید امنیتی (WebAuthn PRF) ----------
  const b64u = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  async function key2(user, pass, salt, iter, prf) {
    const km = await crypto.subtle.importKey('raw', enc.encode(norm(user).trim().toLowerCase() + '\u0000' + norm(pass)), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, km, 256));
    const ikm = new Uint8Array(64); ikm.set(b, 0); ikm.set(prf, 32);
    const hk = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode('pouya-vault-v2') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function prfOf(idBytes, prfSalt) {
    const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: idBytes }], userVerification: 'required', timeout: 120000, extensions: { prf: { eval: { first: prfSalt } } } } });
    const r = a.getClientExtensionResults().prf;
    if (!r || !r.results || !r.results.first) throw new Error('prf-unsupported');
    return new Uint8Array(r.results.first);
  }
  g.Vault.supported = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create);
  g.Vault.enroll = async function (username) {
    const prfSalt = rnd(32);
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: rnd(32), rp: { name: 'Pouya Samaneh Admin', id: location.hostname },
      user: { id: rnd(16), name: username || 'admin', displayName: username || 'admin' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
      attestation: 'none', timeout: 120000, extensions: { prf: {} } } });
    const id = new Uint8Array(cred.rawId);
    const prf = await prfOf(id, prfSalt);          // نیاز به تأیید دوم؛ اگر پشتیبانی نشود خطا می‌دهد
    return { cred: { id: b64u(id), prfSalt: b64(prfSalt) }, prf };
  };
  g.Vault.getPrf = v => prfOf(unb64u(v.cred.id), unb64(v.cred.prfSalt));
  g.Vault.create2 = async function (user, pass, payload, prf, cred, iter) {
    iter = iter || 600000;
    const salt = rnd(16), iv = rnd(12), k = await key2(user, pass, salt, iter, prf);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(payload)));
    return { v: 2, kdf: 'PBKDF2-SHA256+PRF', iter, salt: b64(salt), iv: b64(iv), ct: b64(ct), cred };
  };
  g.Vault.open2 = async function (user, pass, vault, prf) {
    try {
      const k = await key2(user, pass, unb64(vault.salt), vault.iter, prf);
      return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(vault.iv) }, k, unb64(vault.ct))));
    } catch (e) { throw new Error('bad-credentials'); }
  };
})(window);
