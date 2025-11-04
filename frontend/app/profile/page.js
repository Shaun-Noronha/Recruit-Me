"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { apiFetch, clearStoredAuth, getStoredAuth } from "../../lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [tokens, setTokens] = useState(null);
  const [claims, setClaims] = useState(null);

  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.accessToken) {
      router.push("/login");
      return;
    }
    setTokens(stored);

    (async () => {
      try {
        const data = await apiFetch("/auth/me", {
          headers: { Authorization: `Bearer ${stored.accessToken}` },
        });
        setClaims(data);
      } catch (error) {
        clearStoredAuth();
        router.push("/login");
      }
    })();
  }, [router]);

  if (!tokens || !claims) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading profile...</div>
      </div>
    );
  }

  const handleLogout = () => {
    clearStoredAuth();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
            <p className="text-sm text-gray-600">
              Cognito claims retrieved from your access token. Add additional profile fields once
              backend endpoints are available.
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="text-gray-700 hover:text-red-600 font-medium"
          >
            Log Out
          </button>
        </div>

        <div className="bg-white shadow rounded-xl p-6 space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Account</h2>
            <dl className="grid grid-cols-1 gap-4 text-sm text-gray-700">
              <div>
                <dt className="font-medium text-gray-900">Email</dt>
                <dd>{claims.email ?? "-"}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-900">Cognito Subject</dt>
                <dd className="break-all">{claims.sub}</dd>
              </div>
              <div>
                <dt className="font-medium text-gray-900">Groups</dt>
                <dd>{(claims.groups || []).join(", ") || "-"}</dd>
              </div>
            </dl>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Tokens</h2>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-700 space-y-2 break-all">
              <div>
                <span className="font-medium text-gray-900">Token Type:</span> {tokens.tokenType}
              </div>
              <div>
                <span className="font-medium text-gray-900">Access Token:</span> {tokens.accessToken}
              </div>
              <div>
                <span className="font-medium text-gray-900">ID Token:</span> {tokens.idToken}
              </div>
              <div>
                <span className="font-medium text-gray-900">Refresh Token:</span> {tokens.refreshToken}
              </div>
              <div>
                <span className="font-medium text-gray-900">Expires In:</span> {tokens.expiresIn}s
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Use the access token as a Bearer token when calling protected API routes.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
