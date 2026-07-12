import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';

const Login = () => {
  const { register, handleSubmit, formState: { errors }, reset } = useForm();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const { login, register: registerUser, loginWithGoogle } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch profile just for the logo/name
    const fetchProfile = async () => {
      try {
        const res = await api.get('/company');
        setProfile(res.data.data);
      } catch (error) {
        console.error('Failed to load company profile');
      }
    };
    fetchProfile();
  }, []);

  // Dynamically load Google script and render button
  useEffect(() => {
    const handleGoogleResponse = async (response) => {
      setLoading(true);
      const result = await loginWithGoogle(response.credential);
      setLoading(false);
      if (result.success) {
        if (result.user?.role === 'CUSTOMER') {
          navigate('/');
        } else {
          navigate('/app');
        }
      } else {
        toast.error(result.message || 'Google Login failed.');
      }
    };

    const initializeGoogle = () => {
      if (!window.google) return;
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy-client-id.apps.googleusercontent.com';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: handleGoogleResponse,
      });
      const btnContainer = document.getElementById('googleSignInBtn');
      if (btnContainer) {
        window.google.accounts.id.renderButton(btnContainer, {
          theme: 'outline',
          size: 'large',
          width: '340',
        });
      }
    };

    const loadGoogleScript = () => {
      if (window.google) {
        initializeGoogle();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogle;
      document.body.appendChild(script);
    };

    if (isLogin) {
      loadGoogleScript();
    }
  }, [isLogin, loginWithGoogle, navigate]);

  const onSubmit = async (data) => {
    setLoading(true);
    
    if (isLogin) {
      const result = await login(data.email, data.password);
      setLoading(false);
      if (result.success) {
        if (result.user?.role === 'CUSTOMER') {
          navigate('/');
        } else {
          navigate('/app');
        }
      } else {
        toast.error(result.message || 'Login failed. Please check your credentials.');
      }
    } else {
      const result = await registerUser(data.name, data.email, data.password);
      setLoading(false);
      if (result.success) {
        toast.success('Registration successful! Please sign in.');
        setIsLogin(true);
        reset();
      } else {
        toast.error(result.message || 'Registration failed.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      
      <div className="w-full max-w-[420px] bg-white rounded-xl shadow-sm border border-slate-200 p-8 sm:p-10">
        
        {/* Logo / Company Name */}
        <div className="flex justify-center mb-8 cursor-pointer" onClick={() => navigate('/')}>
          <div className="flex items-center gap-2">
            <svg className="w-8 h-8 text-primary-600" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 22h20L12 2zm0 4.5l6.5 13h-13L12 6.5z"/>
            </svg>
            <span className="text-2xl font-bold text-slate-900 tracking-tight uppercase">
              {profile?.name || 'Vanguard'}
            </span>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 mb-1">{isLogin ? 'Sign in' : 'Create Account'}</h2>
        <p className="text-sm text-slate-500 mb-6">
          {isLogin ? 'Sign in to your account' : 'Sign up to request services'}
        </p>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 mb-6">
          <button
            className={`flex-1 py-2 text-sm font-semibold border-b-2 ${isLogin ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => { setIsLogin(true); reset(); }}
          >
            Sign In
          </button>
          <button
            className={`flex-1 py-2 text-sm font-semibold border-b-2 ${!isLogin ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            onClick={() => { setIsLogin(false); reset(); }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!isLogin && (
            <div>
              <input
                {...register('name', { required: !isLogin ? 'Name is required' : false })}
                type="text"
                className={`w-full px-4 py-3 rounded-md border ${errors.name ? 'border-red-500 outline-none ring-1 ring-red-500' : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none'} transition-all`}
                placeholder="Full Name"
              />
            </div>
          )}

          <div>
            <input
              {...register('email', { required: 'Email is required' })}
              type="email"
              className={`w-full px-4 py-3 rounded-md border ${errors.email ? 'border-red-500 outline-none ring-1 ring-red-500' : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none'} transition-all`}
              placeholder="Email"
            />
          </div>

          <div>
            <input
              {...register('password', { required: 'Password is required' })}
              type="password"
              className={`w-full px-4 py-3 rounded-md border ${errors.password ? 'border-red-500 outline-none ring-1 ring-red-500' : 'border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none'} transition-all`}
              placeholder="Password"
            />
          </div>

          {isLogin && (
            <div className="flex items-center pt-2">
              <input
                id="newsletter"
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <label htmlFor="newsletter" className="ml-2 block text-sm text-slate-700 cursor-pointer">
                Remember me
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0e5cce] hover:bg-[#0b4ba8] text-white font-semibold py-3 px-4 rounded-md transition-colors mt-2"
          >
            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        {isLogin && (
          <>
            <div className="flex items-center my-6">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">or sign in with</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <div className="flex justify-center w-full">
              <div id="googleSignInBtn" className="w-full flex justify-center"></div>
            </div>
          </>
        )}

        <div className="mt-8 text-center text-xs text-slate-400">
          Demo: admin@crm.com / password123
        </div>
      </div>

      <div className="mt-8 text-center">
        <a href="#" className="text-sm text-red-500 hover:text-red-600 transition-colors">Privacy policy</a>
      </div>

    </div>
  );
};

export default Login;
