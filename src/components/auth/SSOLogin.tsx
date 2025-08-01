import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ExternalLink, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface SSOLoginProps {
  onToggleMode?: () => void;
  redirectUri?: string;
}

const SSOLogin: React.FC<SSOLoginProps> = ({ onToggleMode, redirectUri }) => {
  const { ssoLogin, isLoading, error, clearError } = useAuth();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const handleSSOLogin = async () => {
    clearError();
    setIsRedirecting(true);
    
    try {
      await ssoLogin(redirectUri);
    } catch (err) {
      console.error('SSO login failed:', err);
      setIsRedirecting(false);
    }
  };

  return (
    <Card className="w-full  max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-center mb-4">
          <Shield className="h-8 w-8 text-blue-600" />
        </div>
        <CardTitle className="text-2xl text-center">MLL SSO Login</CardTitle>
        <CardDescription className="text-center">
          Sign in with your Mahindra Logistics Limited account
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button
          onClick={handleSSOLogin}
          disabled={isLoading || isRedirecting}
          className="w-full"
          size="lg"
        >
          {(isLoading || isRedirecting) ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isRedirecting ? 'Redirecting to MLL SSO...' : 'Loading...'}
            </>
          ) : (
            <>
              <ExternalLink className="mr-2 h-4 w-4" />
              Sign in with MLL SSO
            </>
          )}
        </Button>

        <div className="text-center text-sm text-gray-600">
          <p>You will be redirected to the MLL login page</p>
        </div>

        {onToggleMode && (
          <div className="text-center">
            <Button
              variant="link"
              onClick={onToggleMode}
              disabled={isLoading || isRedirecting}
              className="text-sm"
            >
              Use local account instead
            </Button>
          </div>
        )}

        
      </CardContent>
    </Card>
  );
};

export default SSOLogin;
