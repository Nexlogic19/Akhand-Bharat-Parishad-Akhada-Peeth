import { API_BASE_URL } from '../../config/api';
import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactElement;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const location = useLocation();
  const token = sessionStorage.getItem('admin_token');

  const [verificationState, setVerificationState] = useState<
    'verifying' | 'authorized' | 'unauthorized' | 'service_unavailable'
  >(token ? 'verifying' : 'unauthorized');

  useEffect(() => {
    if (!token) {
      setVerificationState('unauthorized');
      return;
    }

    let isMounted = true;

    const verifyToken = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!isMounted) return;

        if (response.ok && data.success) {
          setVerificationState('authorized');
        } else if (response.status === 503) {
          // Temporary service downtime, don't immediately clear session
          setVerificationState('service_unavailable');
        } else {
          // 401 or 403: Invalid, expired, or unauthorized
          sessionStorage.removeItem('admin_token');
          sessionStorage.removeItem('admin_profile');
          setVerificationState('unauthorized');
        }
      } catch {
        if (!isMounted) return;
        // Server unreachable
        setVerificationState('service_unavailable');
      }
    };

    verifyToken();

    return () => {
      isMounted = false;
    };
  }, [token]);

  if (!token || verificationState === 'unauthorized') {
    return <Navigate to="/admin" state={{ from: location }} replace />;
  }

  if (verificationState === 'verifying') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4 p-8 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="w-10 h-10 border-4 border-[#ee8c2b]/30 border-t-[#ee8c2b] rounded-full animate-spin" />
          <p className="text-sm font-medium text-gray-600">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (verificationState === 'service_unavailable') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-center space-y-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-gray-900">Service Temporarily Unavailable</h2>
          <p className="text-xs text-gray-600 leading-relaxed">
            Unable to connect to the authentication service. Please ensure the backend server is running on port 5000, then retry.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#ee8c2b] text-white text-xs font-semibold rounded-lg hover:bg-[#d97b1f] transition-colors"
            >
              Retry
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem('admin_token');
                sessionStorage.removeItem('admin_profile');
                window.location.href = '/admin';
              }}
              className="px-4 py-2 bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-200 transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
