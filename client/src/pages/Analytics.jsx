import { useState, useEffect } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../services/api';
import toast from 'react-hot-toast';

const COLORS = ['#16a34a', '#0284c7', '#ea580c', '#e11d48'];

const Analytics = () => {
  const [contactsGrowth, setContactsGrowth] = useState(null);
  const [tasksDist, setTasksDist] = useState(null);
  const [campaignsPerf, setCampaignsPerf] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        const [contRes, taskRes, campRes] = await Promise.all([
          api.get('/analytics/contacts'),
          api.get('/analytics/tasks'),
          api.get('/analytics/campaigns')
        ]);

        const contData = contRes.data.data.labels.map((label, idx) => ({
          name: label,
          contacts: contRes.data.data.data[idx]
        })).reverse();
        setContactsGrowth(contData);

        const taskData = taskRes.data.data.labels.map((label, idx) => ({
          name: label,
          value: taskRes.data.data.data[idx]
        }));
        setTasksDist(taskData);

        const campData = campRes.data.data.labels.map((label, idx) => ({
          name: label,
          openRate: campRes.data.data.datasets[0].data[idx],
          clickRate: campRes.data.data.datasets[1].data[idx]
        }));
        setCampaignsPerf(campData);

      } catch (error) {
        toast.error('Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyticsData();
  }, []);

  if (loading) {
    return <div className="flex h-full items-center justify-center">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Analytics & Reporting</h2>
        <p className="text-slate-500">Deep dive into your CRM performance metrics.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contacts Growth Chart */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Contacts Growth History</h3>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={contactsGrowth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Line type="monotone" dataKey="contacts" stroke="#16a34a" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Distribution Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Task Status Distribution</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tasksDist}
                  cx="50%"
                  cy="50%"
                  innerRadius={100}
                  outerRadius={140}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {tasksDist?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Campaigns Performance Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Email Campaign Engagement</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignsPerf} barSize={30}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <RechartsTooltip cursor={{fill: '#f1f5f9'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend />
                <Bar dataKey="openRate" name="Open Rate (%)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clickRate" name="Click Rate (%)" fill="#ea580c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
