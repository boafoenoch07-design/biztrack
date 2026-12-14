"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  AVATAR_EVENT,
  cacheAvatar,
  compressImageToDataUrl,
  readCachedAvatar,
} from "@/lib/avatar";

export default function TopbarAccount() {
  const [supabase] = useState(() => createClient());
  const [avatarUrl, setAvatarUrl] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvatarUrl(readCachedAvatar());

    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setAvatarUrl(typeof detail === "string" ? detail : readCachedAvatar());
    };
    window.addEventListener(AVATAR_EVENT, onUpdate);

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const meta = data.user.user_metadata ?? {};
      const name = typeof meta.display_name === "string" ? meta.display_name : "";
      const avatar = typeof meta.avatar_url === "string" ? meta.avatar_url : "";
      setDisplayName(name);
      setEmail(data.user.email ?? "");
      if (avatar) {
        setAvatarUrl(avatar);
        cacheAvatar(avatar);
      }
    });

    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);

    return () => {
      active = false;
      window.removeEventListener(AVATAR_EVENT, onUpdate);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [supabase]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 200);
      setAvatarUrl(dataUrl);
      cacheAvatar(dataUrl);
      await supabase.auth.updateUser({ data: { avatar_url: dataUrl } });
    } finally {
      setUploading(false);
    }
  }

  async function removePhoto() {
    setUploading(true);
    try {
      setAvatarUrl("");
      cacheAvatar("");
      await supabase.auth.updateUser({ data: { avatar_url: "" } });
    } finally {
      setUploading(false);
    }
  }

  const initial = (displayName || email || "U").trim().charAt(0).toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Profile picture"
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-emerald-600 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 dark:border-[#2f3b4e]"
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
        ) : (
          <span>{initial}</span>
        )}
      </button>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-gray-200 bg-white p-3 shadow-lg dark:border-[#2f3b4e] dark:bg-[#1e2736]">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-[#2f3b4e]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-600 text-base font-semibold text-white">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span>{initial}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900 dark:text-[#e6edf5]">
                {displayName || "Profile"}
              </p>
              <p className="truncate text-xs text-gray-500 dark:text-[#8394ad]">{email}</p>
            </div>
          </div>

          <div className="mt-2 space-y-1 text-sm">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center rounded-xl px-3 py-2 text-left font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:text-[#cbd5e1] dark:hover:bg-[#263142]"
            >
              {uploading ? "Uploading..." : avatarUrl ? "Change picture" : "Add picture"}
            </button>

            {avatarUrl && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => void removePhoto()}
                className="flex w-full items-center rounded-xl px-3 py-2 text-left font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                Remove picture
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
