import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext";

export function AuthCallbackPage() {
  const { completeLogin } = useAuth();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) {
      return;
    }
    processedRef.current = true;

    completeLogin()
      .then((redirectPath) => {
        navigate(redirectPath, { replace: true });
      })
      .catch(() => {
        setErrorMessage("Authentication callback failed. Please try signing in again.");
      });
  }, [completeLogin, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-sm rounded-lg border border-slate-200 bg-white p-6 text-center">
        {errorMessage ? (
          <div>
            <p className="text-sm font-medium text-red-600">{errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <p className="text-sm font-medium text-slate-700">Completing sign in...</p>
        )}
      </div>
    </div>
  );
}
