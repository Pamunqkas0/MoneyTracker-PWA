let cachedEmojiKeys: string[] | null = null;
let emojiKeysPromise: Promise<string[]> | null = null;

export function loadFluentEmojiKeys(): Promise<string[]> {
  if (cachedEmojiKeys) return Promise.resolve(cachedEmojiKeys);
  if (!emojiKeysPromise) {
    emojiKeysPromise = fetch("/data/fluent-emojis-keys.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: unknown) => {
        cachedEmojiKeys = Array.isArray(data) ? (data as string[]) : [];
        return cachedEmojiKeys;
      })
      .catch(() => []);
  }
  return emojiKeysPromise;
}
