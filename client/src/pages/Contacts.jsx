import { useState, useEffect } from 'react';
import { Search, Plus, Upload, MoreVertical, Edit2, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const Contacts = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);

  const { register, handleSubmit, reset, setValue } = useForm();
  const [importFile, setImportFile] = useState(null);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/contacts', {
        params: { search: searchTerm, status: statusFilter }
      });
      setContacts(res.data.data);
    } catch (error) {
      toast.error('Failed to fetch contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [searchTerm, statusFilter]);

  const onSubmit = async (data) => {
    try {
      if (selectedContact) {
        await api.put(`/contacts/${selectedContact.id}`, data);
        toast.success('Contact updated');
      } else {
        await api.post('/contacts', data);
        toast.success('Contact created');
      }
      setIsModalOpen(false);
      reset();
      fetchContacts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save contact');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this contact?')) {
      try {
        await api.delete(`/contacts/${id}`);
        toast.success('Contact deleted');
        fetchContacts();
      } catch (error) {
        toast.error('Failed to delete contact');
      }
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!importFile) return toast.error('Please select a file');

    const formData = new FormData();
    formData.append('file', importFile);

    try {
      const res = await api.post('/contacts/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(res.data.message);
      setIsImportOpen(false);
      fetchContacts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Import failed');
    }
  };

  const openEditModal = (contact) => {
    setSelectedContact(contact);
    setValue('name', contact.name);
    setValue('email', contact.email);
    setValue('phone', contact.phone);
    setValue('company', contact.company);
    setValue('status', contact.status);
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setSelectedContact(null);
    reset();
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Contacts</h2>
          <p className="text-slate-500">Manage your leads, prospects, and customers.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsImportOpen(true)} className="btn-secondary">
            <Upload className="w-4 h-4 mr-2" /> Import
          </button>
          <button onClick={openCreateModal} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" /> Add Contact
          </button>
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 bg-slate-50 rounded-t-xl">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search contacts..."
              className="input pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select 
            className="input sm:w-48"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="LEAD">Lead</option>
            <option value="PROSPECT">Prospect</option>
            <option value="CUSTOMER">Customer</option>
            <option value="CHURNED">Churned</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Company</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Assigned To</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading contacts...</td>
                </tr>
              ) : contacts.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">No contacts found.</td>
                </tr>
              ) : (
                contacts.map((contact) => (
                  <tr key={contact.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{contact.name}</div>
                      <div className="text-slate-500 text-xs">{contact.email}</div>
                    </td>
                    <td className="px-6 py-4">{contact.company || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium
                        ${contact.status === 'LEAD' ? 'bg-blue-100 text-blue-700' :
                          contact.status === 'PROSPECT' ? 'bg-yellow-100 text-yellow-700' :
                          contact.status === 'CUSTOMER' ? 'bg-green-100 text-green-700' :
                          'bg-red-100 text-red-700'}`}
                      >
                        {contact.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">{contact.assignedTo?.name || 'Unassigned'}</td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => openEditModal(contact)} className="text-slate-400 hover:text-primary-600 p-1">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(contact.id)} className="text-slate-400 hover:text-red-600 p-1 ml-2">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">{selectedContact ? 'Edit Contact' : 'Add Contact'}</h3>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input {...register('name', { required: true })} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" {...register('email')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input {...register('phone')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Company</label>
                <input {...register('company')} className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select {...register('status')} className="input">
                  <option value="LEAD">Lead</option>
                  <option value="PROSPECT">Prospect</option>
                  <option value="CUSTOMER">Customer</option>
                  <option value="CHURNED">Churned</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Import Contacts (CSV)</h3>
            </div>
            <form onSubmit={handleImport} className="p-6 space-y-4">
              <div className="border-2 border-dashed border-slate-200 rounded-lg p-8 text-center bg-slate-50">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-500 mb-4">Upload a CSV file containing name and email columns.</p>
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={(e) => setImportFile(e.target.files[0])}
                  className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-primary-50 file:text-primary-700
                    hover:file:bg-primary-100
                  "
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setIsImportOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Import</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Contacts;
