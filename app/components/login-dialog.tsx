"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CloseIcon, EyeIcon, EyeOffIcon } from "@/app/components/icons";

type AppUser = {
  username: string;
  role: "admin" | "user";
};

type LoginDialogProps = {
  onClose: () => void;
  onLogin: (user: AppUser) => void;
};

export function LoginDialog({ onClose, onLogin }: LoginDialogProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = (await response.json()) as {
        user?: AppUser;
        error?: string;
      };

      if (!response.ok || !result.user) {
        throw new Error(result.error ?? "Could not sign in.");
      }

      onLogin(result.user);
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : "Could not sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="login-title"
        aria-modal="true"
        className="event-dialog login-dialog"
        role="dialog"
      >
        <div className="dialog-heading">
          <div>
            <h2 id="login-title">Sign in</h2>
          </div>
          <button
            aria-label="Close dialog"
            className="dialog-close"
            onClick={onClose}
            type="button"
          >
            <CloseIcon width={16} height={16} />
          </button>
        </div>
        <p className="login-intro">
          Sign in with your admin or community user account.
        </p>
        <form className="event-form login-form" onSubmit={handleSubmit}>
          <label className="form-field form-field--wide">
            <span>Username</span>
            <input
              autoComplete="username"
              autoFocus
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              required
              value={username}
            />
          </label>
          <label className="form-field form-field--wide">
            <span>Password</span>
            <div className="input-with-toggle">
              <input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                type="button"
              >
                {showPassword ? (
                  <EyeOffIcon width={16} height={16} />
                ) : (
                  <EyeIcon width={16} height={16} />
                )}
              </button>
            </div>
          </label>
          {error && (
            <p className="form-error form-field--wide" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions form-field--wide">
            <button
              className="button button--quiet"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="button button--primary"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
