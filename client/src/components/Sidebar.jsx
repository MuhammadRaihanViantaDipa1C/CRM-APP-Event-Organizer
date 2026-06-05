import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  CheckSquare, 
  CalendarDays, 
  Megaphone, 
  FileText, 
  BarChart3, 
  Building2,
  Settings,
  LogOut
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import clsx from 'clsx';

const Sidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const menuItems = [
    { name: 'Dashboard', path: '/app', icon: LayoutDashboard },
    { name: 'Contacts', path: '/app/contacts', icon: Users },
    { name: 'Tasks', path: '/app/tasks', icon: CheckSquare },
    { name: 'Events', path: '/app/events', icon: CalendarDays },
    { name: 'Marketing', path: '/app/marketing', icon: Megaphone },
    { name: 'Documents', path: '/app/documents', icon: FileText },
    { name: 'Analytics', path: '/app/analytics', icon: BarChart3 },
  ];

  // Specific role-based menus
  if (user?.role === 'USER') {
    // Can add user specific menus here
  }

  if (user?.role === 'ADMIN') {
    menuItems.push({ name: 'Settings', path: '/app/settings', icon: Settings });
  }

  return (
    <div className="w-64 bg-slate-900 text-white min-h-screen flex flex-col">
      <div className="p-6 flex items-center justify-center border-b border-slate-800">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
          CRM Pro
        </h1>
      </div>

      <div className="p-4 flex-1">
        <div className="mb-6 px-4">
          <p className="text-sm font-medium text-slate-400">Welcome,</p>
          <p className="text-lg font-semibold truncate">{user?.name}</p>
          <span className="inline-block mt-1 px-2 py-1 bg-slate-800 text-primary-400 text-xs rounded-full border border-slate-700">
            {user?.role}
          </span>
        </div>

        <nav className="space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/app' && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                to={item.path}
                className={clsx(
                  'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                  isActive 
                    ? 'bg-primary-600/10 text-primary-400 border border-primary-500/20' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
