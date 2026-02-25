import { useEffect, useRef } from 'react';
import '../../styles/Auth.css';

const SocialLogin = ({ onSocialLoginSuccess }) => {
  const googleButtonRef = useRef(null);
  const googleClientId = "758091427276-d6l24jcdqr8k5gossscdoc56kpfkjqsp.apps.googleusercontent.com";

  useEffect(() => {
    // Load Google Identity Services script
    const loadGoogleScript = () => {
      if (document.getElementById('google-script')) return;

      const script = document.createElement('script');
      script.id = 'google-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        initializeGoogleSignIn();
      };
      
      document.head.appendChild(script);
    };

    const initializeGoogleSignIn = () => {
      if (window.google && googleButtonRef.current) {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // Render the Google button
        window.google.accounts.id.renderButton(
          googleButtonRef.current,
          {
            theme: 'outline',
            size: 'medium',
            text: 'signin_with',
            shape: 'rectangular',
            width: 200
          }
        );
      }
    };

    loadGoogleScript();

    return () => {
      // Cleanup
      const script = document.getElementById('google-script');
      if (script) {
        document.head.removeChild(script);
      }
    };
  }, []);

  const handleGoogleResponse = (response) => {
    try {
      // Decode the JWT token to get user info
      const responsePayload = decodeJwtResponse(response.credential);
      
      console.log('Google login successful:', responsePayload);
      
      const userData = {
        name: responsePayload.name,
        email: responsePayload.email,
        provider: 'google',
        providerId: responsePayload.sub,
        avatar: responsePayload.picture
      };
      
      onSocialLoginSuccess(userData);
    } catch (error) {
      console.error('Error handling Google response:', error);
    }
  };

  // Simple JWT decoder for Google response
  const decodeJwtResponse = (token) => {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  };

  return (
    <div className="social-login-container">
      <div className="divider">
        <span>Or continue with</span>
      </div>
      
      <div className="social-buttons">
        {/* Google button will be rendered here */}
        <div ref={googleButtonRef} className="google-signin-button"></div>
      </div>
    </div>
  );
};

export default SocialLogin;
