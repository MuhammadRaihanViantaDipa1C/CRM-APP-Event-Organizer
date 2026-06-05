import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';

const Landing = () => {
  const [profile, setProfile] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [requestingService, setRequestingService] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();

  const slides = [
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1416339442236-8ceb164046f8?q=80&w=2003&auto=format&fit=crop'
  ];

  const services = [
    { id: 1, title: 'Webinar & Online Event', description: 'Penyelenggaraan webinar interaktif via Zoom, Google Meet, atau platform lainnya, lengkap dengan registrasi peserta dan follow-up otomatis.', icon: '🎙️' },
    { id: 2, title: 'Product Launch', description: 'Rangkaian acara peluncuran produk yang berkesan — dari undangan eksklusif, venue premium, hingga dokumentasi dan laporan pasca-acara.', icon: '🚀' },
    { id: 3, title: 'Corporate Meeting & Conference', description: 'Pengelolaan rapat korporat, konferensi, dan seminar bisnis skala besar dengan fasilitas lengkap dan koordinasi profesional.', icon: '🏛️' },
    { id: 4, title: 'Gala Dinner & Networking', description: 'Acara gala dinner dan networking eksklusif untuk mempertemukan klien, mitra bisnis, dan stakeholder dalam suasana formal yang elegan.', icon: '🥂' }
  ];

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/company');
        setProfile(res.data.data);
      } catch (error) {
        console.error('Failed to load company profile', error);
      }
    };
    fetchProfile();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleServiceClick = async (serviceName) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to request a service');
      navigate('/login');
      return;
    }
    
    setRequestingService(true);
    try {
      await api.post('/contacts', {
        name: user.name,
        email: user.email,
        source: 'MANUAL',
        status: 'LEAD',
        notes: `User requested service: ${serviceName}`
      });
      toast.success(`${serviceName} requested successfully! We will contact you soon.`);
    } catch (error) {
      toast.error('Failed to request service');
    } finally {
      setRequestingService(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-y-auto flex flex-col">
      {/* Header */}
      <header className="bg-white text-slate-900 h-16 flex items-center justify-between px-6 md:px-12 sticky top-0 z-50 shadow-sm shrink-0">
        <div className="flex items-center gap-8">
          <div className="font-extrabold text-2xl tracking-tight flex items-center gap-2 text-primary-600">
            <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 22h20L12 2zm0 4.5l6.5 13h-13L12 6.5z"/>
            </svg>
            {profile?.name || 'Vanguard'}
          </div>
          <nav className="hidden md:flex gap-6 font-medium text-slate-600 text-sm">
            <a href="#services" className="hover:text-primary-600 transition-colors">Products</a>
            <a href="#" className="hover:text-primary-600 transition-colors">Solutions</a>
            <a href="#" className="hover:text-primary-600 transition-colors">Industries</a>
          </nav>
        </div>
        <div className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#" className="hidden sm:block hover:text-primary-600 transition-colors">Support</a>
          <div className="h-6 w-px bg-slate-300 mx-2 hidden sm:block"></div>
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <span className="font-semibold text-primary-600 hidden sm:block">Hi, {user?.name}</span>
              {user?.role !== 'CUSTOMER' && (
                <button 
                  onClick={() => navigate('/app')}
                  className="text-slate-800 hover:text-primary-600 transition-colors font-semibold"
                >
                  Dashboard
                </button>
              )}
              <button 
                onClick={logout}
                className="flex items-center gap-2 text-slate-800 hover:text-primary-600 transition-colors font-semibold"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button 
              onClick={() => navigate('/login')}
              className="flex items-center gap-2 text-slate-800 hover:text-primary-600 transition-colors font-semibold"
            >
              <UserCircle className="w-6 h-6" />
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Hero Content */}
      <div className="relative min-h-[calc(100vh-64px)] flex flex-col justify-center px-6 md:px-12 lg:px-24">
        {/* Background Image Carousel */}
        {slides.map((slide, index) => (
          <div
            key={slide}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${index === currentSlide ? 'opacity-100 z-0' : 'opacity-0 z-0'}`}
            style={{ backgroundImage: `url('${slide}')` }}
          ></div>
        ))}
        {/* Gradient Overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent z-10"></div>
        <div className="absolute inset-0 bg-black/30 z-10"></div>

        {/* Text Content */}
        <div className="relative z-20 max-w-2xl mt-12">
          <p className="text-primary-400 font-bold tracking-widest uppercase mb-4 text-sm">
            Company Overview
          </p>
          <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
            Welcome to <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-white">
              {profile?.name || 'Our Company'}
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 mb-10 leading-relaxed font-light">
            {profile?.description || 'The all-in-one CRM built for high-growth teams. Track leads, manage campaigns, and close deals faster than ever before.'}
          </p>
          <div className="flex gap-4">
            <button 
              onClick={() => {
                document.getElementById('services').scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-primary-500 hover:bg-primary-400 text-slate-900 font-bold px-8 py-3 rounded-sm transition-colors text-lg inline-flex items-center gap-2"
            >
              View Services
            </button>
            {!isAuthenticated && (
              <button 
                onClick={() => navigate('/login')}
                className="bg-transparent border border-white hover:bg-white/10 text-white font-bold px-8 py-3 rounded-sm transition-colors text-lg"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Carousel Indicators */}
        <div className="absolute bottom-8 left-6 md:left-12 lg:left-24 z-20 flex gap-2">
          {slides.map((_, idx) => (
            <button 
              key={idx} 
              onClick={() => setCurrentSlide(idx)}
              className={`h-1 transition-all duration-300 ${idx === currentSlide ? 'w-8 bg-primary-500' : 'w-4 bg-white/50'}`}
            />
          ))}
        </div>
      </div>

      {/* Services/Products Section */}
      <section id="services" className="bg-slate-900 py-24 px-6 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-primary-400 font-bold tracking-widest uppercase mb-3 text-sm">What We Offer</h2>
            <h3 className="text-4xl md:text-5xl font-bold text-white mb-6">Our Services & Products</h3>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Choose the service that fits your needs and we will connect you with our experts immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {services.map((service) => (
              <div key={service.id} className="bg-slate-800 rounded-xl p-8 border border-slate-700 hover:border-primary-500 transition-all group">
                <div className="text-4xl mb-6 bg-slate-700/50 w-16 h-16 rounded-lg flex items-center justify-center group-hover:bg-primary-500/20 group-hover:scale-110 transition-all">
                  {service.icon}
                </div>
                <h4 className="text-xl font-bold text-white mb-3">{service.title}</h4>
                <p className="text-slate-400 mb-8 leading-relaxed">
                  {service.description}
                </p>
                <button
                  disabled={requestingService}
                  onClick={() => handleServiceClick(service.title)}
                  className="w-full py-3 px-4 rounded-md font-semibold flex items-center justify-center gap-2 bg-slate-700 text-white hover:bg-primary-500 hover:text-slate-900 transition-all"
                >
                  <CheckCircle className="w-5 h-5" />
                  Choose Service
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};

export default Landing;
