"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FlairBadgeList } from "@/app/components/flair-badge";
import { FlairPicker } from "@/app/components/flair-picker";
import { CheckIcon, CloseIcon } from "@/app/components/icons";
import type { AppUser } from "@/lib/auth-types";
import {
  createDefaultProfile,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_FLAIRS,
  normalizeUstFlairs,
  validateProfileUpdate,
  type UserProfile,
  type UstFlair,
} from "@/lib/profiles";

type ProfileDialogProps = {
  isOpen: boolean;
  user: AppUser | null;
  initialProfile: UserProfile | null;
  onClose: () => void;
  onSaved: (profile: UserProfile) => void;
};

type ProfileApiResponse = {
  profile?: UserProfile;
  error?: string;
};

export function ProfileDialog({
  isOpen,
  user,
  initialProfile,
  onClose,
  onSaved,
}: ProfileDialogProps) {
  if (!isOpen || !user) return null;

  return (
    <ProfileDialogContent
      initialProfile={initialProfile}
      key={user.username}
      onClose={onClose}
      onSaved={onSaved}
      user={user}
    />
  );
}

type ProfileDialogContentProps = {
  user: AppUser;
  initialProfile: UserProfile | null;
  onClose: () => void;
  onSaved: (profile: UserProfile) => void;
};

function ProfileDialogContent({
  user,
  initialProfile,
  onClose,
  onSaved,
}: ProfileDialogContentProps) {
  const seed = initialProfile ?? createDefaultProfile(user.username);
  const [displayName, setDisplayName] = useState(seed.display_name ?? "");
  const [flairs, setFlairs] = useState<UstFlair[]>(() =>
    normalizeUstFlairs(seed.flairs),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLatestProfile() {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const result = (await response.json()) as ProfileApiResponse;
        if (!response.ok || !result.profile) {
          throw new Error(result.error ?? "Could not load profile.");
        }
        if (!active) return;

        setDisplayName(result.profile.display_name ?? "");
        setFlairs(normalizeUstFlairs(result.profile.flairs));
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load profile.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadLatestProfile();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  const previewName = displayName.trim() || user.username;
  const initialLetter = previewName.charAt(0).toUpperCase() || "?";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSavedNotice("");

    const validation = validateProfileUpdate({
      display_name: displayName,
      flairs,
    });

    if (validation.error) {
      setError(validation.error);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result = (await response.json()) as ProfileApiResponse;
      if (!response.ok || !result.profile) {
        throw new Error(result.error ?? "Could not save profile.");
      }

      setDisplayName(result.profile.display_name ?? "");
      setFlairs(normalizeUstFlairs(result.profile.flairs));
      setSavedNotice("Profile updated.");
      onSaved(result.profile);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save profile.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      aria-labelledby="profile-dialog-title"
      aria-modal="true"
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
      role="dialog"
    >
      <div className="event-dialog profile-dialog">
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">Account Profile</span>
            <h2 id="profile-dialog-title">Your profile &amp; UST flairs</h2>
          </div>
          <button
            aria-label="Close profile dialog"
            className="dialog-close"
            disabled={isSaving}
            onClick={onClose}
            type="button"
          >
            <CloseIcon width={16} height={16} />
          </button>
        </div>

        {/* Live Profile & Flairs Preview */}
        <div className="profile-preview" aria-label="Live profile preview">
          <div className="profile-avatar">
            <span>{initialLetter}</span>
          </div>
          <div className="profile-preview-body">
            <div className="profile-preview-heading">
              <strong>{previewName}</strong>
              <FlairBadgeList flairs={flairs} />
            </div>
            <p className="profile-preview-meta">
              @{user.username} · {user.role}
            </p>
          </div>
        </div>

        <form
          className="event-form profile-form"
          onSubmit={(e) => void handleSubmit(e)}
        >
          <label className="form-field form-field--wide">
            <span>
              Display name <em>(optional)</em>
            </span>
            <input
              disabled={isLoading || isSaving}
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              onChange={(e) => {
                setDisplayName(e.target.value);
                setSavedNotice("");
              }}
              placeholder={user.username}
              type="text"
              value={displayName}
            />
          </label>

          <FlairPicker
            disabled={isLoading || isSaving}
            hint={`(up to ${MAX_FLAIRS})`}
            label="UST Flairs"
            maxFlairs={MAX_FLAIRS}
            onChange={(nextFlairs) => {
              setFlairs(nextFlairs);
              setError("");
              setSavedNotice("");
            }}
            value={flairs}
          />

          {error && (
            <p className="form-error form-field--wide" role="alert">
              {error}
            </p>
          )}

          {savedNotice && (
            <div
              className="notice form-field--wide"
              role="status"
              style={{ marginBottom: 0 }}
            >
              <span className="notice-content">
                <CheckIcon width={16} height={16} />
                <span>{savedNotice}</span>
              </span>
            </div>
          )}

          <div className="dialog-actions form-field--wide">
            <button
              className="button button--quiet"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Close
            </button>
            <button
              className="button button--primary"
              disabled={isLoading || isSaving}
              type="submit"
            >
              {isSaving ? "Saving..." : "Save profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
