import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import SocialLogin from './SocialLogin';
import '../../styles/Auth.css';

const Login = ({ onSwitchToRegister }) => {
  const { login, socialLogin, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear errors when user starts typing
    if (errors[e.target.name] || errors.general) {
      setErrors({});
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    console.log('Attempting login with:', { email: formData.email });
    
    setSubmitLoading(true);
    setErrors({}); // Clear all previous errors
    
    const result = await login(formData);
    setSubmitLoading(false);
    
    console.log('Login result:', result);
    
    if (!result.success) {
      // Handle different types of error messages
      const errorMessage = result.error || 'Login failed';
      
      if (errorMessage.toLowerCase().includes('register first') || 
          errorMessage.toLowerCase().includes('user not found')) {
        setErrors({ 
          general: `No account found for "${formData.email}". Please register first.`,
          type: 'not-registered'
        });
      } else if (errorMessage.toLowerCase().includes('invalid email or password') ||
                 errorMessage.toLowerCase().includes('invalid password') ||
                 errorMessage.toLowerCase().includes('wrong password')) {
        setErrors({ 
          general: 'Incorrect password. Please check your password and try again.',
          type: 'wrong-password'
        });
      } else if (errorMessage.toLowerCase().includes('email') && 
                 errorMessage.toLowerCase().includes('required')) {
        setErrors({ email: 'Email is required' });
      } else if (errorMessage.toLowerCase().includes('password') && 
                 errorMessage.toLowerCase().includes('required')) {
        setErrors({ password: 'Password is required' });
      } else {
        setErrors({ 
          general: errorMessage,
          type: 'general'
        });
      }
    }
  };

  const handleSocialLogin = async (userData) => {
    console.log('Social login attempt:', userData);
    const result = await socialLogin(userData.provider, userData);
    if (!result.success) {
      setErrors({ general: result.error || 'Social login failed' });
    }
  };

  // Helper function to get error message style
  const getErrorStyle = () => {
    if (errors.type === 'wrong-password') {
      return { backgroundColor: 'rgba(255, 193, 7, 0.1)', borderColor: 'rgba(255, 193, 7, 0.3)', color: '#ff8c00' };
    } else if (errors.type === 'not-registered') {
      return { backgroundColor: 'rgba(0, 123, 255, 0.1)', borderColor: 'rgba(0, 123, 255, 0.3)', color: '#0066cc' };
    }
    return {};
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Welcome to GlimseTalk</h2>
          <p>Sign in to continue your AI conversations</p>
        </div>
        
        {errors.general && (
          <div className="error-message" style={getErrorStyle()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {errors.type === 'wrong-password' && (
                <span>🔒</span>
              )}
              {errors.type === 'not-registered' && (
                <span>ℹ️</span>
              )}
              <span>{errors.general}</span>
            </div>
            {errors.type === 'not-registered' && (
              <div style={{ marginTop: '8px' }}>
                <button 
                  className="link-btn"
                  onClick={onSwitchToRegister}
                  style={{ fontSize: '12px', color: '#0066cc' }}
                >
                  Create an account →
                </button>
              </div>
            )}
            {errors.type === 'wrong-password' && (
              <div style={{ marginTop: '8px', fontSize: '12px', opacity: 0.8 }}>
                Please double-check your password and try again
              </div>
            )}
          </div>
        )}
        
        <SocialLogin onSocialLoginSuccess={handleSocialLogin} />
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className={`input-field ${errors.email ? 'error' : ''}`}
              placeholder="Enter your email"
              required
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className={`input-field ${errors.password ? 'error' : ''}`}
              placeholder="Enter your password"
              required
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>
          
          <button 
            type="submit" 
            className="btn btn-primary auth-btn"
            disabled={submitLoading || isLoading}
          >
            {submitLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        <div className="auth-footer">
          <p>
            Don't have an account?{' '}
            <button 
              className="link-btn" 
              onClick={onSwitchToRegister}
            >
              Sign up
            </button>
          </p>
          
          {/* Debug info for development */}
          <div className="demo-info" style={{ marginTop: '16px' }}>
            <small style={{ color: '#6b7280', fontSize: '11px' }}>
              Testing: Try wrong password to see error validation
            </small>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
