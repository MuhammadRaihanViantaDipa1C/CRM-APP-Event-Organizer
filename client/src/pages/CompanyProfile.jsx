import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Phone, Mail, Globe, Camera, Briefcase, ArrowRight } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const CompanyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/company');
        setProfile(res.data.data);
      } catch (error) {
        toast.error('Failed to load company profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!profile) {
    return <div className="text-center py-12 text-slate-500">No company profile found.</div>;
  }

  return (
    <div className="-m-6 animate-in fade-in duration-700">
      {/* Hero Section */}
      <div className="relative min-h-[60vh] flex flex-col items-center justify-center text-center p-8 overflow-hidden">
        {/* Background Image & Overlay */}
        <div 
          className="absolute inset-0 bg-cover bg-center z-0" 
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop")' }}
        ></div>
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[2px] z-0"></div>

        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
          <div className="inline-block px-4 py-1.5 rounded-full bg-primary-500/20 border border-primary-500/30 text-primary-400 font-semibold text-sm tracking-widest uppercase mb-6 shadow-lg backdrop-blur-md">
            Welcome to {profile.name}
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-6 drop-shadow-lg">
            {profile.name}
          </h1>
          
          <p className="text-xl md:text-2xl text-slate-300 font-light max-w-2xl mb-12 drop-shadow">
            {profile.tagline || profile.description}
          </p>
          
          <button 
            onClick={() => navigate('/app/dashboard')}
            className="group flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white px-8 py-4 rounded-full text-lg font-bold transition-all shadow-lg shadow-primary-600/30 hover:shadow-primary-500/50 hover:-translate-y-1"
          >
            Go to Dashboard
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
        
        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center animate-bounce text-slate-400">
          <span className="text-xs uppercase tracking-widest mb-2 font-semibold">Explore</span>
          <div className="w-0.5 h-8 bg-gradient-to-b from-slate-400 to-transparent rounded-full"></div>
        </div>
      </div>

      {/* Main Content Section */}
      <div className="max-w-7xl mx-auto p-6 md:p-12 -mt-10 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Vision & Mission */}
          <div className="md:col-span-2 space-y-8">
            <div className="bg-white rounded-2xl p-8 md:p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
              <h2 className="text-3xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                <span className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-2xl shadow-sm">🎯</span>
                Our Vision
              </h2>
              <p className="text-slate-600 leading-relaxed text-lg font-medium">{profile.vision}</p>
            </div>

            <div className="bg-white rounded-2xl p-8 md:p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
              <h2 className="text-3xl font-bold text-slate-900 mb-6 flex items-center gap-3">
                <span className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl shadow-sm">🚀</span>
                Our Mission
              </h2>
              <div className="text-slate-600 leading-relaxed text-lg space-y-2 whitespace-pre-wrap">
                {profile.mission}
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-8">
            <div className="bg-slate-900 text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500 rounded-full mix-blend-screen filter blur-3xl opacity-30 -translate-y-1/2 translate-x-1/2"></div>
              
              <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-primary-400" />
                Contact Info
              </h3>
              
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-primary-400" />
                  </div>
                  <span className="text-slate-300 mt-2 text-sm leading-relaxed">{profile.address || 'Address not provided'}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-primary-400" />
                  </div>
                  <span className="text-slate-300 font-medium">{profile.phone || '-'}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-primary-400" />
                  </div>
                  <a href={`mailto:${profile.email}`} className="text-slate-300 hover:text-white transition-colors">{profile.email || '-'}</a>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5 text-primary-400" />
                  </div>
                  <a href={`https://${profile.website}`} target="_blank" rel="noreferrer" className="text-slate-300 hover:text-white transition-colors">{profile.website || '-'}</a>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
              <h3 className="text-xl font-bold text-slate-900 mb-6">Connect With Us</h3>
              <div className="flex flex-wrap gap-4">
                {profile.instagram && (
                  <a href={`https://instagram.com/${profile.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className="w-12 h-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center hover:bg-pink-500 hover:text-white transition-all shadow-sm">
                    <Camera className="w-5 h-5" />
                  </a>
                )}
                {profile.linkedin && (
                  <a href={`https://linkedin.com/company/${profile.linkedin}`} target="_blank" rel="noreferrer" className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all shadow-sm">
                    <Briefcase className="w-5 h-5" />
                  </a>
                )}
                {profile.facebook && (
                  <a href={`https://facebook.com/${profile.facebook}`} target="_blank" rel="noreferrer" className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm">
                    <Globe className="w-5 h-5" />
                  </a>
                )}
                {!profile.instagram && !profile.linkedin && !profile.facebook && (
                  <p className="text-sm text-slate-500">No social media links provided.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyProfile;
