import { useState, useEffect } from 'react';
import { Plus, Users, Send } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState(null);
  
  const { register, handleSubmit, reset } = useForm();
  const [selectedContacts, setSelectedContacts] = useState([]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await api.get('/events');
      setEvents(res.data.data);
    } catch (error) {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts?limit=100'); // simple load for demo
      setContacts(res.data.data);
    } catch (error) {
      // ignore
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchContacts();
  }, []);

  const onSubmit = async (data) => {
    try {
      await api.post('/events', data);
      toast.success('Event created');
      setIsModalOpen(false);
      reset();
      fetchEvents();
    } catch (error) {
      toast.error('Failed to create event');
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    if (selectedContacts.length === 0) return toast.error('Select at least one contact');

    try {
      await api.post(`/events/${selectedEventId}/invite`, { contactIds: selectedContacts });
      toast.success('Invites sent successfully');
      setInviteModalOpen(false);
      setSelectedContacts([]);
      fetchEvents();
    } catch (error) {
      toast.error('Failed to send invites');
    }
  };

  const sendFollowUp = async (id) => {
    try {
      await api.post(`/events/${id}/followup`);
      toast.success('Follow-up emails sent');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send follow-up');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Events</h2>
          <p className="text-slate-500">Manage webinars, meetings, and conferences.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> Create Event
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center text-slate-500 py-8">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="col-span-full text-center text-slate-500 py-8">No events found.</div>
        ) : (
          events.map((event) => (
            <div key={event.id} className="card p-6 flex flex-col h-full">
              <div className="flex justify-between items-start mb-4">
                <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider
                  ${event.status === 'DRAFT' ? 'bg-slate-100 text-slate-600' :
                    event.status === 'PUBLISHED' ? 'bg-blue-100 text-blue-600' :
                    'bg-green-100 text-green-600'}`}
                >
                  {event.status}
                </span>
                <span className="text-sm text-slate-500 font-medium">
                  {new Date(event.date).toLocaleDateString()}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{event.title}</h3>
              <p className="text-sm text-slate-600 mb-4 flex-1 line-clamp-3">{event.description}</p>
              
              <div className="flex items-center text-sm text-slate-500 mb-6">
                <Users className="w-4 h-4 mr-2" />
                {event._count.invites} invited
              </div>

              <div className="flex gap-2 mt-auto pt-4 border-t border-slate-100">
                <button 
                  onClick={() => { setSelectedEventId(event.id); setInviteModalOpen(true); }}
                  className="btn-secondary flex-1"
                >
                  Invite
                </button>
                {event.status === 'DONE' && (
                  <button onClick={() => sendFollowUp(event.id)} className="btn-primary flex-1 bg-purple-600 hover:bg-purple-500">
                    <Send className="w-4 h-4 mr-2" /> Follow Up
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Create New Event</h3>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input {...register('title', { required: true })} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea {...register('description')} className="input min-h-[80px] py-2" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Date *</label>
                  <input type="datetime-local" {...register('date', { required: true })} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select {...register('status')} className="input">
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Location</label>
                <input {...register('location')} className="input" placeholder="Zoom Link or Address" />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Invite Contacts</h3>
            </div>
            <form onSubmit={handleInviteSubmit} className="p-6 space-y-4">
              <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-md p-2">
                {contacts.map(c => (
                  <label key={c.id} className="flex items-center space-x-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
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
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setInviteModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Send Invites</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Events;
