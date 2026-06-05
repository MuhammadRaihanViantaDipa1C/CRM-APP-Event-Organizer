import { useState, useEffect } from 'react';
import { Upload, FileText, Trash2, Share2, Download, Search } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.get('/documents', { params: { search: searchTerm } });
      setDocuments(res.data.data);
    } catch (error) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [searchTerm]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) return toast.error('Please select a file');

    const formData = new FormData();
    formData.append('document', uploadFile);
    if (uploadTitle) formData.append('title', uploadTitle);

    try {
      await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Document uploaded');
      setIsUploadOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      fetchDocuments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this document?')) {
      try {
        await api.delete(`/documents/${id}`);
        toast.success('Document deleted');
        fetchDocuments();
      } catch (error) {
        toast.error('Failed to delete document');
      }
    }
  };

  const handleShare = async (id) => {
    try {
      const res = await api.get(`/documents/${id}/share`);
      await navigator.clipboard.writeText(res.data.data.shareUrl);
      toast.success('Share link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to generate share link');
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Documents</h2>
          <p className="text-slate-500">Store and share your files securely.</p>
        </div>
        <button onClick={() => setIsUploadOpen(true)} className="btn-primary">
          <Upload className="w-4 h-4 mr-2" /> Upload
        </button>
      </div>

      <div className="card">
        <div className="p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search documents..."
              className="input pl-10 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Document</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Size</th>
                <th className="px-6 py-3 font-medium">Uploaded By</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading documents...</td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">No documents found.</td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg mr-3">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{doc.title}</div>
                          <div className="text-slate-400 text-xs mt-0.5">{new Date(doc.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 uppercase font-medium text-slate-500">{doc.fileType}</td>
                    <td className="px-6 py-4 text-slate-500">{formatSize(doc.fileSize)}</td>
                    <td className="px-6 py-4 text-slate-500">{doc.uploadedBy?.name || 'Unknown'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleShare(doc.id)} className="text-slate-400 hover:text-blue-600 p-1" title="Share Link">
                          <Share2 className="w-4 h-4" />
                        </button>
                        <a href={`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}${doc.fileUrl}`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-primary-600 p-1" title="Download" download>
                          <Download className="w-4 h-4" />
                        </a>
                        <button onClick={() => handleDelete(doc.id)} className="text-slate-400 hover:text-red-600 p-1" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Upload Document</h3>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title (Optional)</label>
                <input 
                  type="text" 
                  className="input" 
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. Q3 Report" 
                />
              </div>
              <div className="border-2 border-dashed border-slate-200 rounded-lg p-8 text-center bg-slate-50">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-500 mb-4">Select PDF, DOCX, or XLSX file (max 10MB)</p>
                <input 
                  type="file" 
                  accept=".pdf,.docx,.xlsx"
                  onChange={(e) => setUploadFile(e.target.files[0])}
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
                <button type="button" onClick={() => setIsUploadOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Upload</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
