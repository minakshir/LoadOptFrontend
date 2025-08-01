import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
 

const AuthDebug = () => {
  const { user, isAuthenticated, isLoading, refreshAuth } = useAuth();
  const [debugInfo, setDebugInfo] = useState('');

  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop().split(';').shift();
    }
    return null;
  };

  const checkCookies = () => {
    const accessToken = getCookie('access_token');
    const regularToken = getCookie('token');
    
    const info = `
🍪 Cookie Debug Info:
- access_token: ${accessToken ? `${accessToken.substring(0, 20)}...` : 'Not found'}
- token: ${regularToken ? `${regularToken.substring(0, 20)}...` : 'Not found'}
- All cookies: ${document.cookie || 'No cookies'}

👤 Auth State:
- isAuthenticated: ${isAuthenticated}
- isLoading: ${isLoading}
- user: ${user ? user.email : 'null'}

🌐 Current URL: ${window.location.href}
    `;
    
    setDebugInfo(info);
    console.log('🔍 Auth Debug Info:', info);
  };

  const testBackendAuth = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/auth/me', {
        method: 'GET',
        credentials: 'include'
      });
      
      const data = await response.json();
      
      const info = `
🔧 Backend Test Result:
- Status: ${response.status}
- Success: ${data.success}
- Message: ${data.message || 'No message'}
- User: ${data.user ? data.user.email : 'No user'}
- Error: ${data.error || 'No error'}
    `;
    
      setDebugInfo(info);
      console.log('🔧 Backend Test:', data);
    } catch (error) {
      const info = `
❌ Backend Test Error:
- Error: ${error.message}
    `;
      setDebugInfo(info);
      console.error('❌ Backend Test Error:', error);
    }
  };

  const processSSO = async () => {
    const accessToken = getCookie('access_token');
    if (!accessToken) {
      setDebugInfo('❌ No access_token cookie found to process');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/api/auth/sso/handle-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ access_token: accessToken }),
        credentials: 'include'
      });

      const data = await response.json();
      
      const info = `
🔄 SSO Processing Result:
- Status: ${response.status}
- Success: ${data.success}
- Message: ${data.message || 'No message'}
- User: ${data.user ? data.user.email : 'No user'}
- Error: ${data.error || 'No error'}
      `;
      
      setDebugInfo(info);
      console.log('🔄 SSO Processing:', data);
      
      if (data.success) {
        // Refresh auth state
        await refreshAuth();
      }
    } catch (error) {
      const info = `
❌ SSO Processing Error:
- Error: ${error.message}
      `;
      setDebugInfo(info);
      console.error('❌ SSO Processing Error:', error);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: 'rgba(0, 0, 0, 0.9)',
      color: 'white',
      padding: '20px',
      borderRadius: '10px',
      maxWidth: '400px',
      fontSize: '12px',
      fontFamily: 'monospace',
      zIndex: 9999,
      maxHeight: '60vh',
      overflow: 'auto'
    }}>
      <h4 style={{ margin: '0 0 15px 0', color: '#4CAF50' }}>🔍 Auth Debug Panel</h4>
      
      <div style={{ marginBottom: '15px' }}>
        <button onClick={checkCookies} style={buttonStyle}>Check Cookies</button>
        <button onClick={testBackendAuth} style={buttonStyle}>Test Backend</button>
        <button onClick={processSSO} style={buttonStyle}>Process SSO</button>
        <button onClick={refreshAuth} style={buttonStyle}>Refresh Auth</button>
      </div>
      
      {debugInfo && (
        <pre style={{
          background: 'rgba(255, 255, 255, 0.1)',
          padding: '10px',
          borderRadius: '5px',
          whiteSpace: 'pre-wrap',
          fontSize: '11px',
          margin: 0
        }}>
          {debugInfo}
        </pre>
      )}
    </div>
  );
};

const buttonStyle = {
  background: '#2196F3',
  color: 'white',
  border: 'none',
  padding: '5px 10px',
  margin: '2px',
  borderRadius: '3px',
  cursor: 'pointer',
  fontSize: '11px'
};

export default AuthDebug;
