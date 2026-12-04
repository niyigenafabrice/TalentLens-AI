"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { API_BASE_URL } from "../../lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new link.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/reset-password`, { token, password });
      setMessage(response.data.message);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || "Could not reset the password. Request a new link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f1f5f9", fontFamily: "'Segoe UI', sans-serif" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 440, boxSizing: "border-box", padding: 36, background: "white", borderRadius: 18, boxShadow: "0 12px 40px rgba(15,23,42,.1)" }}>
        <div style={{ color: "#1d4ed8", fontSize: 13, fontWeight: 800, letterSpacing: 1 }}>TALENTLENS</div>
        <h1 style={{ color: "#0f172a", fontSize: 27, margin: "12px 0 8px" }}>Choose a new password</h1>
        <p style={{ color: "#64748b", lineHeight: 1.6, margin: "0 0 24px" }}>Use at least 8 characters. The reset link expires after 15 minutes and works once.</p>
        {message && <div role="status" style={{ padding: 13, marginBottom: 18, borderRadius: 9, background: "#dcfce7", color: "#166534", fontSize: 14 }}>{message}<div style={{ display: "flex", gap: 16, marginTop: 10 }}><a href="/hr-login" style={{ color: "#166534", fontWeight: 700 }}>HR sign in</a><a href="/login" style={{ color: "#166534", fontWeight: 700 }}>Candidate sign in</a></div></div>}
        {error && <div role="alert" style={{ padding: 13, marginBottom: 18, borderRadius: 9, background: "#fee2e2", color: "#b91c1c", fontSize: 14 }}>{error}{!token && <div style={{ marginTop: 10 }}><a href="/forgot-password" style={{ color: "#b91c1c", fontWeight: 700 }}>Request a new reset link</a></div>}</div>}
        {!message && <>
          <label htmlFor="password" style={{ display: "block", color: "#334155", fontSize: 14, fontWeight: 700, marginBottom: 8 }}>New password</label>
          <input id="password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #cbd5e1", borderRadius: 9, fontSize: 15, marginBottom: 18 }} />
          <label htmlFor="confirm-password" style={{ display: "block", color: "#334155", fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Confirm new password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} style={{ width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #cbd5e1", borderRadius: 9, fontSize: 15, marginBottom: 18 }} />
          <button type="submit" disabled={loading} style={{ width: "100%", padding: 14, border: 0, borderRadius: 9, background: loading ? "#93c5fd" : "#1d4ed8", color: "white", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer" }}>{loading ? "Saving..." : "Reset password"}</button>
        </>}
      </form>
    </main>
  );
}
