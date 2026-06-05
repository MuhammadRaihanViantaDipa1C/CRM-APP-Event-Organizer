import { useState, useEffect } from 'react';
import { Users, CheckSquare, Megaphone, CalendarDays } from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../services/api';
import toast from 'react-hot-toast';

const COLORS = ['#16a34a', '#0284c7', '#ea580c', '#e11d48'];

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [contactsGrowth, setContactsGrowth] = useState(null);
  const [tasksDist, setTasksDist] = useState(null);
  const [campaignsPerf, setCampaignsPerf] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [sumRes, contRes, taskRes, campRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/analytics/contacts'),
          api.get('/analytics/tasks'),
          api.get('/analytics/campaigns')
        ]);

        setSummary(sumRes.data.data);

        // Format contacts growth for recharts
        const contData = contRes.data.data.labels.map((label, idx) => ({
          name: label,
          contacts: contRes.data.data.data[idx]
        })).reverse(); // usually we want chronological order
        setContactsGrowth(contData);

        // Format tasks dist
        const taskData = taskRes.data.data.labels.map((label, idx) => ({
          name: label,
          value: taskRes.data.data.data[idx]
        }));
        setTasksDist(taskData);

        // Format campaigns perf
        const campData = campRes.data.data.labels.map((label, idx) => ({
          name: label,
          openRate: campRes.data.data.datasets[0].data[idx],
          clickRate: campRes.data.data.datasets[1].data[idx]
        }));
        setCampaignsPerf(campData);

      } catch (error) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return <div className="flex h-full items-center justify-center">Loading dashboard...</div>;
  }

  const statCards = [
    { title: 'Total Contacts', value: summary?.totalContacts || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Tasks Completed', value: summary?.tasksCompleted || 0, icon: CheckSquare, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Campaigns Sent', value: summary?.campaignsSent || 0, icon: Megaphone, color: 'text-orange-600', bg: 'bg-orange-100' },
    { title: 'Events This Month', value: summary?.eventsThisMonth || 0, icon: CalendarDays, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-slate-500">Overview of your CRM metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="card p-6 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`p-4 rounded-xl ${stat.bg}`}>
                <Icon className={`w-8 h-8 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.title}</p>
                <h3 className="text-3xl font-bold tracking-tight">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contacts Growth Chart */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-4">Contacts Growth (Last 12 Months)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={contactsGrowth || []}>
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
          <h3 className="text-lg font-semibold mb-4">Task Distribution</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tasksDist || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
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
        <div className="card p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold mb-4">Recent Campaigns Performance (%)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignsPerf || []} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <RechartsTooltip cursor={{fill: '#f1f5f9'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend />
                <Bar dataKey="openRate" name="Open Rate" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clickRate" name="Click Rate" fill="#ea580c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
