import { useState, useEffect } from 'react';
import { Plus, Send, Clock, BarChart2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const Marketing = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [stats, setStats] = useState(null);
  
  const { register, handleSubmit, reset } = useForm();
  const [selectedContacts, setSelectedContacts] = useState([]);

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const res = await api.get('/campaigns');
      setCampaigns(res.data.data);
    } catch (error) {
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts?limit=100');
      setContacts(res.data.data);
    } catch (error) {
      // ignore
    }
  };

  useEffect(() => {
    fetchCampaigns();
    fetchContacts();
  }, []);

  const onSubmit = async (data) => {
    try {
      const payload = { ...data, contactIds: selectedContacts };
      await api.post('/campaigns', payload);
      toast.success('Campaign created');
      setIsModalOpen(false);
      reset();
      setSelectedContacts([]);
      fetchCampaigns();
    } catch (error) {
      toast.error('Failed to create campaign');
    }
  };

  const sendNow = async (id) => {
    if (window.confirm('Send campaign immediately to all recipients?')) {
      try {
        await api.post(`/campaigns/${id}/send`);
        toast.success('Campaign queued for sending');
        fetchCampaigns();
      } catch (error) {
        toast.error('Failed to send campaign');
      }
    }
  };

  const schedule = async (id) => {
    const dateStr = window.prompt('Enter date and time (YYYY-MM-DD HH:mm):');
    if (!dateStr) return;

    try {
      await api.post(`/campaigns/${id}/schedule`, { scheduledAt: new Date(dateStr) });
      toast.success('Campaign scheduled');
      fetchCampaigns();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to schedule');
    }
  };

  const viewStats = async (id) => {
    try {
      const res = await api.get(`/campaigns/${id}/stats`);
      setStats(res.data.data);
      setStatsModalOpen(true);
    } catch (error) {
      toast.error('Failed to load stats');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Email Marketing</h2>
          <p className="text-slate-500">Create, schedule, and track email campaigns.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> New Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center text-slate-500 py-8">Loading campaigns...</div>
        ) : campaigns.length === 0 ? (
          <div className="col-span-full text-center text-slate-500 py-8">No campaigns found.</div>
        ) : (
          campaigns.map((campaign) => (
            <div key={campaign.id} className="card p-6 flex flex-col h-full hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider
                  ${campaign.status === 'DRAFT' ? 'bg-slate-100 text-slate-600' :
                    campaign.status === 'SCHEDULED' ? 'bg-orange-100 text-orange-600' :
                    'bg-green-100 text-green-600'}`}
                >
                  {campaign.status}
                </span>
                <span className="text-sm font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {campaign._count.recipients} Recipients
                </span>
              </div>
              
              <h3 className="text-lg font-bold text-slate-900 mb-1 line-clamp-1">{campaign.title}</h3>
              <p className="text-sm text-slate-500 mb-4 line-clamp-1 border-b border-slate-100 pb-4">
                Subj: {campaign.subject}
              </p>
              
              {campaign.scheduledAt && (
                <div className="text-xs text-orange-600 mb-4 bg-orange-50 p-2 rounded flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  Scheduled: {new Date(campaign.scheduledAt).toLocaleString()}
                </div>
              )}

              {campaign.sentAt && (
                <div className="text-xs text-green-600 mb-4 bg-green-50 p-2 rounded flex items-center">
                  <Send className="w-3 h-3 mr-1" />
                  Sent: {new Date(campaign.sentAt).toLocaleString()}
                </div>
              )}

              <div className="mt-auto grid grid-cols-3 gap-2">
                {campaign.status === 'DRAFT' && (
                  <>
                    <button onClick={() => sendNow(campaign.id)} className="btn-secondary col-span-1 text-xs px-2 h-8">
                      <Send className="w-3 h-3 mr-1" /> Send
                    </button>
                    <button onClick={() => schedule(campaign.id)} className="btn-secondary col-span-1 text-xs px-2 h-8">
                      <Clock className="w-3 h-3 mr-1" /> Schedule
                    </button>
                  </>
                )}
                <button 
                  onClick={() => viewStats(campaign.id)} 
                  className={`btn-secondary text-xs px-2 h-8 ${campaign.status === 'DRAFT' ? 'col-span-1' : 'col-span-3'}`}
                >
                  <BarChart2 className="w-3 h-3 mr-1" /> Stats
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Campaign Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Create New Campaign</h3>
            </div>
            <div className="overflow-y-auto flex-1 p-6">
              <form id="campaignForm" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Campaign Title *</label>
                    <input {...register('title', { required: true })} className="input" placeholder="Summer Sale 2026" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email Subject *</label>
                    <input {...register('subject', { required: true })} className="input" placeholder="Get 50% Off!" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email Body (HTML) *</label>
                  <textarea 
                    {...register('bodyHtml', { required: true })} 
                    className="input min-h-[150px] py-2 font-mono text-sm" 
                    placeholder="<h1>Hello!</h1><p>Check out our latest promo.</p>" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 border-t pt-4 border-slate-100">Select Recipients</label>
                  <div className="max-h-40 overflow-y-auto space-y-2 border border-slate-200 rounded-md p-2 bg-slate-50">
                    {contacts.map(c => (
                      <label key={c.id} className="flex items-center space-x-3 p-2 hover:bg-white rounded cursor-pointer border border-transparent hover:border-slate-200">
                        <input 
                          type="checkbox" 
                          className="rounded text-primary-600 focus:ring-primary-500 w-4 h-4"
                          checked={selectedContacts.includes(c.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedContacts([...selectedContacts, c.id]);
                            else setSelectedContacts(selectedContacts.filter(id => id !== c.id));
                          }}
                        />
                        <div>
                          <p className="text-sm font-medium leading-none">{c.name}</p>
                          <p className="text-xs text-slate-500 mt-1">{c.email}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">{selectedContacts.length} contacts selected.</p>
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-2 rounded-b-xl">
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" form="campaignForm" className="btn-primary">Save Draft</button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Modal */}
      {statsModalOpen && stats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Campaign Stats</h3>
              <BarChart2 className="w-5 h-5 text-slate-400" />
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">Total Recipients</span>
                <span className="font-bold text-slate-900">{stats.total}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">Sent Successfully</span>
                <span className="font-bold text-green-600">{stats.sent}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">Opened</span>
                <span className="font-bold text-blue-600">{stats.opened} ({stats.openRate.toFixed(1)}%)</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-500">Clicked</span>
                <span className="font-bold text-orange-600">{stats.clicked} ({stats.clickRate.toFixed(1)}%)</span>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50">
              <button onClick={() => setStatsModalOpen(false)} className="w-full btn-secondary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketing;
