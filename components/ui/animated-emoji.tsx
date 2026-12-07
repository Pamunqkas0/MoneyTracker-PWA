"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

let emojiMapCache: Record<string, string> | null = null;
let emojiMapPromise: Promise<Record<string, string>> | null = null;
const listeners = new Set<() => void>();

function loadEmojiMap(): Promise<Record<string, string>> {
  if (emojiMapCache) return Promise.resolve(emojiMapCache);
  if (!emojiMapPromise) {
    emojiMapPromise = fetch("/data/fluent-emojis.json")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: Record<string, string>) => {
        emojiMapCache = data && typeof data === "object" ? data : {};
        listeners.forEach((cb) => cb());
        return emojiMapCache;
      })
      .catch(() => {
        emojiMapCache = {};
        return emojiMapCache;
      });
  }
  return emojiMapPromise;
}

interface AnimatedEmojiProps {
  emoji: string;
  className?: string;
  size?: number;
}

export function AnimatedEmoji({ emoji, className = "w-5 h-5", size }: AnimatedEmojiProps) {
  const [map, setMap] = useState<Record<string, string> | null>(() => emojiMapCache);

  useEffect(() => {
    if (emojiMapCache) {
      setMap(emojiMapCache);
      return;
    }

    const onLoaded = () => {
      if (emojiMapCache) setMap(emojiMapCache);
    };
    listeners.add(onLoaded);
    void loadEmojiMap();

    return () => {
      listeners.delete(onLoaded);
    };
  }, []);

  if (!emoji) return null;

  const cleanEmoji = emoji.replace("\uFE0F", "");
  const url = map ? map[emoji] || map[cleanEmoji] : undefined;

  if (url) {
    if (size) {
      return (
        <Image
          src={url}
          alt={emoji}
          width={size}
          height={size}
          className={`object-contain ${className}`}
        />
      );
    }
    return (
      <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
        <Image
          src={url}
          alt={emoji}
          fill
          className="object-contain"
          sizes="(max-width: 768px) 32px, 64px"
        />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center leading-none shrink-0 ${className}`}>
      {emoji}
    </span>
  );
}
